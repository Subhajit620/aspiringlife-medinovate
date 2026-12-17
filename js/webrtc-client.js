/**
 * AMHVideoCall — browser client for the Aspiring Medinovate video-signaling
 * service (mediasoup SFU + Socket.IO, see /video-signaling/server.js).
 *
 * Page-agnostic on purpose: it never touches the DOM. Wire it to a page's
 * tiles and controls through the `callbacks` map. video-call.html is the
 * reference integration.
 *
 * Load order (before this file) — both vendored under js/vendor/ so a call
 * survives a blocked/offline CDN:
 *   <script src="js/vendor/socket.io.min.js"></script>         // -> window.io
 *   <script src="js/vendor/mediasoup-client.min.js"></script>  // -> window.mediasoupClient
 *
 *   const call = new AMHVideoCall({
 *     signalingUrl: 'http://localhost:4000',
 *     roomId: appointmentId,
 *     role: 'doctor' | 'patient',
 *     name: displayName,
 *     token: shortLivedRoomToken,   // from /appointments/video-access.php
 *     callbacks: { onLocalStream, onRemotePeer, onPeerLeft, ... },
 *   });
 *   await call.join();
 *   await call.startLocalMedia({ video: true, audio: true });
 */
(function (global) {
    'use strict';

    // 3-layer simulcast so the SFU can drop to a lower spatial layer for any
    // consumer whose downlink can't take full HD. Temporal scalability (T3)
    // lets it also drop frame rate before dropping the layer entirely.
    const SIMULCAST_ENCODINGS = [
        { maxBitrate: 150000, scaleResolutionDownBy: 4, scalabilityMode: 'S1T3' },
        { maxBitrate: 500000, scaleResolutionDownBy: 2, scalabilityMode: 'S1T3' },
        { maxBitrate: 1500000, scaleResolutionDownBy: 1, scalabilityMode: 'S1T3' },
    ];

    class AMHVideoCall {
        constructor(opts) {
            this.signalingUrl = opts.signalingUrl;
            this.roomId = opts.roomId;
            this.role = opts.role;
            this.name = opts.name || opts.role;
            this.token = opts.token || 'dev-token';
            this.cb = opts.callbacks || {};

            this.socket = null;
            this.device = null;
            this.sendTransport = null;
            this.recvTransport = null;

            this.localStream = null;      // mic + camera
            this.screenStream = null;     // display capture
            this.producers = new Map();   // 'audio' | 'video' | 'screen' -> Producer
            this.consumers = new Map();   // consumerId -> { consumer, socketId, source }
            this.remotePeers = new Map(); // socketId -> { info, stream, screenStream }

            this.selfSocketId = null;
            this.startedAt = null;
            this.joined = false;
            this._admittedResolve = null;
            this._reconnecting = false;
        }

        _fire(name, ...args) {
            try { this.cb[name] && this.cb[name](...args); }
            catch (e) { console.error(`callback ${name} threw`, e); }
        }

        _emit(event, payload) {
            return new Promise((resolve, reject) => {
                if (!this.socket) return reject(new Error('socket not connected'));
                this.socket.emit(event, payload, (res) => {
                    if (res && res.error) reject(new Error(res.error));
                    else resolve(res || {});
                });
            });
        }

        // ── Connect + join ────────────────────────────────────────────────
        async join() {
            this.socket = io(this.signalingUrl, {
                transports: ['websocket', 'polling'],
                auth: { token: this.token, appointment_id: this.roomId },
                reconnection: true,
                reconnectionAttempts: Infinity,
                reconnectionDelay: 1000,
                reconnectionDelayMax: 5000,
                timeout: 8000,
            });

            this._wireSocketEvents();

            await new Promise((resolve, reject) => {
                this.socket.once('connect', resolve);
                this.socket.once('connect_error', (e) => reject(new Error(e.message || 'connect failed')));
            });

            const res = await this._doJoin();
            return res;
        }

        async _doJoin() {
            const res = await this._emit('join-room', {
                roomId: this.roomId, role: this.role, name: this.name,
            });

            if (res.waiting) {
                this._fire('onWaiting');
                // Resolve once the doctor admits us (server 'admitted' event).
                return new Promise((resolve) => { this._admittedResolve = resolve; });
            }

            await this._setup(res);
            return { waiting: false };
        }

        async _setup(res) {
            this.selfSocketId = res.selfSocketId;
            if (res.startedAt) { this.startedAt = res.startedAt; this._fire('onCallStarted', res.startedAt); }

            this.device = new window.mediasoupClient.Device();
            await this.device.load({ routerRtpCapabilities: res.routerRtpCapabilities });

            this.sendTransport = await this._createTransport('send');
            this.recvTransport = await this._createTransport('recv');
            this.joined = true;

            (res.peers || []).forEach((p) => this._trackPeer(p));
            this._fire('onRoster', { peers: res.peers || [], waiting: [] });

            // Consume whatever the other peers are already sending. Live
            // producers started AFTER us arrive via the 'new-producer' event.
            const { producers } = await this._emit('get-producers');
            for (const p of producers || []) {
                await this._consume(p).catch((e) => this._fire('onError', e));
            }
        }

        async _createTransport(direction) {
            const params = await this._emit('create-transport', { direction });
            const opts = {
                id: params.id,
                iceParameters: params.iceParameters,
                iceCandidates: params.iceCandidates,
                dtlsParameters: params.dtlsParameters,
                iceServers: params.iceServers && params.iceServers.length ? params.iceServers : undefined,
            };
            const transport = direction === 'send'
                ? this.device.createSendTransport(opts)
                : this.device.createRecvTransport(opts);

            transport.on('connect', ({ dtlsParameters }, callback, errback) => {
                this._emit('connect-transport', { transportId: transport.id, dtlsParameters })
                    .then(callback).catch(errback);
            });

            if (direction === 'send') {
                transport.on('produce', ({ kind, rtpParameters, appData }, callback, errback) => {
                    this._emit('produce', { transportId: transport.id, kind, rtpParameters, appData })
                        .then(({ id }) => callback({ id })).catch(errback);
                });
            }

            transport.on('connectionstatechange', (state) => {
                if (state === 'failed') {
                    this._fire('onConnectionStateChange', 'reconnecting');
                    transport.restartIce && this._restartIce(transport).catch(() => {});
                }
            });
            return transport;
        }

        async _restartIce(transport) {
            // best-effort — a full socket reconnect is the real recovery path
            const { iceParameters } = await this._emit('restart-ice', { transportId: transport.id }).catch(() => ({}));
            if (iceParameters) await transport.restartIce({ iceParameters });
        }

        _wireSocketEvents() {
            const s = this.socket;

            s.on('disconnect', (reason) => {
                if (reason === 'io client disconnect') return; // we called leave()
                this._reconnecting = true;
                this._fire('onConnectionStateChange', 'reconnecting');
            });

            s.io.on('reconnect', async () => {
                try {
                    // Old transports/producers are dead on the server; rebuild.
                    this.sendTransport = null; this.recvTransport = null;
                    this.producers.clear(); this.consumers.clear();
                    this.remotePeers.clear();
                    this._consumedProducerIds?.clear();
                    const res = await this._emit('join-room', { roomId: this.roomId, role: this.role, name: this.name });
                    if (!res.waiting) {
                        await this._setup(res);
                        await this._reproduceLocal();
                    }
                    this._reconnecting = false;
                    this._fire('onConnectionStateChange', 'connected');
                } catch (e) {
                    this._fire('onError', e);
                }
            });

            s.on('admitted', async (data) => {
                await this._setup(data);
                this._fire('onAdmitted');
                if (this._admittedResolve) { this._admittedResolve({ waiting: false }); this._admittedResolve = null; }
            });
            s.on('admission-denied', () => this._fire('onAdmissionDenied'));

            s.on('patient-waiting', (peer) => this._fire('onPatientWaiting', peer));
            s.on('peer-joined', (info) => { this._trackPeer(info); this._fire('onPeerJoined', info); });
            s.on('peer-left', ({ socketId }) => {
                this.remotePeers.delete(socketId);
                this._fire('onPeerLeft', socketId);
            });
            s.on('roster', (roster) => this._fire('onRoster', roster));

            s.on('call-started', ({ startedAt }) => {
                this.startedAt = startedAt;
                this._fire('onCallStarted', startedAt);
            });
            s.on('call-ended', (d) => this._fire('onCallEnded', d));

            s.on('new-producer', (p) => this._consume(p).catch((e) => this._fire('onError', e)));
            s.on('producer-closed', ({ producerId }) => this._onRemoteProducerGone(producerId));
            s.on('consumer-closed', ({ consumerId }) => this._onConsumerClosed(consumerId));

            s.on('peer-toggle-media', ({ socketId, kind, enabled }) => {
                const peer = this.remotePeers.get(socketId);
                if (peer) peer.info.media = { ...(peer.info.media || {}), [kind]: enabled };
                this._fire('onPeerMedia', socketId, kind, enabled);
            });
            s.on('active-speaker', ({ socketId }) => this._fire('onActiveSpeaker', socketId));
            s.on('signal', (sig) => this._fire('onSignal', sig));
            s.on('chat-message', (msg) => this._fire('onChat', {
                ...msg, mine: msg.socketId === this.selfSocketId,
            }));
            s.on('producer-score', ({ socketId, score }) => this._fire('onQuality', socketId, this._scoreVal(score)));
            s.on('consumer-score', ({ score }) => this._fire('onQuality', 'self', this._scoreVal(score)));
        }

        _scoreVal(score) {
            if (Array.isArray(score)) return Math.round(score.reduce((a, x) => a + (x.score || 0), 0) / score.length);
            return typeof score === 'object' ? (score.score ?? score.producerScore ?? 0) : score;
        }

        _trackPeer(info) {
            const existing = this.remotePeers.get(info.socketId);
            this.remotePeers.set(info.socketId, {
                info,
                stream: existing?.stream || new MediaStream(),
                screenStream: existing?.screenStream || new MediaStream(),
            });
        }

        // ── Local media ──────────────────────────────────────────────────
        async startLocalMedia({ video = true, audio = true, videoDeviceId, audioDeviceId } = {}) {
            const constraints = {
                audio: audio ? (audioDeviceId ? { deviceId: { exact: audioDeviceId } } : true) : false,
                video: video ? {
                    deviceId: videoDeviceId ? { exact: videoDeviceId } : undefined,
                    width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 },
                } : false,
            };
            this.localStream = await navigator.mediaDevices.getUserMedia(constraints);
            this._fire('onLocalStream', this.localStream);
            await this._produceFromStream();
            return this.localStream;
        }

        /** Adopt an already-captured stream (e.g. the lobby preview stream). */
        async useExistingStream(stream) {
            this.localStream = stream;
            this._fire('onLocalStream', stream);
            await this._produceFromStream();
        }

        async _produceFromStream() {
            if (!this.sendTransport) return;
            const audioTrack = this.localStream.getAudioTracks()[0];
            const videoTrack = this.localStream.getVideoTracks()[0];

            if (audioTrack && !this.producers.has('audio')) {
                this.producers.set('audio', await this.sendTransport.produce({
                    track: audioTrack, appData: { source: 'mic' },
                }));
            }
            if (videoTrack && !this.producers.has('video')) {
                this.producers.set('video', await this.sendTransport.produce({
                    track: videoTrack,
                    encodings: SIMULCAST_ENCODINGS,
                    codecOptions: { videoGoogleStartBitrate: 1000 },
                    appData: { source: 'webcam' },
                }));
            }
        }

        async _reproduceLocal() {
            await this._produceFromStream();
            if (this.screenStream) {
                const track = this.screenStream.getVideoTracks()[0];
                if (track) {
                    this.producers.set('screen', await this.sendTransport.produce({
                        track, appData: { source: 'screen' },
                    }));
                }
            }
        }

        // ── Consuming remote media ───────────────────────────────────────
        async _consume({ producerId, socketId, kind, appData }) {
            if (!this.recvTransport) return;
            this._consumedProducerIds = this._consumedProducerIds || new Set();
            if (this._consumedProducerIds.has(producerId)) return;
            this._consumedProducerIds.add(producerId);
            const params = await this._emit('consume', {
                producerId,
                rtpCapabilities: this.device.rtpCapabilities,
                transportId: this.recvTransport.id,
            });
            const consumer = await this.recvTransport.consume({
                id: params.id, producerId, kind: params.kind, rtpParameters: params.rtpParameters,
            });
            const source = appData?.source === 'screen' ? 'screen' : 'camera';
            this.consumers.set(consumer.id, { consumer, socketId, source, producerId });

            if (!this.remotePeers.has(socketId)) this._trackPeer({ socketId, name: 'Participant' });
            const peer = this.remotePeers.get(socketId);
            const target = source === 'screen' ? peer.screenStream : peer.stream;
            target.addTrack(consumer.track);

            await this._emit('resume-consumer', { consumerId: consumer.id });

            consumer.on('transportclose', () => this._onConsumerClosed(consumer.id));
            this._fire('onRemotePeer', socketId, {
                info: peer.info,
                stream: peer.stream,
                screenStream: peer.screenStream,
                hasScreen: peer.screenStream.getTracks().length > 0,
            });
        }

        _onConsumerClosed(consumerId) {
            const entry = this.consumers.get(consumerId);
            if (!entry) return;
            const peer = this.remotePeers.get(entry.socketId);
            if (peer) {
                const target = entry.source === 'screen' ? peer.screenStream : peer.stream;
                target.removeTrack(entry.consumer.track);
                if (entry.source === 'screen') this._fire('onRemoteScreenEnded', entry.socketId);
            }
            entry.consumer.close();
            this.consumers.delete(consumerId);
            this._consumedProducerIds?.delete(entry.producerId);
            if (peer) {
                this._fire('onRemotePeer', entry.socketId, {
                    info: peer.info, stream: peer.stream, screenStream: peer.screenStream,
                    hasScreen: peer.screenStream.getTracks().length > 0,
                });
            }
        }

        _onRemoteProducerGone(producerId) {
            for (const [id, entry] of this.consumers) {
                if (entry.producerId === producerId) this._onConsumerClosed(id);
            }
        }

        // ── Controls ─────────────────────────────────────────────────────
        toggleMic(enabled) {
            this.localStream?.getAudioTracks().forEach((t) => (t.enabled = enabled));
            this.socket?.emit('toggle-media', { kind: 'audio', enabled });
        }

        toggleCamera(enabled) {
            this.localStream?.getVideoTracks().forEach((t) => (t.enabled = enabled));
            this.socket?.emit('toggle-media', { kind: 'video', enabled });
        }

        async switchCamera(deviceId) {
            const newStream = await navigator.mediaDevices.getUserMedia({
                video: { deviceId: { exact: deviceId }, width: { ideal: 1280 }, height: { ideal: 720 } },
            });
            const track = newStream.getVideoTracks()[0];
            const old = this.localStream.getVideoTracks()[0];
            if (old) { track.enabled = old.enabled; this.localStream.removeTrack(old); old.stop(); }
            this.localStream.addTrack(track);
            if (this.producers.has('video')) await this.producers.get('video').replaceTrack({ track });
            this._fire('onLocalStream', this.localStream);
        }

        async switchMic(deviceId) {
            const newStream = await navigator.mediaDevices.getUserMedia({ audio: { deviceId: { exact: deviceId } } });
            const track = newStream.getAudioTracks()[0];
            const old = this.localStream.getAudioTracks()[0];
            if (old) { track.enabled = old.enabled; this.localStream.removeTrack(old); old.stop(); }
            this.localStream.addTrack(track);
            if (this.producers.has('audio')) await this.producers.get('audio').replaceTrack({ track });
        }

        async shareScreen() {
            const stream = await navigator.mediaDevices.getDisplayMedia({
                video: { frameRate: { ideal: 15 } }, audio: false,
            });
            this.screenStream = stream;
            const track = stream.getVideoTracks()[0];
            this.producers.set('screen', await this.sendTransport.produce({
                track, appData: { source: 'screen' },
            }));
            this.socket?.emit('toggle-media', { kind: 'screen', enabled: true });
            track.onended = () => this.stopScreenShare();
            this._fire('onLocalScreen', stream);
            return stream;
        }

        stopScreenShare() {
            const producer = this.producers.get('screen');
            if (producer) {
                this.socket?.emit('close-producer', { producerId: producer.id });
                producer.close();
                this.producers.delete('screen');
            }
            this.screenStream?.getTracks().forEach((t) => t.stop());
            this.screenStream = null;
            this.socket?.emit('toggle-media', { kind: 'screen', enabled: false });
            this._fire('onLocalScreenEnded');
        }

        sendChat(message) {
            const text = String(message || '').trim();
            if (text) this.socket?.emit('chat-message', { message: text });
        }

        raiseHand(raised) { this.socket?.emit('signal', { type: 'raise-hand', data: { raised } }); }
        sendReaction(emoji) { this.socket?.emit('signal', { type: 'reaction', data: { emoji } }); }
        spotlight(socketId) { this.socket?.emit('signal', { type: 'spotlight', data: { socketId } }); }

        admitPatient(patientSocketId) { this.socket?.emit('admit-patient', { patientSocketId }); }
        rejectPatient(patientSocketId) { this.socket?.emit('reject-patient', { patientSocketId }); }

        /** Aggregate outbound WebRTC stats for a simple quality read-out. */
        async getStats() {
            const out = { rtt: null, outboundKbps: 0, packetLossPct: 0, jitter: null };
            if (!this.sendTransport) return out;
            try {
                const stats = await this.sendTransport.getStats();
                let bytes = 0;
                stats.forEach((r) => {
                    if (r.type === 'outbound-rtp') bytes += r.bytesSent || 0;
                    if (r.type === 'remote-inbound-rtp') {
                        // The remote's report about our outbound stream.
                        if (r.roundTripTime != null) out.rtt = Math.round(r.roundTripTime * 1000);
                        if (r.jitter != null) out.jitter = Math.round(r.jitter * 1000);
                        // fractionLost is 0..1 over the last report interval — the
                        // right signal for "how bad is it right now".
                        if (r.fractionLost != null) {
                            out.packetLossPct = Math.max(out.packetLossPct, Math.round(r.fractionLost * 100));
                        }
                    }
                });
                this._lastBytes = this._lastBytes || { t: Date.now(), b: bytes };
                const dt = (Date.now() - this._lastBytes.t) / 1000;
                if (dt > 0) out.outboundKbps = Math.round(((bytes - this._lastBytes.b) * 8) / 1000 / dt);
                this._lastBytes = { t: Date.now(), b: bytes };
            } catch (_) { /* getStats unsupported */ }
            return out;
        }

        endCall() {
            this.socket?.emit('end-call');
            this.leave();
        }

        leave() {
            try {
                this.localStream?.getTracks().forEach((t) => t.stop());
                this.screenStream?.getTracks().forEach((t) => t.stop());
                this.producers.forEach((p) => p.close());
                this.consumers.forEach((c) => c.consumer.close());
                this.sendTransport?.close();
                this.recvTransport?.close();
                this.socket?.emit('leave-room');
                this.socket?.disconnect();
            } catch (e) { console.error('leave() cleanup', e); }
            this.joined = false;
        }
    }

    global.AMHVideoCall = AMHVideoCall;
})(window);

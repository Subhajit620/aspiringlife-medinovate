/**
 * Mediasoup SFU + Socket.IO signaling server for Aspiring Medinovate video
 * consultations.
 *
 * Standalone Node service — the rest of the app is PHP/MongoDB (see /backend).
 * The PHP side (`/backend/api/appointments/video-access.php`) issues a
 * short-lived HS256 JWT bound to an appointment_id + role + name; this server
 * verifies that token (no shared library — a tiny crypto-based verifier lives
 * in `verifyJwt` below) and derives the room, role and display name from it so
 * a client can't join a consultation it wasn't booked into or lie about its
 * role. In development (NODE_ENV !== 'production') an unsigned "dev-token" is
 * still accepted so two browser tabs can be tested without the PHP backend.
 *
 * Features handled here:
 *   - Waiting room: patients wait until the doctor admits them.
 *   - HD video with simulcast (3 spatial layers) — mediasoup adapts bitrate
 *     per consumer's available bandwidth automatically.
 *   - Existing-producer replay: a peer joining a call already in progress is
 *     told about every track the other peers are already sending (the classic
 *     "second person joins and sees a black screen" bug).
 *   - Active-speaker detection via mediasoup's AudioLevelObserver.
 *   - Mic/camera mute-state broadcast, screen share, in-call chat, emoji
 *     reactions / raise-hand / spotlight (generic `signal` relay).
 *   - Server-authoritative consultation timer (call-started once both roles
 *     are active).
 *   - Per-producer / per-consumer network quality scores.
 *   - Auto-reconnect: client rejoins and re-produces; server cleans up the
 *     stale peer on disconnect.
 *
 * Run: npm install && cp .env.example .env && npm start
 */
'use strict';

const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const crypto = require('crypto');
const os = require('os');
const express = require('express');
const cors = require('cors');
const http = require('http');
const { Server } = require('socket.io');
const mediasoup = require('mediasoup');

const PORT = Number(process.env.PORT || 4000);
const CORS_ORIGIN = (process.env.CORS_ORIGIN || 'http://localhost:8000')
    .split(',').map(s => s.trim()).filter(Boolean);
const LISTEN_IP = process.env.MEDIASOUP_LISTEN_IP || '0.0.0.0';
const ANNOUNCED_IP = process.env.MEDIASOUP_ANNOUNCED_IP || '127.0.0.1';
const RTC_MIN_PORT = Number(process.env.MEDIASOUP_MIN_PORT || 40000);
const RTC_MAX_PORT = Number(process.env.MEDIASOUP_MAX_PORT || 40100);
const IS_PROD = process.env.NODE_ENV === 'production';
// Must match the PHP backend's JWT_SECRET (which falls back to APP_KEY, which
// falls back to this same dev string). Override in .env for any real deploy.
const JWT_SECRET = process.env.JWT_SECRET || 'insecure-dev-key-change-me';

const MEDIA_CODECS = [
    { kind: 'audio', mimeType: 'audio/opus', clockRate: 48000, channels: 2 },
    {
        kind: 'video', mimeType: 'video/VP8', clockRate: 90000,
        parameters: { 'x-google-start-bitrate': 1000 },
    },
    {
        kind: 'video', mimeType: 'video/H264', clockRate: 90000,
        parameters: {
            'packetization-mode': 1,
            'profile-level-id': '42e01f',
            'level-asymmetry-allowed': 1,
        },
    },
];

// STUN/TURN handed to the browser so ICE can traverse restrictive NATs.
// Without a TURN server, calls fail for a meaningful fraction of real users
// (mobile / corporate networks) even though localhost/LAN testing works.
const ICE_SERVERS = [];
if (process.env.STUN_URL) ICE_SERVERS.push({ urls: process.env.STUN_URL });
if (process.env.TURN_URL && process.env.TURN_USERNAME) {
    ICE_SERVERS.push({
        urls: process.env.TURN_URL.split(',').map(s => s.trim()),
        username: process.env.TURN_USERNAME,
        credential: process.env.TURN_CREDENTIAL || '',
    });
}

const WEBRTC_TRANSPORT_OPTIONS = {
    listenIps: [{ ip: LISTEN_IP, announcedIp: ANNOUNCED_IP }],
    enableUdp: true,
    enableTcp: true,
    preferUdp: true,
    initialAvailableOutgoingBitrate: 800000,
};

// ── Tiny dependency-free HS256 JWT verifier ───────────────────────────────
// The PHP side signs with firebase/php-jwt (HS256). We only need to verify:
// recompute HMAC-SHA256 over "header.payload" and constant-time compare, then
// check `exp`. Returns the decoded payload or throws.
function b64urlToBuf(s) {
    s = s.replace(/-/g, '+').replace(/_/g, '/');
    while (s.length % 4) s += '=';
    return Buffer.from(s, 'base64');
}
function verifyJwt(token, secret) {
    const parts = String(token || '').split('.');
    if (parts.length !== 3) throw new Error('malformed token');
    const [h, p, sig] = parts;
    const expected = crypto.createHmac('sha256', secret).update(`${h}.${p}`).digest();
    const got = b64urlToBuf(sig);
    if (expected.length !== got.length || !crypto.timingSafeEqual(expected, got)) {
        throw new Error('bad signature');
    }
    const payload = JSON.parse(b64urlToBuf(p).toString('utf8'));
    if (payload.exp && Date.now() / 1000 > payload.exp) throw new Error('token expired');
    return payload;
}

/**
 * Resolve the socket's identity from its handshake auth. Returns
 * { roomId, role, name, userId, verified }. Throws only when a token is
 * present but invalid — a missing token in dev falls back to the client-
 * supplied join payload.
 */
function resolveIdentity(handshakeAuth, joinPayload) {
    const token = handshakeAuth?.token;
    if (token && token !== 'dev-token') {
        const claims = verifyJwt(token, JWT_SECRET);
        return {
            roomId: claims.appointment_id || claims.room_id || joinPayload.roomId,
            role: claims.role,
            name: claims.name || claims.role,
            userId: claims.user_id || null,
            verified: true,
        };
    }
    if (IS_PROD) throw new Error('authentication required');
    return {
        roomId: joinPayload.roomId,
        role: joinPayload.role,
        name: joinPayload.name || joinPayload.role,
        userId: joinPayload.userId || null,
        verified: false,
    };
}

// ── Mediasoup worker pool ─────────────────────────────────────────────────
// One worker per CPU core; routers are round-robined across them.
const workers = [];
let nextWorkerIdx = 0;
async function initWorkers() {
    const count = Math.max(1, Number(process.env.MEDIASOUP_WORKERS) || Math.min(2, os.cpus().length));
    for (let i = 0; i < count; i++) {
        const w = await mediasoup.createWorker({
            rtcMinPort: RTC_MIN_PORT,
            rtcMaxPort: RTC_MAX_PORT,
            logLevel: 'warn',
        });
        w.on('died', () => {
            console.error('[mediasoup] worker died — exiting for the process manager to restart');
            process.exit(1);
        });
        workers.push(w);
    }
    console.log(`[mediasoup] ${workers.length} worker(s) started`);
}
function pickWorker() {
    const w = workers[nextWorkerIdx];
    nextWorkerIdx = (nextWorkerIdx + 1) % workers.length;
    return w;
}

// ── Room state ───────────────────────────────────────────────────────────
const rooms = new Map();               // roomId -> Room
const roomCreationPromises = new Map(); // roomId -> Promise<Room>

class Room {
    constructor(id, router, audioLevelObserver) {
        this.id = id;
        this.router = router;
        this.audioLevelObserver = audioLevelObserver;
        this.peers = new Map(); // socketId -> Peer
        this.startedAt = null;  // set once doctor + patient are both active
    }
}

class Peer {
    constructor(socketId, role, name, userId) {
        this.socketId = socketId;
        this.role = role;                    // 'doctor' | 'patient'
        this.name = name;
        this.userId = userId;
        this.admitted = role === 'doctor';   // doctors are always in; patients wait
        this.handRaised = false;
        this.media = { audio: true, video: true, screen: false };
        this.transports = new Map();
        this.producers = new Map();
        this.consumers = new Map();
    }
    close() {
        this.consumers.forEach(c => c.close());
        this.producers.forEach(p => p.close());
        this.transports.forEach(t => t.close());
    }
    info() {
        return {
            socketId: this.socketId, role: this.role, name: this.name,
            handRaised: this.handRaised, media: this.media,
        };
    }
}

// Doctor and patient can join within milliseconds of each other; without the
// in-flight-promise guard both would see rooms.has() === false, each create a
// Router, and the second Room would silently overwrite the first — leaving one
// peer in an orphaned room. Cache the creation Promise, not just the result.
async function getOrCreateRoom(roomId) {
    if (rooms.has(roomId)) return rooms.get(roomId);
    if (roomCreationPromises.has(roomId)) return roomCreationPromises.get(roomId);

    const creation = (async () => {
        const router = await pickWorker().createRouter({ mediaCodecs: MEDIA_CODECS });
        const audioLevelObserver = await router.createAudioLevelObserver({
            maxEntries: 1, threshold: -70, interval: 800,
        });
        const room = new Room(roomId, router, audioLevelObserver);

        audioLevelObserver.on('volumes', (volumes) => {
            if (!volumes || !volumes.length) return;
            const { producer, volume } = volumes[0];
            const owner = [...room.peers.values()].find(p => p.producers.has(producer.id));
            if (owner) io.to(room.id).emit('active-speaker', { socketId: owner.socketId, volume });
        });
        audioLevelObserver.on('silence', () => {
            io.to(room.id).emit('active-speaker', { socketId: null });
        });

        rooms.set(roomId, room);
        console.log(`[room ${roomId}] created`);
        return room;
    })();

    roomCreationPromises.set(roomId, creation);
    try { return await creation; }
    finally { roomCreationPromises.delete(roomId); }
}

const activePeers = (room) => [...room.peers.values()].filter(p => p.admitted);

function maybeStartTimer(room) {
    const active = activePeers(room);
    const hasDoctor = active.some(p => p.role === 'doctor');
    const hasPatient = active.some(p => p.role === 'patient');
    if (hasDoctor && hasPatient && !room.startedAt) {
        room.startedAt = Date.now();
        io.to(room.id).emit('call-started', { startedAt: room.startedAt });
    }
}

/** Every producer the other active peers currently have — for a fresh joiner
 *  to consume once its recv transport is ready (see 'get-producers'). */
function listExistingProducers(room, exceptSocketId) {
    const out = [];
    for (const peer of activePeers(room)) {
        if (peer.socketId === exceptSocketId) continue;
        for (const producer of peer.producers.values()) {
            out.push({
                producerId: producer.id,
                socketId: peer.socketId,
                kind: producer.kind,
                appData: producer.appData,
            });
        }
    }
    return out;
}

function broadcastRoster(room) {
    io.to(room.id).emit('roster', {
        peers: activePeers(room).map(p => p.info()),
        waiting: [...room.peers.values()].filter(p => !p.admitted).map(p => p.info()),
    });
}

function closeRoomIfEmpty(room) {
    if (room.peers.size === 0) {
        room.audioLevelObserver?.close();
        room.router.close();
        rooms.delete(room.id);
        console.log(`[room ${room.id}] closed (empty)`);
    }
}

// ── HTTP + Socket.IO ─────────────────────────────────────────────────────
const app = express();
app.use(cors({ origin: CORS_ORIGIN, credentials: true }));
app.get('/health', (req, res) => res.json({ status: 'ok', rooms: rooms.size, workers: workers.length }));

const httpServer = http.createServer(app);
const io = new Server(httpServer, { cors: { origin: CORS_ORIGIN, credentials: true } });

io.on('connection', (socket) => {
    let currentRoomId = null;

    socket.on('join-room', async (payload, cb) => {
        try {
            let id;
            try {
                id = resolveIdentity(socket.handshake.auth, payload || {});
            } catch (authErr) {
                return cb({ error: `Authentication failed: ${authErr.message}` });
            }
            if (!id.roomId || !['doctor', 'patient'].includes(id.role)) {
                return cb({ error: 'A valid room and role are required' });
            }

            currentRoomId = id.roomId;
            socket.join(id.roomId);
            const room = await getOrCreateRoom(id.roomId);

            const peer = new Peer(socket.id, id.role, id.name, id.userId);
            room.peers.set(socket.id, peer);

            if (!peer.admitted) {
                // Patient waits for the doctor to admit them.
                io.to(id.roomId).emit('patient-waiting', { socketId: socket.id, name: peer.name });
                broadcastRoster(room);
                return cb({ waiting: true });
            }

            maybeStartTimer(room);
            socket.to(id.roomId).emit('peer-joined', peer.info());
            cb({
                waiting: false,
                selfSocketId: socket.id,
                routerRtpCapabilities: room.router.rtpCapabilities,
                peers: activePeers(room).filter(p => p.socketId !== socket.id).map(p => p.info()),
                startedAt: room.startedAt,
            });
            broadcastRoster(room);
        } catch (err) {
            console.error('join-room error:', err);
            cb({ error: 'Could not join room' });
        }
    });

    socket.on('admit-patient', ({ patientSocketId }, cb) => {
        try {
            const room = rooms.get(currentRoomId);
            const self = room?.peers.get(socket.id);
            const patient = room?.peers.get(patientSocketId);
            if (!room || !self || self.role !== 'doctor' || !patient) {
                return cb?.({ error: 'Not allowed' });
            }
            patient.admitted = true;
            maybeStartTimer(room);

            io.to(patientSocketId).emit('admitted', {
                selfSocketId: patientSocketId,
                routerRtpCapabilities: room.router.rtpCapabilities,
                peers: activePeers(room).filter(p => p.socketId !== patientSocketId).map(p => p.info()),
                startedAt: room.startedAt,
            });
            // Tell everyone already in the call (not the patient — they learn
            // the roster from the `admitted` payload above).
            io.to(currentRoomId).except(patientSocketId).emit('peer-joined', patient.info());
            broadcastRoster(room);
            cb?.({ success: true });
        } catch (err) {
            console.error('admit-patient error:', err);
            cb?.({ error: 'Could not admit patient' });
        }
    });

    socket.on('reject-patient', ({ patientSocketId }) => {
        try {
            const room = rooms.get(currentRoomId);
            if (room?.peers.get(socket.id)?.role !== 'doctor') return;
            io.to(patientSocketId).emit('admission-denied');
        } catch (err) { console.error('reject-patient error:', err); }
    });

    socket.on('create-transport', async ({ direction }, cb) => {
        try {
            const room = rooms.get(currentRoomId);
            const peer = room?.peers.get(socket.id);
            if (!room || !peer) return cb({ error: 'Not in room' });

            const transport = await room.router.createWebRtcTransport(WEBRTC_TRANSPORT_OPTIONS);
            transport.appData = { direction };
            peer.transports.set(transport.id, transport);
            transport.on('dtlsstatechange', (s) => { if (s === 'closed') transport.close(); });

            cb({
                id: transport.id,
                iceParameters: transport.iceParameters,
                iceCandidates: transport.iceCandidates,
                dtlsParameters: transport.dtlsParameters,
                iceServers: ICE_SERVERS,
            });
        } catch (err) {
            console.error('create-transport error:', err);
            cb({ error: 'Could not create transport' });
        }
    });

    socket.on('get-producers', (_payload, cb) => {
        try {
            const room = rooms.get(currentRoomId);
            if (!room) return cb({ producers: [] });
            cb({ producers: listExistingProducers(room, socket.id) });
        } catch (err) {
            console.error('get-producers error:', err);
            cb({ producers: [] });
        }
    });

    socket.on('restart-ice', async ({ transportId }, cb) => {
        try {
            const transport = rooms.get(currentRoomId)?.peers.get(socket.id)?.transports.get(transportId);
            if (!transport) return cb({ error: 'Transport not found' });
            const iceParameters = await transport.restartIce();
            cb({ iceParameters });
        } catch (err) {
            console.error('restart-ice error:', err);
            cb({ error: 'Could not restart ICE' });
        }
    });

    socket.on('connect-transport', async ({ transportId, dtlsParameters }, cb) => {
        try {
            const transport = rooms.get(currentRoomId)?.peers.get(socket.id)?.transports.get(transportId);
            if (!transport) return cb({ error: 'Transport not found' });
            await transport.connect({ dtlsParameters });
            cb({ success: true });
        } catch (err) {
            // A malformed dtlsParameters payload would otherwise be an
            // unhandled rejection — fatal by default, taking every room down.
            console.error('connect-transport error:', err);
            cb({ error: 'Could not connect transport' });
        }
    });

    socket.on('produce', async ({ transportId, kind, rtpParameters, appData }, cb) => {
        try {
            const room = rooms.get(currentRoomId);
            const peer = room?.peers.get(socket.id);
            const transport = peer?.transports.get(transportId);
            if (!room || !peer || !transport) return cb({ error: 'Not ready to produce' });

            const producer = await transport.produce({ kind, rtpParameters, appData });
            peer.producers.set(producer.id, producer);

            if (kind === 'audio') {
                room.audioLevelObserver.addProducer({ producerId: producer.id }).catch(() => {});
            }
            producer.on('score', (score) => {
                io.to(currentRoomId).emit('producer-score', { socketId: socket.id, producerId: producer.id, score });
            });
            producer.on('transportclose', () => peer.producers.delete(producer.id));

            socket.to(currentRoomId).emit('new-producer', {
                producerId: producer.id, socketId: socket.id, kind, appData,
            });
            cb({ id: producer.id });
        } catch (err) {
            console.error('produce error:', err);
            cb({ error: 'Could not produce' });
        }
    });

    socket.on('close-producer', ({ producerId }) => {
        try {
            const peer = rooms.get(currentRoomId)?.peers.get(socket.id);
            const producer = peer?.producers.get(producerId);
            if (!producer) return;
            producer.close();
            peer.producers.delete(producerId);
            socket.to(currentRoomId).emit('producer-closed', { producerId });
        } catch (err) { console.error('close-producer error:', err); }
    });

    socket.on('consume', async ({ producerId, rtpCapabilities, transportId }, cb) => {
        try {
            const room = rooms.get(currentRoomId);
            const peer = room?.peers.get(socket.id);
            const transport = peer?.transports.get(transportId);
            if (!room || !transport) return cb({ error: 'Not ready to consume' });
            if (!room.router.canConsume({ producerId, rtpCapabilities })) {
                return cb({ error: 'Cannot consume this producer' });
            }

            const consumer = await transport.consume({
                producerId, rtpCapabilities, paused: true, // client resumes once attached
            });
            peer.consumers.set(consumer.id, consumer);

            consumer.on('producerclose', () => {
                io.to(socket.id).emit('consumer-closed', { consumerId: consumer.id });
                consumer.close();
                peer.consumers.delete(consumer.id);
            });
            consumer.on('score', (score) => socket.emit('consumer-score', { consumerId: consumer.id, score }));

            cb({ id: consumer.id, producerId, kind: consumer.kind, rtpParameters: consumer.rtpParameters });
        } catch (err) {
            console.error('consume error:', err);
            cb({ error: 'Could not consume' });
        }
    });

    socket.on('resume-consumer', async ({ consumerId }, cb) => {
        try {
            const consumer = rooms.get(currentRoomId)?.peers.get(socket.id)?.consumers.get(consumerId);
            if (!consumer) return cb?.({ error: 'Consumer not found' });
            await consumer.resume();
            cb?.({ success: true });
        } catch (err) {
            console.error('resume-consumer error:', err);
            cb?.({ error: 'Could not resume consumer' });
        }
    });

    // Mic/camera/screen state — UI only; the actual track enable/disable is
    // client-side. Kept on the Peer so late joiners get it in the roster.
    socket.on('toggle-media', ({ kind, enabled }) => {
        try {
            const peer = rooms.get(currentRoomId)?.peers.get(socket.id);
            if (!peer || !['audio', 'video', 'screen'].includes(kind)) return;
            peer.media[kind] = enabled;
            socket.to(currentRoomId).emit('peer-toggle-media', { socketId: socket.id, kind, enabled });
        } catch (err) { console.error('toggle-media error:', err); }
    });

    // Generic relay for hand-raise, emoji reactions and doctor spotlight.
    socket.on('signal', ({ type, data }) => {
        try {
            const room = rooms.get(currentRoomId);
            const peer = room?.peers.get(socket.id);
            if (!peer) return;
            if (type === 'raise-hand') peer.handRaised = !!data?.raised;
            io.to(currentRoomId).emit('signal', {
                type, data, from: socket.id, name: peer.name, role: peer.role,
            });
        } catch (err) { console.error('signal error:', err); }
    });

    socket.on('chat-message', ({ message }) => {
        try {
            const peer = rooms.get(currentRoomId)?.peers.get(socket.id);
            if (!peer || !message) return;
            io.to(currentRoomId).emit('chat-message', {
                socketId: socket.id,
                message: String(message).slice(0, 2000),
                senderName: peer.name,
                senderRole: peer.role,
                time: new Date().toISOString(),
            });
        } catch (err) { console.error('chat-message error:', err); }
    });

    socket.on('end-call', () => {
        try { io.to(currentRoomId).emit('call-ended', { by: socket.id }); }
        catch (err) { console.error('end-call error:', err); }
    });

    // Runs on 'leave-room' AND on every disconnect (network drop, tab close,
    // crash) — the most-executed cleanup path here, so a single unguarded
    // throw is the likeliest way to take the whole server down.
    function leaveCurrentRoom() {
        try {
            if (!currentRoomId) return;
            const room = rooms.get(currentRoomId);
            if (!room) return;
            room.peers.get(socket.id)?.close();
            room.peers.delete(socket.id);
            // io.to (not socket.to) — on 'disconnect' the socket has already
            // left its rooms, so socket.to(...) would reach nobody.
            io.to(currentRoomId).emit('peer-left', { socketId: socket.id });
            broadcastRoster(room);
            closeRoomIfEmpty(room);
            currentRoomId = null;
        } catch (err) {
            console.error('leaveCurrentRoom cleanup error:', err);
        }
    }

    socket.on('leave-room', leaveCurrentRoom);
    socket.on('disconnect', leaveCurrentRoom);
});

// Backstop on top of the per-handler try/catch (which is the real fix). Node
// treats an unhandled rejection as fatal by default; a server holding dozens
// of unrelated calls should log and stay up rather than drop them all over
// one edge case. A process manager restarting on a genuine crash is still the
// right safety net for actually-fatal states.
process.on('unhandledRejection', (err) => console.error('[unhandledRejection]', err));
process.on('uncaughtException', (err) => console.error('[uncaughtException]', err));

initWorkers()
    .then(() => httpServer.listen(PORT, () => {
        console.log(`[signaling] listening on :${PORT} (CORS: ${CORS_ORIGIN.join(', ')})`);
    }))
    .catch((err) => {
        console.error('Failed to start mediasoup worker:', err);
        process.exit(1);
    });

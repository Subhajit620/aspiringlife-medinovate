# Video Signaling (Mediasoup + Socket.IO)

Node.js-only, by design — Mediasoup can't run in PHP. Everything else in
this project (auth, booking, doctors, prescriptions) is PHP + MongoDB; see
`/backend`. This service never touches MongoDB directly — it only knows
`roomId` (we use the PHP backend's `appointment_id`) and two roles,
`doctor` / `patient`.

## What's real vs. what needs your own testing

- **Server (`server.js`) is real and was tested against the actual mediasoup
  binary.** An automated `socket.io-client` smoke test covers: HS256 JWT
  verification (bad tokens rejected), doctor join, waiting-room → admit,
  WebRTC transport params (incl. `iceServers`), `get-producers`, chat relay
  with server-trusted sender name, `signal` relay (reactions / raise-hand),
  `toggle-media` relay, and `peer-left` cleanup on disconnect. The
  concurrent-join race (two peers → two orphaned rooms) is still guarded —
  see the comment above `getOrCreateRoom`.
- **The browser media path (`js/webrtc-client.js` producing/consuming real
  camera & mic) has NOT been run in two browsers** — that needs real media
  devices. Signaling up to transport creation is verified; the
  mediasoup-client producer/consumer calls follow the standard pattern but
  treat them as reviewed-not-verified until you've run a real 2-tab call.
- **`video-call.html` is now fully wired to `js/webrtc-client.js`** (lobby →
  waiting room → admit → grid/spotlight → screen share → chat → reactions →
  device switching → reconnect → post-call). The old simulated-camera demo
  flow is gone.

## Auth

`backend/api/appointments/video-access.php` issues a short-lived HS256 JWT
(`appointment_id`, `role`, `name`, `user_id`, 3 h expiry). The client passes
it as `socket.handshake.auth.token`; the server verifies it with a
dependency-free verifier (`verifyJwt` in `server.js`) against `JWT_SECRET`,
which **must match the PHP backend's** `JWT_SECRET` (→ `APP_KEY`). Room, role
and display name are taken from the token, not from the client. In
development (`NODE_ENV !== production`) an unsigned `"dev-token"` is accepted
so two tabs work without the PHP backend.

## Run it

```bash
cd video-signaling
npm install
cp .env.example .env      # edit MEDIASOUP_ANNOUNCED_IP for anything beyond localhost
npm start
```

`GET /health` returns `{"status":"ok","rooms":N}` once it's up.

## Integrating into a page

See `video-call.html` for the full reference. Minimal shape:

```html
<script src="https://cdn.socket.io/4.7.4/socket.io.min.js"></script>
<!-- mediasoup-client is ESM-only (no browser UMD build). Load as a module: -->
<script type="module">
  window.mediasoupClient = await import('https://cdn.jsdelivr.net/npm/mediasoup-client@3.7.6/+esm');
  document.dispatchEvent(new Event('mediasoup-ready'));
</script>
<script src="js/webrtc-client.js"></script>
<script>
  const call = new AMHVideoCall({
    signalingUrl, roomId: appointmentId, role, name, token,   // token from video-access.php
    callbacks: {
      onLocalStream: (s) => localVideoEl.srcObject = s,
      onRemotePeer: (sid, p) => attachTiles(sid, p.stream, p.screenStream),
      onPeerLeft: (sid) => removeTile(sid),
      onWaiting: showWaitingRoom,
      onAdmitted: enterCall,
      onPatientWaiting: (peer) => showAdmitButton(peer),   // doctor only
      onCallStarted: (startedAt) => startTimer(startedAt),
      onCallEnded: goToDashboard,
      onChat, onSignal, onQuality, onActiveSpeaker, onConnectionStateChange,
    },
  });
  await call.join();                       // resolves after admit if patient was waiting
  await call.startLocalMedia({ video: true, audio: true });
  // or: await call.useExistingStream(lobbyPreviewStream)  — no 2nd permission prompt
</script>
```

Controls: `toggleMic(bool)`, `toggleCamera(bool)`, `shareScreen()` /
`stopScreenShare()`, `switchCamera(id)` / `switchMic(id)`, `sendChat(text)`,
`raiseHand(bool)`, `sendReaction(emoji)`, `admitPatient(sid)` /
`rejectPatient(sid)` (doctor), `getStats()`, `endCall()`, `leave()`.

## Deployment (VPS)

1. `npm install --omit=dev` on the server, run with a process manager
   (`pm2 start server.js --name amh-signaling` or a systemd unit).
2. Set `MEDIASOUP_ANNOUNCED_IP` in `.env` to the VPS's **public** IP.
3. Open UDP `MEDIASOUP_MIN_PORT`–`MEDIASOUP_MAX_PORT` (default
   40000–40100) and TCP `PORT` (default 4000) in the firewall.
4. Install Coturn (`coturn.example.conf` in this folder) and put its
   credentials in `.env` — without TURN, calls will fail for a meaningful
   fraction of real-world users behind restrictive NATs, even though
   localhost/LAN testing works fine without it.
5. Put this service behind HTTPS (nginx reverse proxy + certbot, or a
   load balancer) — browsers refuse `getUserMedia()` on plain HTTP for any
   origin other than `localhost`.
6. Scale by running multiple mediasoup Workers (one per CPU core) and
   round-robining `worker.createRouter()` across them — `server.js`
   currently uses a single worker, which is fine for a handful of
   concurrent calls but not for real production load.

# js/vendor/

Third-party libraries the **video consultation** page (`video-call.html`)
needs, checked in so a call still works when a CDN is blocked, throttled or
the machine is offline. (We hit exactly that: `cdn.socket.io` timing out and
jsdelivr's `/+esm` returning 404 in a user's network.)

| File | What | Source |
|------|------|--------|
| `socket.io.min.js` | Socket.IO browser client (UMD, `window.io`) | `socket.io` npm package → `client-dist/socket.io.min.js` (v4.8.x, compatible with the 4.7.x server in `video-signaling/`) |
| `mediasoup-client.min.js` | mediasoup-client, bundled to a standalone IIFE (`window.mediasoupClient`) | see below — mediasoup-client ships **no** browser build |

## Regenerating `mediasoup-client.min.js`

mediasoup-client is CommonJS-only (`lib/*.js` with `require()`), so it has to
be bundled. One command, no config:

```bash
mkdir -p /tmp/msbuild && cd /tmp/msbuild
npm install --no-save mediasoup-client@3.7.6 esbuild
printf "import * as m from 'mediasoup-client'; window.mediasoupClient = m;\n" > entry.js
./node_modules/.bin/esbuild entry.js --bundle --format=iife --platform=browser \
  --target=es2019 --minify --define:process.env.NODE_ENV='"production"' \
  --outfile=mediasoup-client.min.js
cp mediasoup-client.min.js <repo>/js/vendor/
```

Bump the version to match `video-signaling/package.json`'s `mediasoup` major
(client and server must share the same major).

## Regenerating `socket.io.min.js`

```bash
cp video-signaling/node_modules/socket.io/client-dist/socket.io.min.js js/vendor/
```

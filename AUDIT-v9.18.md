# MobTranslate v9.18 — audit hardening (review candidate)
## Run
```sh
node tests/qr-room-regression.cjs
node tests/audit-regression.cjs
npm install --no-save playwright
npx playwright install chromium
MOBTRANSLATE_URL=https://YOUR-STAGING-SITE/ node tests/browser-acceptance.cjs
```
The first two suites use mocks. The browser suite uses real browser contexts, live signaling and local built-in EN/SQ phrases; it has NOT been executed in the audit environment. It also does not prove independent network/NAT, iOS microphone/permissions or WhatsApp behavior. Run on staging before publishing main. Test iOS Safari, Android Chrome, two phones on different networks, and forced TURN manually. Test fresh ASR/TTS model downloads, as pinning a revision changes cache keys. Confirm all 26 Piper paths at the pinned revision.
## TURN
PeerJS's default ICE configuration remains active unless `room-network.js` sets `turnEndpoint` to a same-origin HTTPS credential endpoint. The endpoint must return JSON like `{"iceServers":[{"urls":"stun:your-server"},{"urls":["turns:your-server:443?transport=tcp"],"username":"short-lived-user","credential":"short-lived-secret"}]}` with genuine temporary credentials, Cache-Control: no-store, access controls and rate limits. The example names are placeholders, not working service credentials. Never embed a TURN shared secret in the frontend. Configure and operate your own or managed TURN service first. Set `forceRelay:true` only on staging to test relay. Deployment-specific configuration changes require a new cache version or a cache refresh. QR Room still depends on signaling service availability.
## Dependencies
Whisper and Piper model revisions pinned to public commit IDs. Full binary verification and self-hosting CDN runtime dependencies (PeerJS, QRCode, jsQR, Tesseract, franc, Transformers.js, ONNX and WASM assets) remain release tasks; do not replace working dependencies with unverified downloads or invented checksums. Preserve licenses and verify actual hashes in the deployment pipeline.
## Acceptance and outstanding work
- PWA: verify active controller on clean profile, offline reload, missing optional asset and failed mandatory asset.
- QR: verify host and guest both see roster 2, English/Albanian bidirectional text, retry same invite, no duplicate participant, real ICE/TURN.
- Live: system, local and keyboard; unsupported languages fall back to available recognition or keyboard. Local Live automatically translates recognized text; normal translator still offers review.
- Audio: standalone MP3 share remains, combined text+audio optional. WhatsApp and Viber decide what appears; use file download and separate text fallback.
- AI: operation deadlines and cancellation added, but device API support varies; mobile Chrome/Safari availability must be tested.
- Validate all 100 language codes against each provider's actual capability; UI list does not imply all speech/OCR/export models exist.
- Broader monolith refactoring, dependency vendoring, real-device/relay tests and production infrastructure are not claimed complete.

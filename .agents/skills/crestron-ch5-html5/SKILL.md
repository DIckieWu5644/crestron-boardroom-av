---
name: crestron-ch5-html5
description: >-
  Production template, connection protocol rules, and packaging checklist for
  Crestron HTML5 (CH5) UI projects connecting to Crestron 4-Series processors
  (CP4/RMC4/MC4/PRO4), Crestron Virtual Control (VC-4), and TSW touchpanels.
  ALWAYS activate this skill whenever the user asks to create, edit, debug,
  or package Crestron HTML5 / CH5 / Web XPanel UI files (.ch5z).
---

# Crestron HTML5 (CH5) — Guaranteed Processor & VC-4 Connection Standard

Follow every rule below whenever building or modifying a Crestron CH5 HTML5 project so it connects cleanly on the **first try** to:
- Crestron **4-Series** hardware processors (HTTPS Web Server + WSS port 49200)
- Crestron **VC-4** servers (both HTTPS authenticated AND HTTP-only port 80 + WSS port 49200)
- Crestron **TSW-x70** touchpanels (native `CrComLib` container)
- Local desktop browser preview (auto-fallback offline simulator)

---

## 1. Required Dependencies & Vendor Asset Pipeline (`vite.config.js`)

Install official Crestron packages:
```json
"dependencies": {
  "@crestron/ch5-crcomlib": "^2.21.0",
  "@crestron/ch5-webxpanel": "^2.8.0"
}
```

**Never** rely on Vite/Rollup bundling `@crestron/ch5-crcomlib` or `@crestron/ch5-webxpanel` directly (their UMD bundles and WebXPanel's Web Worker `*.worker.js` break or 404 on processor subpaths).

Instead, in `vite.config.js`:
1. Set **`base: './'`** (mandatory for 4-Series `/ProjectName/` and VC-4 `/VirtualControl/Rooms/<ROOM_ID>/XPanel/` subpaths).
2. Add a Vite plugin (`buildStart` + `configureServer`) that copies:
   - `node_modules/@crestron/ch5-crcomlib/build_bundles/umd/cr-com-lib.js` → `public/vendor/cr-com-lib.js`
   - `node_modules/@crestron/ch5-webxpanel/dist/umd/*.js` (including `*.worker.js`) → `public/vendor/webxpanel/`
3. **CRITICAL VC-4 Empty-JWT Patch inside the vendor copy plugin**:
   `@crestron/ch5-webxpanel@2.8.0` always builds `"Crestron:" + tokenSource + ":" + jwt` and sets `AuthDataPresent` even when `jwt === ""`, causing unauthenticated VC-4 servers to reject CIP `0x26` with status `0x02` (`Connection refused! Rejected with master list entry.`).
   Apply both replacements while copying `dist/umd/*.js` into `public/vendor/webxpanel/` (leaving `node_modules` untouched and preserving 100% standard behavior whenever a real JWT is present):
   ```js
   content = content.replace(
     'n=Ee.jwt,i="Crestron:"+Ee.tokenSource+":"+n,o=i.length',
     'n=Ee.jwt,i=n?"Crestron:"+Ee.tokenSource+":"+n:"",o=i.length'
   );
   content = content.replace(
     'n=Ee.jwt,i=\\x22Crestron:\\x22+Ee.tokenSource+\\x22:\\x22+n,o=i.length',
     'n=Ee.jwt,i=n?\\x22Crestron:\\x22+Ee.tokenSource+\\x22:\\x22+n:\\x22\\x22,o=i.length'
   );
   ```

---

## 2. `index.html` Script Order & Cache Busting

Always load Crestron UMD libraries with **relative paths** and **version query strings** BEFORE `src/main.js` (prevents Chrome disk cache from keeping stale unpatched vendor JS after re-uploading `.ch5z` to VC-4):

```html
<script src="./vendor/cr-com-lib.js?v=2.21.0"></script>
<script src="./vendor/webxpanel/index.js?v=2.8.0-vc4"></script>
<script type="module" src="/src/main.js"></script>
```
Whenever updating vendor/WebXPanel logic in an existing deployment, bump the `?v=...` suffix.

---

## 3. Required `public/config/` Files

1. `public/config/project-config.json`:
   ```json
   {
     "projectName": "ProjectName",
     "version": "1.0.0",
     "config": {
       "controlSystem": {
         "host": "",
         "ipId": "0x03",
         "port": 49200,
         "roomId": ""
       }
     }
   }
   ```
2. `public/config/empty-token.txt`:
   - **0-byte empty file** required for HTTP-only VC-4 servers (see Section 4).

---

## 4. WebXPanel Initialization Rules (`webxpanel.js`)

1. **Bind `window.bridgeReceive*FromNative` BEFORE `WebXPanel.initialize()`**:
   ```js
   if (window.CrComLib) {
     window.bridgeReceiveIntegerFromNative = window.CrComLib.bridgeReceiveIntegerFromNative;
     window.bridgeReceiveBooleanFromNative = window.CrComLib.bridgeReceiveBooleanFromNative;
     window.bridgeReceiveStringFromNative = window.CrComLib.bridgeReceiveStringFromNative;
     window.bridgeReceiveObjectFromNative = window.CrComLib.bridgeReceiveObjectFromNative;
   }
   ```
2. **Auto-detect native TSW vs WebXPanel vs local simulator**:
   - If `window.WebXPanel.runsInContainerApp()` is `true` → native Crestron panel bridge (do NOT initialize WebXPanel).
   - If running on `localhost` / `127.0.0.1` without `?host=` (or `?demo=1`) → local offline simulator mode.
   - Otherwise → initialize `WebXPanel` (`getWebXPanel(true)`).
3. **Auto-extract VC-4 `roomId`**:
   - Parse `roomId` from `window.location.pathname` using:
     `/\/VirtualControl\/(?:Rooms\/)?([^/]+)\//i` (ignore `config`/`webui`).
   - Support URL query overrides: `?host=...&ipId=...&roomId=...&port=...&authtoken=...&tokenUrl=...`.
4. **CRITICAL HTTP-Only VC-4 `tokenUrl` Handling**:
   When hosted on an HTTP-only VC-4 server (`window.location.protocol === 'http:'`, port 443 closed), `@crestron/ch5-webxpanel@2.8.0` defaults `tokenUrl` to `https://<host>/cws/websocket/getWebSocketToken`, which fails with `ERR_CONNECTION_REFUSED` and **aborts `CONNECT_WS`**.
   ```js
   if (authToken) {
     configuration.authToken = authToken;
   } else if (params.get('tokenUrl')) {
     configuration.tokenUrl = params.get('tokenUrl');
   } else if (window.location.protocol === 'http:') {
     configuration.tokenUrl = new URL('./config/empty-token.txt', window.location.href).href;
   }
   ```
   On HTTPS 4-Series / HTTPS VC-4 processors (`https:`), `tokenUrl` is left unset so Crestron's native `/cws/websocket/getWebSocketToken` works normally.

---

## 5. UI Robustness While Connecting

- **Never blank out all tabs**: `CrComLib.subscribeState('b', join, cb)` fires initial `false` values before CIP connects. Always keep a default tab visible if all tab feedback joins are `false`.
- **Connecting & Self-Signed Cert Helper Overlay**:
  - Show while `mode === 'webxpanel-connecting'` positioned **below `.topbar`** (`top: <topbar-height>`) so the top bar & Diagnostics button are never occluded.
  - Include a one-click link to `https://<host>:<port>/` explaining that opening port `49200` and accepting the self-signed certificate (seeing `404` = trusted) enables `wss://` in Chrome/Edge, plus a Refresh button.
- **Diagnostics Modal**: Always allow toggling locally even while disconnected, and display live C# `ProcessorInfo`, `ProcessorIp`, `ProgramVersion`, `RoomId`, and `IPID`.

---

## 6. Packaging & Mandatory Verification Before Reporting Done

1. Build and archive with official Crestron CLI:
   ```powershell
   npm run build
   ch5-cli archive -p <ProjectName> -d dist -o <OutputDir>
   ```
2. Verify `.ch5z` contents include:
   - Outer: `<ProjectName>_manifest.json` + `<ProjectName>.ch5`
   - Inner: `appui/manifest`, `index.html` (relative paths + cache-busted vendor scripts), `config/project-config.json`, `config/empty-token.txt`, `vendor/cr-com-lib.js`, `vendor/webxpanel/index.js` + `*.worker.js` (with empty-JWT patch verified).
3. When a real VC-4 or 4-Series processor is available, test end-to-end with real Chrome (`--headless=new --ignore-certificate-errors --remote-debugging-port=...`) against the hosted URL and verify:
   - **0 console errors**
   - Connection badge turns online (`VC-4 • <ROOM_ID> • <IPID>` or `4-SERIES • <IPID>`)
   - Live serial feedback from the C# program renders in DOM
   - Interactive button/slider actions round-trip through the processor cleanly.

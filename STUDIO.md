# Hand Echo 0.1.0 · Weave

Turn a freestyle performance into a layered video and keep the settings behind the moments you like.

## Use

Open `dist/index.html` in desktop Chrome or Edge. The local copy needs no installation, login, network connection or build step. The separate portable HTML contains the same app.

- The eight-second demo opens in Weave. Switch to Live in front to compare the crossing. Original shows the input.
- Drop a supported video onto the page or choose Use camera. The preview mirrors the camera. Closing the source or opening Takes releases that camera. If permission is unavailable, try importing a local H.264 MP4. Browser video decoder support varies.
- Arms estimates visible arms and hands together. Keep shoulders in frame for better results. Motion follows pixel changes throughout the scene. LEDs selects bright pixels. Threshold controls how selective the latter two masks are.
- Weave places echoes 1 and 3 behind the live selection and 2 and 4 over it. A single echo goes above the selection. This is an artistic layer order. It never estimates physical depth.
- For a still comparison, scrub to a moment. Save it in Arms, then in Motion, waiting for the preview to update each time. Label the takes with what you see. No fixed phrase is required.

## What stays on the device

Save moment keeps two preview-size PNGs, the rendered frame and the corresponding input. Original mode saves a single frame. Record captures up to 60 seconds of the visible canvas without audio. It stops at the imported clip's loop boundary. Resolution is capped at 960 px on the long edge and roughly 0.5 megapixels. The source file itself is never added to the take store.

Takes uses IndexedDB when available. Different files, browsers or private windows can have separate storage. Download valuable takes. A session export is JSON metadata only. Select a take to get individual media, edit the note or restore its starting look. A matching loaded filename allows a seek, so check the source before reusing settings.

## Data

`handEcho/1` records source names, approximate source times, settings, requested delays, selected samples and notes. Clip records include parameter changes and an observations list for rendered previews. The `at` field is elapsed recording time in seconds. The `source` and `samples` fields are source-clock seconds. Demo samples wrap at 8 s. A missing echo is null. These observations describe displayed previews and do not guarantee one sample per encoded video frame. Exported JSON can contain local filenames and notes.

## Project layout

| Path | Responsibility |
| --- | --- |
| `dist/index.html` and `dist/src/studio.css` | Local interface and responsive layout |
| `dist/src/studio.js` | Input, playback, capture, notes and browser storage |
| `dist/src/engine.js` | Canvas compositor, timestamp history, motion and LED selection |
| `dist/src/arms.js` | Local BodyPix adapter for real video |
| `dist/src/demo.js` | Original vector animation with matching known silhouettes |
| `dist/vendor/bodypix.bundle.js` | Runtime, weights, WebAssembly and embedded license |
| `dist/_headers` | Pages permissions for the camera on the studio origin, with microphone and geolocation disabled |
| `vendor/` | License, references and optional rebuild script for the bundle |

The compositor accepts a canvas and any same-size alpha mask. A second project can provide its own frames and masks without loading the studio, recorder or model. A package release can wait for that second use.

## Limits

The demo uses drawn masks. Live segmentation is approximate, particularly with tiny hands, darkness, fast crossings and partial bodies. Preview speed depends on the machine. Scrub a file to resample a single moment. LED mode can pick up bright objects anywhere. The demo and simulated camera tests provide no accuracy measurement for a real performer.

## Development

Edit the files in `dist/` directly. This is the entire [Cloudflare Pages site](README.md#cloudflare-pages). Keep local clips outside it. To export a portable HTML file, run `python3 build.py` or supply a destination outside `dist/`. This optional export uses the Python standard library and the embedded bundle. See [vendor notes](vendor/README.md) for attribution and optional rebuilding.

Run `node tests/engine.test.cjs` for timing and selection tests. With Python Playwright and Chromium installed, run `python3 tests/browser.py` or supply a path to a generated HTML. The smoke test uses a synthetic camera feed in a clean offline browser context. Set CHROME_BIN to override the browser executable.

## Phone previews

For a connected Pages project, push the feature branch and open the [branch alias](https://developers.cloudflare.com/pages/configuration/preview-deployments/) in Safari. For example, the branch `feature/hand-echo-studio` gets the alias `feature-hand-echo-studio.<project>.pages.dev`. Copy the actual address from Cloudflare. The alias follows new deployments, while each commit also gets its own URL. Previews are public by default. Cloudflare Access can restrict who opens the studio.

To try the camera **before the first merge** without a Pages project, use a temporary [Cloudflare Quick Tunnel](https://developers.cloudflare.com/tunnel/get-started/quick-tunnels/). With Python and `cloudflared` installed, run the first command from the repository root and the second in another terminal.

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
cloudflared tunnel --url http://127.0.0.1:8000
```

Open the printed HTTPS address on the iPhone. Anyone with that temporary link can access the served directory while the tunnel is running. The Python server does not apply Pages header rules. Download any takes you want to keep, then stop both commands with Ctrl+C. Use the stable Pages URL for the Home Screen shortcut.

For a Chromium check with a narrow touch viewport, set HAND_ECHO_PHONE=1 before running the browser test. This covers a simulated camera, recording and importing a clip. Check Safari permissions, front-camera orientation, recording and saving a clip on a physical iPhone separately.

# Hand Echo

Make delayed arm silhouettes weave through your current movements. Use a camera, import a video, or start with the animated glove demo.

## Try the studio

Open `dist/index.html` on a computer in Chrome or Edge. To make a portable copy, run `python3 build.py` and open `HandEcho.html`. Both versions include the arm model.

The default **Weave** view mixes three earlier positions at 250, 500 and 750 ms. Switch to **Live in front** to keep both current hands above every echo. Switch between **Arms**, **Motion** and **LEDs** to see what each method follows.

## On an iPhone

Open the Cloudflare Pages HTTPS address directly in Safari. To keep the studio on your phone, use **Share → Add to Home Screen → Open as Web App → Add**.

- **Live preview.** Set the phone on a tripod with the screen facing you. Tap **Use camera**, allow access, then tap **Record**. The studio requests the front camera and mirrors the preview. Tap **Stop**, then open **Takes** to save the processed clip.
- **Keep the original.** Record in the Camera app with either lens. Tap **Import video** in Hand Echo and choose the clip from Photos. The source stays on your device. You can replay one take with different settings.
- **Try a gloving clip.** For bright fingertips against a dark background, start with **LEDs**. Raise the threshold until room lights and reflections drop out. For well-lit open palms, try **Arms**.

In-app recordings are silent, preview-size and limited to 60 seconds or the end of an imported clip, whichever comes first. Download favorites before clearing browser storage. The demo has exact drawn masks. The model estimates real arms and may lose small fingers or include part of the face during crossings.

## Cloudflare Pages

In [Cloudflare](https://dash.cloudflare.com/), open **Workers & Pages → Create application → Pages** and import the existing GitHub repository **dylantodd/handEcho**. If you are setting this up for the first time, make sure `main` contains `dist/index.html` before the first production deployment.

| Setting | Value |
| --- | --- |
| Production branch | `main` |
| Framework preset | None |
| Root directory | Leave blank (repository root) |
| Build command | Leave blank |
| Build output directory | `dist` |
| Preview deployments | Enable for non-production branches |

Select **Save and Deploy**. Open the HTTPS address Pages returns. Use the site root without adding `/dist`. Edit and commit the files inside `dist/` directly. No build, secrets, Worker or storage service are required. Cloudflare serves the interface and model. The browser processes the footage locally.

For branch testing, use the stable branch alias under **Deployments → View build**. Different addresses have separate take libraries. Download any clips you want to keep before switching to production. [Preview options before merging](STUDIO.md#phone-previews) · [Pages Git setup](https://developers.cloudflare.com/pages/get-started/git-integration/)

## First experiment

Can another viewer tell whether only the arms repeat while the rest of the scene moves? Try an open-hand pass first. Compare Arms and Motion at the same moment, then look for any extra face, shirt or background trails.

[Studio guide and development](STUDIO.md) · [Experiment plan](EXPERIMENT.md) · [Gesture notebook](NOTEBOOK.md) · [Model and runtime credits](vendor/README.md)

# Hand Echo

Make delayed arm silhouettes weave through your current movements. Use a camera, import a video, or start with the animated glove demo.

## Try the studio

Open `index.html` on a computer in Chrome or Edge. No install or model download is needed. To make a single portable file, run `python3 build.py` and open `HandEcho.html`.

The default **Weave** view mixes three earlier positions at 250, 500 and 750 ms. Switch to **Live in front** to keep both current hands above every echo. Switch between **Arms**, **Motion** and **LEDs** to see what each method follows.

## On an iPhone

Open the app at a trusted HTTPS address in Safari. A GitHub source page or an attachment preview cannot serve as the camera page. To keep the app on your phone, use **Share → Add to Home Screen → Open as Web App → Add**.

- **Live preview.** Set the phone on a tripod with the screen facing you. Tap **Use camera**, allow access, then tap **Record**. The studio requests the front camera and mirrors the preview. Tap **Stop**, then open **Takes** to save the processed clip.
- **Keep the original.** Record in the Camera app with either lens. Tap **Import video** in Hand Echo and choose the clip from Photos. The source stays on your device. You can replay one take with different settings.

In-app recordings are silent, preview-size and limited to 60 seconds or the end of an imported clip, whichever comes first. Download favorites before clearing browser storage. The demo has exact drawn masks. The model estimates real arms and may lose small fingers or include part of the face during crossings.

## First experiment

Can another viewer tell whether only the arms repeat while the rest of the scene moves? Try an open-hand pass first. Compare Arms and Motion at the same moment, then look for any extra face, shirt or background trails.

[Studio guide and development](STUDIO.md) · [Experiment plan](EXPERIMENT.md) · [Gesture notebook](NOTEBOOK.md) · [Model and runtime credits](vendor/README.md)

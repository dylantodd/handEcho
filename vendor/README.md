# Offline arm mask

The included `bodypix.bundle.js` packages the pretrained [TensorFlow BodyPix 2 model](https://github.com/tensorflow/tfjs-models/tree/master/body-pix) and [TensorFlow.js](https://github.com/tensorflow/tfjs) 4.22.0 with the single-threaded WebAssembly backend. The dependency bundle keeps the upstream copyright headers and Apache 2.0 license. The [runtime](https://github.com/tensorflow/tfjs/blob/master/LICENSE) and [model project](https://github.com/tensorflow/tfjs-models/blob/master/LICENSE) publish those terms. The unmodified model graph and weights are embedded in memory. The runtime scripts use a local module wrapper with source-map links removed.

Load `vendor/bodypix.bundle.js` before `src/arms.js` in plain script tags. The adapter starts a local worker when supported, with main-thread fallback. No CDN, network access or model download is needed to use it.

```js
await ArmModel.load();
const alphaMask = await ArmModel.mask(frameCanvas);
```

Each returned canvas has the source dimensions, with white arms and transparent surroundings. Keep one request in flight for live use. The model uses MobileNet 0.75, stride 16, one-byte weights. Only the person and part outputs are evaluated. [Part IDs 2 through 11](https://github.com/tensorflow/tfjs-models/blob/master/body-pix/src/part_channels.ts) cover both arms and hands. The longest input dimension is 321 pixels on the WebAssembly path and 193 on the slower JavaScript fallback. The mask combines everyone in frame. It does not identify fingers, infer depth or separate individual performers. Motion blur, small hands, darkness and face crossings can all break the silhouette.

## Rebuild the dependency bundle

Run `python3 vendor/rebuild.py` from the project directory to download pinned artifacts and verify each digest before writing the bundle. To work offline, pass a local directory containing those files under their original names. Only rebuilding the vendor bundle requires these inputs. They are separate from the app's normal build.

- [TF.js runtime](https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.22.0/dist/tf.min.js)
- [WASM adapter](https://cdn.jsdelivr.net/npm/@tensorflow/tfjs-backend-wasm@4.22.0/dist/tf-backend-wasm.min.js), [base binary](https://cdn.jsdelivr.net/npm/@tensorflow/tfjs-backend-wasm@4.22.0/dist/tfjs-backend-wasm.wasm), [SIMD binary](https://cdn.jsdelivr.net/npm/@tensorflow/tfjs-backend-wasm@4.22.0/dist/tfjs-backend-wasm-simd.wasm)
- [BodyPix graph](https://storage.googleapis.com/tfjs-models/savedmodel/bodypix/mobilenet/quant1/075/model-stride16.json), [weights](https://storage.googleapis.com/tfjs-models/savedmodel/bodypix/mobilenet/quant1/075/group1-shard1of1.bin)

To check the mask independently, draw a well-lit frame into a canvas, call the adapter and inspect the mask against black. Verify connected upper and lower arm regions with no face or shirt. The TensorFlow project has a [test photo](https://github.com/tensorflow/tfjs-models/blob/master/pose-detection/test_data/pose.jpg) suitable for a smoke test. A static photo cannot verify performance during a live crossing.

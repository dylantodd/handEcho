// Offline BodyPix adapter. The preceding vendor script provides a lazy, in-memory runtime.
(function (createRuntime) {
  'use strict';
  const makeCanvas = () => document.createElement('canvas');
  const small = makeCanvas();
  const ctx = small.getContext('2d', { willReadFrequently: true });
  let ready;

  // This function is self-contained so the same inference path works in a worker
  // and in a browser without support for an inline worker.
  async function buildPredictor(createRuntime) {
    if (typeof createRuntime !== 'function') throw Error('Missing offline BodyPix bundle');
    const { tf, io } = createRuntime();
    let active = false;
    if (typeof WebAssembly !== 'undefined') {
      try {
        active = await tf.setBackend('wasm');
      } catch (_) {}
    }
    if (!active) await tf.setBackend('cpu');
    await tf.ready();
    const model = await tf.loadGraphModel(io);
    return { units: tf.getBackend() === 'wasm' ? 20 : 12, predict };

    // Model planes 0/1 are face. Planes 2..11 cover upper arm, lower arm and hands.
    // Use only the segmentation and part heads. No expensive keypoint decoding.
    async function predict(input) {
      const sw = input.width,
        sh = input.height;
      const [person, parts] = tf.tidy(() => {
        const rgb = tf.browser.fromPixels(input, 3).toFloat().div(127.5).sub(1).expandDims(0);
        return model.execute(rgb, ['float_segments', 'float_part_heatmaps']);
      });
      let people, scores;
      try {
        [people, scores] = await Promise.all([person.data(), parts.data()]);
      } finally {
        person.dispose();
        parts.dispose();
      }
      // Interpolate logits on the native stride-16 grid before selecting a part.
      // This avoids blocky outlines without allocating a full 24-plane upscaled tensor.
      const cols = (sw - 1) / 16 + 1;
      const rgba = input.data;
      rgba.fill(0);
      for (let y = 0; y < sh; y++) {
        const iy = Math.min(y >> 4, (sh - 1) / 16 - 1);
        const ry = (y - iy * 16) / 16;
        for (let x = 0; x < sw; x++) {
          const ix = Math.min(x >> 4, cols - 2);
          const rx = (x - ix * 16) / 16;
          const a = (1 - rx) * (1 - ry),
            b = rx * (1 - ry),
            c = (1 - rx) * ry,
            d = rx * ry;
          const i = iy * cols + ix;
          const logit =
            a * people[i] + b * people[i + 1] + c * people[i + cols] + d * people[i + cols + 1];
          if (logit < 0) continue;
          let winner = -1,
            max = -Infinity;
          for (let p = 0; p < 24; p++) {
            const n = 24 * i + p,
              lower = n + cols * 24;
            const score =
              a * scores[n] + b * scores[n + 24] + c * scores[lower] + d * scores[lower + 24];
            if (score > max) {
              winner = p;
              max = score;
            }
          }
          if (winner >= 2 && winner <= 11) {
            const k = (y * sw + x) * 4;
            rgba[k] = rgba[k + 1] = rgba[k + 2] = rgba[k + 3] = 255;
          }
        }
      }
      return input;
    }
  }

  async function workerMain(createRuntime, buildPredictor) {
    try {
      const { predict, units } = await buildPredictor(createRuntime);
      self.onmessage = async ({ data: { input, id } }) => {
        try {
          const image = await predict(input);
          self.postMessage({ id, image }, [image.data.buffer]);
        } catch (e) {
          self.postMessage({ id, error: String(e) });
        }
      };
      self.postMessage({ units });
    } catch (e) {
      self.postMessage({ error: String(e) });
    }
  }

  async function start() {
    if (typeof Worker === 'undefined') return buildPredictor(createRuntime);
    let worker, url;
    try {
      const code =
        '(' +
        workerMain.toString() +
        ')(' +
        createRuntime.toString() +
        ',' +
        buildPredictor.toString() +
        ');';
      url = URL.createObjectURL(new Blob([code], { type: 'text/javascript' }));
      worker = new Worker(url);
      return await new Promise((resolve, reject) => {
        let serial = 0;
        const jobs = new Map();
        let failed;
        const timer = setTimeout(() => reject(Error('Worker startup timeout')), 10000);
        function predict(input) {
          if (failed) return Promise.reject(failed);
          return new Promise((accept, fail) => {
            const id = ++serial;
            jobs.set(id, { accept, fail });
            try {
              worker.postMessage({ id, input }, [input.data.buffer]);
            } catch (error) {
              jobs.delete(id);
              fail(error);
            }
          });
        }
        worker.onerror = (evt) => {
          evt.preventDefault();
          clearTimeout(timer);
          const err = Error(evt.message || 'Worker failed');
          failed = err;
          reject(err);
          for (const j of jobs.values()) j.fail(err);
          jobs.clear();
        };
        worker.onmessage = ({ data }) => {
          clearTimeout(timer);
          if (data.units) return resolve({ units: data.units, predict });
          if (!data.id) return reject(Error(data.error));
          const job = jobs.get(data.id);
          jobs.delete(data.id);
          if (data.error) job.fail(Error(data.error));
          else job.accept(data.image);
        };
      });
    } catch (_) {
      if (worker) worker.terminate();
      return buildPredictor(createRuntime);
    } finally {
      if (url) URL.revokeObjectURL(url);
    }
  }

  function load() {
    if (!ready) ready = start();
    return ready;
  }
  async function mask(source) {
    const { units, predict } = await load();
    const w = source.width,
      h = source.height;
    if (w < 1 || h < 1) throw Error('Empty video frame');
    const dim = (d) => 1 + 16 * Math.max(3, Math.round((units * d) / Math.max(w, h)));
    const sw = dim(w),
      sh = dim(h);
    if (small.width !== sw || small.height !== sh) {
      small.width = sw;
      small.height = sh;
    }
    ctx.clearRect(0, 0, sw, sh);
    ctx.drawImage(source, 0, 0, sw, sh);
    const input = ctx.getImageData(0, 0, sw, sh);
    const image = await predict(input);
    if (small.width !== sw || small.height !== sh) {
      small.width = sw;
      small.height = sh;
    }
    // Return a new canvas because the caller can retain earlier masks as echoes.
    const output = makeCanvas();
    output.width = w;
    output.height = h;
    ctx.putImageData(image, 0, 0);
    output.getContext('2d').drawImage(small, 0, 0, w, h);
    return output;
  }
  window.ArmModel = { load, mask };
})(window.ArmModel);

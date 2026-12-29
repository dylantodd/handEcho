/* Hand Echo engine. No DOM controls or capture devices. Seconds on the source clock. */
(function (root) {
  'use strict';
  const palettes = {
    Aurora: ['#54f8dc', '#9e8bff', '#fc70d5', '#76bbff'],
    Solar: ['#ffe096', '#ffa039', '#f74859', '#ff75b7'],
    Glacier: ['#baf9ff', '#4ac6ff', '#5278ff', '#6964e2'],
    Orchid: ['#ff9bff', '#ee55a7', '#a041ff', '#eab0ff'],
    Pearl: ['#f0f1ff', '#d8dfeb', '#a5abba', '#8890ac'],
    Natural: [null, null, null, null],
  };
  const defaults = Object.freeze({
    mode: 'arms',
    depth: 'weave',
    spacing: 250,
    count: 3,
    strength: 72,
    palette: 'Aurora',
    motion: 28,
    led: 202,
  });
  function surface(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }
  function near(samples, time, slack = 0.125) {
    let best = null,
      delta = slack;
    for (let i = samples.length - 1; i >= 0; i--) {
      const d = Math.abs(time - samples[i].time);
      if (d <= delta) {
        best = samples[i];
        delta = d;
      } else if (samples[i].time < time) break;
    }
    return best;
  }
  function alpha(r, g, b, oldR, oldG, oldB, mode, level) {
    const d =
      mode === 'led'
        ? Math.max(r, g, b) * 0.75 + (r + g + b) / 12
        : Math.max(Math.abs(r - oldR), Math.abs(g - oldG), Math.abs(b - oldB));
    return Math.min(255, Math.max(0, (d - level) * 10));
  }
  class Engine {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d', { alpha: false });
      this.resize(canvas.width, canvas.height);
    }
    resize(w, h) {
      this.w = this.canvas.width = w;
      this.h = this.canvas.height = h;
      this.raw = surface(w, h);
      this.tmp = surface(w, h);
      this.clear();
    }
    clear() {
      this.history = [];
      this.time = null;
      this.sampleTimes = [];
      this.last = null;
    }
    // A mask source can come from a model, an exact vector path, or a hand-drawn matte.
    isolate(frame, settings, mask, previous) {
      const layer = surface(this.w, this.h);
      const ctx = layer.getContext('2d');
      if (settings.mode === 'arms') {
        ctx.drawImage(frame, 0, 0);
        if (!mask) throw new Error('Missing arm mask');
        ctx.globalCompositeOperation = 'destination-in';
        ctx.drawImage(mask, 0, 0, this.w, this.h);
      } else {
        if (!previous && settings.mode === 'motion') return layer;
        const im = frame.getContext('2d').getImageData(0, 0, this.w, this.h),
          p = im.data;
        const old = previous
          ? previous.getContext('2d').getImageData(0, 0, this.w, this.h).data
          : p;
        const mode = settings.mode,
          threshold = settings[mode];
        for (let j = 0; j < p.length; j += 4)
          p[j + 3] = alpha(
            p[j],
            p[j + 1],
            p[j + 2],
            old[j],
            old[j + 1],
            old[j + 2],
            mode,
            threshold,
          );
        ctx.putImageData(im, 0, 0);
      }
      return layer;
    }
    push(time, frame, layer) {
      if (this.time !== null && time < this.time) this.clear();
      this.time = time;
      this.raw.getContext('2d').drawImage(frame, 0, 0);
      if (this.last && time === this.last.time) this.history.pop();
      this.history.push((this.last = { time, layer }));
      while (this.history.length > 100 || this.history[0].time < time - 2.2) this.history.shift();
    }
    compose(settings, original = false) {
      if (!this.last) return;
      const ctx = this.ctx,
        temp = this.tmp.getContext('2d'),
        s = settings;
      ctx.drawImage(this.raw, 0, 0);
      this.sampleTimes = [];
      if (original) return;
      const layers = [];
      for (let i = 1; i <= s.count; i++) {
        const lag = (s.spacing * i) / 1000;
        let rec = near(this.history, this.time - lag, Math.min(0.14, lag * 0.65));
        if (rec === this.last || layers.some((x) => x.rec === rec)) rec = null;
        this.sampleTimes.push(rec ? +rec.time.toFixed(4) : null);
        if (rec)
          layers.push({ rec, i, front: s.depth === 'weave' && (s.count === 1 || i % 2 === 0) });
      }
      const paint = ({ rec, i }) => {
        const tint = palettes[s.palette][i - 1];
        let src = rec.layer;
        if (tint) {
          temp.clearRect(0, 0, this.w, this.h);
          temp.drawImage(src, 0, 0);
          temp.save();
          temp.globalCompositeOperation = 'source-atop';
          temp.fillStyle = tint;
          temp.globalAlpha = 0.62;
          temp.fillRect(0, 0, this.w, this.h);
          temp.restore();
          src = this.tmp;
        }
        ctx.globalAlpha = (s.strength / 100) * Math.pow(0.74, i - 1);
        ctx.drawImage(src, 0, 0);
        ctx.globalAlpha = 1;
      };
      layers.reverse();
      for (const item of layers) if (!item.front) paint(item);
      ctx.drawImage(this.last.layer, 0, 0);
      for (const item of layers) if (item.front) paint(item);
    }
  }
  root.HandEcho = { Engine, surface, palettes, defaults, near, alpha };
})(typeof window === 'undefined' ? globalThis : window);

/* Original eight-second glove étude. Coordinates are in a nominal 800 × 500 frame. */
(() => {
  'use strict';
  const PI = Math.PI,
    TAU = PI * 2,
    RAD = PI / 180;
  // Half-beat keyframes at 120 BPM. Each hand has its own wrist position, finger axis,
  // fan width, curl and forearm direction. Reflect the second at the camera.
  const poses = [
    [210, 333, -6, 0.92, 0.13, 22, 224, 310, 7, 0.94, 0.17, 22],
    [207, 298, 6, 0.96, 0.02, 17, 222, 353, -9, 0.79, 0.15, 22],
    [270, 293, 27, 0.83, 0.09, 16, 258, 325, 32, 0.66, 0.26, 28],
    [291, 270, 39, 0.45, 0.29, 5, 335, 357, 37, 0.62, 0.09, 29],
    [250, 244, 73, 0.08, 0.12, 4, 307, 357, 89, 0.03, 0.13, 22],
    [195, 224, 88, 0.09, 0.02, 8, 235, 356, 86, 0.06, 0.11, 8],
    [169, 252, 48, 0.45, 0.34, 14, 205, 321, 33, 0.38, 0.25, 4],
    [179, 315, 3, 0.78, 0.31, 29, 201, 268, -8, 0.93, 0.05, 10],
    [235, 344, -17, 0.92, 0.06, 33, 265, 240, 6, 0.85, 0.15, 30],
    [295, 352, 9, 0.97, 0.05, 33, 260, 275, 49, 0.85, 0.03, 25],
    [375, 343, 21, 0.52, 0.15, 40, 279, 342, 71, 0.23, 0.21, 33],
    [439, 320, 18, 0.26, 0.22, 42, 384, 385, 62, 0.32, 0.25, 43],
    [493, 286, 5, 0.54, 0.02, 50, 476, 359, 11, 0.88, 0.06, 48],
    [518, 315, 31, 0.91, 0.08, 53, 482, 309, 23, 0.97, 0.11, 52],
    [469, 345, 39, 0.71, 0.32, 46, 450, 284, 46, 0.49, 0.23, 54],
    [390, 336, 29, 0.52, 0.46, 40, 371, 312, 27, 0.35, 0.47, 42],
    [307, 330, 4, 0.67, 0.09, 34, 304, 320, 9, 0.74, 0.08, 33],
    [266, 278, -22, 0.43, 0.03, 22, 267, 276, -18, 0.39, 0.09, 21],
    [294, 239, -3, 0.1, 0.05, 10, 293, 245, -4, 0.09, 0.06, 15],
    [317, 225, 43, 0.09, 0.06, 6, 328, 283, 43, 0.09, 0.14, 12],
    [292, 245, 81, 0.04, 0.17, 2, 317, 353, 75, 0.05, 0.12, 7],
    [251, 287, 92, 0.1, 0.03, 8, 291, 342, 49, 0.49, 0.29, 12],
    [231, 348, 60, 0.36, 0.24, 22, 261, 298, 2, 0.94, 0.25, 28],
    [254, 364, 21, 0.95, 0.07, 24, 274, 253, -10, 0.87, 0.37, 29],
    [331, 338, -1, 0.82, 0.32, 26, 328, 216, -2, 0.45, 0.23, 21],
    [379, 347, -14, 0.72, 0.15, 23, 422, 216, 24, 0.24, 0.09, 33],
    [455, 375, 15, 0.66, 0.16, 35, 474, 258, 45, 0.31, 0.07, 51],
    [490, 312, 50, 0.21, 0.13, 46, 503, 351, 50, 0.28, 0.09, 48],
    [443, 267, 55, 0.21, 0.34, 51, 475, 339, 14, 0.73, 0.41, 45],
    [369, 286, 21, 0.59, 0.09, 37, 372, 322, -6, 0.85, 0.08, 37],
    [300, 344, -3, 0.88, 0.08, 32, 296, 338, 14, 0.89, 0.06, 28],
    [241, 371, 9, 0.97, 0.13, 26, 247, 297, 20, 0.96, 0.03, 23],
  ];
  const palettes = [
    ['#fff8ee', '#dddcfa', '#a49bcd', '#746c9e', '#48f7e6', '84,248,232'],
    ['#faf5ff', '#dacef7', '#b095cd', '#795b97', '#dd9cff', '218,136,255'],
  ];
  const graduate = (a, stops) => {
    for (const [n, c] of stops) a.addColorStop(n, c);
    return a;
  };
  const layers = () => document.createElement('canvas');
  const sprite = (color) => {
    const s = layers();
    s.width = s.height = 128;
    const c = s.getContext('2d');
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (const [u, a] of [
      [0, 1],
      [0.18, 0.89],
      [0.36, 0.4],
      [0.65, 0.12],
      [1, 0],
    ])
      g.addColorStop(u, 'rgba(' + color + ',' + a + ')');
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
    return s;
  };
  let backdrop, bulbs;
  function studio() {
    bulbs = palettes.map((p) => sprite(p[5]));
    const s = layers();
    s.width = 1200;
    s.height = 750;
    const c = s.getContext('2d');
    c.fillStyle = '#090812';
    c.fillRect(0, 0, 1200, 750);
    c.globalCompositeOperation = 'lighter';
    for (const [x, y, r, col, a] of [
      [550, 280, 650, '45,24,65', 0.51],
      [320, 560, 520, '21,61,78', 0.27],
      [920, 360, 430, '90,16,69', 0.23],
    ]) {
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, 'rgba(' + col + ',' + a + ')');
      g.addColorStop(1, 'rgba(' + col + ',0)');
      c.fillStyle = g;
      c.fillRect(0, 0, 1200, 750);
    }
    let seed = 109;
    const rand = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) | 0) >>> 0) / 4294967296;
    const d = c.getImageData(0, 0, 1200, 750);
    for (let i = 0; i < d.data.length; i += 4) {
      const gr = 4 * (rand() + rand() - 1);
      for (let k = 0; k < 3; k++) d.data[i + k] += gr;
    }
    c.putImageData(d, 0, 0);
    return s;
  }
  function pose(t) {
    const x = (((t % 8) + 8) % 8) * 4,
      n = Math.floor(x),
      u = x - n;
    const v = u + 0.43 * (u * u * (3 - 2 * u) - u);
    const a = poses[(n + 31) % 32],
      b = poses[n],
      c = poses[(n + 1) % 32],
      d = poses[(n + 2) % 32];
    return b.map(
      (p, i) =>
        p +
        0.5 *
          v *
          (c[i] -
            a[i] +
            v * (2 * a[i] - 5 * p + 4 * c[i] - d[i] + v * (3 * (p - c[i]) + d[i] - a[i]))),
    );
  }
  function disc(c, x, y, r, fill) {
    c.beginPath();
    c.arc(x, y, r, 0, TAU);
    c.fillStyle = fill;
    c.fill();
  }
  function ink(c, path, col, w) {
    c.strokeStyle = col;
    c.lineWidth = w;
    c.stroke(path);
  }
  const sleeve = new Path2D(
    'M -28 -10 C -32 36 -43 102 -45 142 C -49 210 -49 300 -58 660 L 58 660 C 54 300 51 210 46 142 C 43 102 32 37 28 -10 Z',
  );
  const palm = new Path2D(
    'M -25 3 C -27 -23 -49 -38 -48 -77 Q -47 -86 -35 -89 C -22 -94 5 -106 31 -99 Q 47 -98 47 -83 C 44 -65 43 -58 47 -55 C 67 -49 52 -24 32 -13 Q 23 -4 25 3 Q 0 18 -25 3 Z',
  );
  const seams = [
    new Path2D('M -44 -65 C -24 -61 6 -77 28 -78 Q 36 -79 42 -74'),
    new Path2D('M -20 -8 Q -22 -35 -39 -57'),
    new Path2D('M 20 -11 C 2 -24 5 -52 41 -63'),
  ];
  const band = new Path2D('M -29 7 Q 0 14 29 7 L 32 29 Q 0 36 -32 29 Z');
  function forearm(c, mask, p, tilt) {
    c.save();
    c.rotate(tilt);
    c.fillStyle = mask
      ? 'white'
      : graduate(c.createLinearGradient(-44, 0, 44, 0), [
          [0, p[4]],
          [0.055, p[3]],
          [0.18, '#3c364d'],
          [0.4, '#2c273e'],
          [0.76, '#161829'],
          [0.92, '#252039'],
          [1, p[3]],
        ]);
    c.fill(sleeve);
    if (!mask) {
      ink(
        c,
        new Path2D('M -21 28 C -33 92 -40 169 -38 248 M 21 26 Q 34 105 39 240'),
        '#9996be42',
        1.15,
      );
      ink(c, new Path2D('M -16 31 Q -24 101 -27 167'), '#d8d3f520', 0.7);
      c.fillStyle = graduate(c.createLinearGradient(-32, 0, 32, 0), [
        [0, p[3]],
        [0.28, '#5b556e'],
        [0.55, '#242331'],
        [0.84, '#171824'],
        [1, p[3]],
      ]);
      c.fill(band);
      ink(c, new Path2D('M -31 24 Q 0 31 31 24'), p[4], 2.5);
      ink(c, new Path2D('M -29 13 Q 0 20 29 13'), '#ffffff67', 0.8);
      ink(c, cuffBand, '#474057', 2.4);
      disc(c, 0, 22, 7.2, '#151322');
      disc(c, 0, 22, 5.4, p[3]);
      disc(c, 0, 22, 4.8, '#211c31');
      disc(c, 0, 22, 2.9, p[4]);
      disc(c, 0, 22, 1.5, 'white');
      for (const x of [-15, -11, 11, 15]) disc(c, x, 19.6, 1, p[4]);
    } else c.fill(band);
    c.restore();
  }
  // Knuckle, axis, length and half width for each digit.
  const fingers = [
    [-37, -75, -25, 66, 9.9],
    [-14, -88, -10, 84, 11.4],
    [11, -92, 7, 93, 11.7],
    [35, -87, 22, 84, 11.6],
    [35, -34, 66, 66, 13.1],
  ];
  const finger = new Path2D(
    'M -11 9 Q -12 5 -11 -7 L -10 -31 Q -11 -36 -9.5 -41 L -8.7 -57 Q -9 -62 -8.4 -64 L -8 -75 C -7 -87 7 -87 8 -75 L 8.5 -63 Q 9 -61 8.8 -56 L 9.7 -40 Q 10.8 -35 10 -30 L 11 -7 Q 12 5 11 9 Z',
  );
  const stitch = new Path2D('M -9.7 -36 Q 0 -32 9.7 -36 M -8.7 -60 Q 0 -57 8.7 -60');
  const tendon = new Path2D('M -8 -34 Q -4 -36 4 -35 M -6 -59 Q -2 -61 6 -59');
  const tip = new Path2D('M -8.7 -65 Q 0 -61 8.7 -65 L 8 -75 C 7 -87 -7 -87 -8 -75 Z');
  const seam = new Path2D('M -6.6 -9 Q -4 -31 -6.5 -55 M 6.4 -9 Q 7 -31 5.4 -56');
  const lighting = new Path2D('M -5.8 -68 Q -6 -78 -2 -79');
  const thumbPad = new Path2D(
    'M 13 -21 C 9 -40 28 -58 47 -56 Q 56 -52 57 -40 C 55 -27 38 -14 28 -13 Q 17 -11 13 -21',
  );
  const wristCurve = new Path2D('M -22 -3 Q 0 6 22 -5');
  const wristLine = new Path2D('M -15 -9 Q 0 -5 15 -10');
  const cuffBand = new Path2D('M -29 17 Q 0 24 29 17');
  function drawHand(c, t, s, pair, mask) {
    const i = s * 6,
      dir = s ? -1 : 1,
      p = palettes[s];
    c.save();
    c.translate(s ? 800 - pair[i] : pair[i], pair[i + 1]);
    c.scale(dir, 1);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    const rotation = pair[i + 2] * RAD,
      spread = pair[i + 3],
      curl = pair[i + 4];
    disc(c, 0, 0, 27, mask ? 'white' : '#393248');
    forearm(c, mask, p, pair[i + 5] * RAD);
    c.rotate(rotation);
    c.fillStyle = mask
      ? 'white'
      : graduate(c.createLinearGradient(-50, -55, 51, -28), [
          [0, p[4]],
          [0.07, p[2]],
          [0.26, p[1]],
          [0.56, p[0]],
          [0.83, p[1]],
          [1, p[3]],
        ]);
    c.fill(palm);
    if (!mask) {
      for (const path of seams) ink(c, path, '#51456144', 1.1);
      ink(c, wristCurve, '#433d6248', 1.25);
      ink(c, wristLine, '#ffffffcc', 1.1);
    }
    const lights = [];
    for (let j = 0; j < 5; j++) {
      const [x, y, angle, len, r] = fingers[j];
      const wave = Math.sin(t * PI * 2.5 - j * 1.11 + s * 2.1);
      const fling = (wave + 1) * 0.5,
        tuck = curl * (0.35 + 0.95 * fling);
      const a =
        (angle * (j === 4 ? 0.6 + 0.4 * spread : spread) + wave * spread * 3.9 + (j - 1.5) * 0.48) *
        RAD;
      const stretch = (len / 84) * (1 - tuck * tuck * 1.7);
      c.save();
      c.translate(x, y);
      c.rotate(a);
      c.scale(r / 11, stretch);
      c.transform(1, 0, -0.03 * wave * spread, 1, 0, 0);
      c.fillStyle = mask
        ? 'white'
        : graduate(c.createLinearGradient(-11, 0, 11, 0), [
            [0, p[2]],
            [0.16, p[1]],
            [0.39, p[0]],
            [0.65, p[1]],
            [0.9, p[2]],
            [1, p[3]],
          ]);
      c.fill(finger);
      if (!mask) {
        ink(c, seam, '#ffffff84', 0.85);
        ink(c, tendon, '#73568f3c', 0.82);
        c.fillStyle = 'rgba(64,38,95,' + Math.max(0, tuck * 0.42) + ')';
        c.fill(finger);
        if (j !== 4) {
          c.fillStyle = 'rgba(242,235,255,.8)';
          c.beginPath();
          c.roundRect(-3.2, -29, 6.4, 12, 3.2);
          c.fill();
          disc(c, 0, -25, 1.9, p[4]);
        }
        ink(c, stitch, '#50355750', 1.5);
        c.translate(0, 2);
        ink(c, stitch, '#ffffff70', 1.1);
        c.translate(0, -2);
        c.fillStyle = p[4];
        c.fill(tip);
        ink(c, lighting, 'white', 2.05);
        lights.push([
          x + Math.sin(a) * stretch * 73 + (Math.cos(a) * 0.03 * wave * spread * 73 * r) / 11,
          y - Math.cos(a) * stretch * 73 + (Math.sin(a) * 0.03 * wave * spread * 73 * r) / 11,
          fling,
        ]);
      }
      c.restore();
    }
    if (mask) c.fill(thumbPad);
    if (!mask) {
      c.fillStyle = graduate(c.createLinearGradient(13, -40, 54, -27), [
        [0, p[1]],
        [0.43, p[0]],
        [0.72, p[1]],
        [1, p[2]],
      ]);
      c.fill(thumbPad);
      c.globalCompositeOperation = 'lighter';
      for (const [x, y, u] of lights) {
        const r = 31 + u * 9;
        c.globalAlpha = 0.49;
        c.drawImage(bulbs[s], x - r, y - r, 2 * r, 2 * r);
        c.globalAlpha = 0.27;
        c.drawImage(bulbs[s], x - r * 2, y - r * 2, 4 * r, 4 * r);
      }
      c.globalAlpha = 0.26;
      c.rotate(pair[i + 5] * RAD - rotation);
      c.drawImage(bulbs[s], -20, 2, 40, 40);
    }
    c.restore();
  }
  window.paintDemo = function (ctx, timeInSeconds, maskCtx) {
    if (!backdrop) backdrop = studio();
    const now = pose(timeInSeconds);
    const first = Math.cos(((timeInSeconds + 0.28) * PI) / 4) < 0 ? 1 : 0;
    for (const c of [ctx, maskCtx]) {
      if (!c) continue;
      c.save();
      const w = c.canvas.width,
        h = c.canvas.height;
      c.setTransform(w / 800, 0, 0, h / 500, 0, 0);
      c.globalAlpha = 1;
      c.globalCompositeOperation = 'source-over';
      if (c === maskCtx) c.clearRect(0, 0, 800, 500);
      else c.drawImage(backdrop, 0, 0, 800, 500);
      drawHand(c, timeInSeconds, first, now, c === maskCtx);
      drawHand(c, timeInSeconds, 1 - first, now, c === maskCtx);
      c.restore();
    }
  };
})();

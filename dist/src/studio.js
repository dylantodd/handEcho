(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const ico = {
    upload: 'M12 16V3m-5 5 5-5 5 5M4 14v5q0 2 2 2h12q2 0 2-2v-5',
    cam: 'M5 5h9q2 0 2 2v10q0 2-2 2H5q-2 0-2-2V7q0-2 2-2ZM16 10l5-3v10l-5-3',
    help: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M9 9a3 3 0 1 1 5 2c-1 .8-2 1-2 3m0 3v.1',
    close: 'M6 6l12 12M6 18 18 6',
    compare: 'M12 2v20M9 5H5Q3 5 3 7v10q0 2 2 2h4m6 0h4q2 0 2-2V7q0-2-2-2h-4M6 9v6',
    play: 'M6 4L20 12 6 20Z',
    pause: 'M6 4h4v16H6zM14 4h4v16h-4Z',
    prev: 'M5 5v14M19 5 9 12l10 7Z',
    next: 'M19 5v14M5 5l10 7-10 7Z',
    full: 'M4 10V4h6M14 4h6v6M20 14v6h-6M4 14v6h6',
    bookmark: 'M6 4q0-1 1-1h10q1 0 1 1v17l-6-4-6 4Z',
    rec: 'M20 12A8 8 0 1 0 4 12a8 8 0 1 0 16 0',
    stop: 'M5 5h14v14H5Z',
    reset: 'M3 5v6h6M4 10a8.5 8.5 0 1 1 2 8',
    hand: 'M6 13V6a1.6 1.6 0 1 1 3.2 0v5-7a1.6 1.6 0 1 1 3.2 0v7-6a1.6 1.6 0 1 1 3.2 0v7-4a1.6 1.6 0 1 1 3.2 0v7q0 7-6.8 7-4 0-6-3l-4-6q0-2 2-1l2 2',
    move: 'M3 7h6M1 12h6M3 17h5M22 12a6.5 6.5 0 1 1-13 0 6.5 6.5 0 0 1 13 0',
    led: 'M10 4Q9 12 2 13q7 1 8 9 1-8 8-9-7-1-8-9ZM19 1v7m-3.5-3.5h7',
    weave: 'M2 6h3c6 0 8 12 14 12h3M2 18h3q3 0 5-3m4-6q2-3 5-3h3',
    front: 'M3 3H15V15H3ZM19 9h2v12H9v-2',
    plus: 'M5 12h14m-7-7v14',
    minus: 'M5 12h14',
    download: 'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
  };
  function icon(id) {
    return (
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' +
      ico[id] +
      '" ' +
      (['rec', 'play', 'pause', 'stop'].includes(id)
        ? 'style="fill:currentColor;stroke-width:0"'
        : '') +
      '/></svg>'
    );
  }
  document.querySelectorAll('[data-icon]').forEach((n) => (n.innerHTML = icon(n.dataset.icon)));
  const { Engine, defaults, surface, palettes } = HandEcho;
  const screen = $('screen'),
    media = $('media'),
    eng = new Engine(screen);
  let settings = { ...defaults },
    kind = 'demo',
    sourceName = 'Demo loop',
    url = '',
    stream = null;
  let clock = 2.25,
    playing = true,
    original = false,
    version = 0,
    busy = false,
    dirty = true,
    lastTick = 0,
    preparing = false,
    rec = null;
  let cameraStart = 0,
    recent = [],
    seekJob = null,
    notice,
    forceStill = false;
  const fmt = (t) =>
    String(Math.floor(t / 60)).padStart(2, '0') +
    ':' +
    ((Math.floor(t * 100) % 6000) / 100).toFixed(2).padStart(5, '0');
  const round = (t) => +t.toFixed(4);
  const length = () => (kind === 'demo' ? 8 : kind === 'camera' ? 0 : media.duration);
  const localTime = (t) => (kind === 'demo' ? ((t % 8) + 8) % 8 : t);
  function toast(s, ms = 3500) {
    $('toast').textContent = s;
    $('toast').hidden = false;
    clearTimeout(notice);
    notice = setTimeout(() => ($('toast').hidden = true), ms);
  }
  function progress(s) {
    $('progress').hidden = !s;
    $('progress').textContent = s;
  }
  function fill(el) {
    el.style.setProperty('--pct', (100 * (+el.value - +el.min)) / (+el.max - +el.min || 1) + '%');
  }
  function updateClock() {
    const t = localTime(clock);
    $('now').textContent = fmt(t);
    $('seek').value = kind === 'camera' ? 0 : t;
    fill($('seek'));
    if (rec) {
      const age = (performance.now() - rec.start) / 1000;
      $('recordBadge').lastElementChild.textContent = fmt(age);
      if (age >= 60) stopRecording();
    }
  }
  function status() {
    $('engineState').textContent =
      settings.mode === 'arms'
        ? kind === 'demo'
          ? 'Demo · Drawn arm masks'
          : 'Local · Arm estimation'
        : settings.mode === 'led'
          ? 'Local · Bright pixels'
          : 'Local · Frame difference';
  }
  function state() {
    $('sourceName').textContent = sourceName;
    $('detach').hidden = kind === 'demo';
    $('play').innerHTML = '<i>' + icon(playing ? 'pause' : 'play') + '</i>';
    $('play').setAttribute('aria-label', playing ? 'Pause' : 'Play');
    $('camera').lastElementChild.textContent = kind === 'camera' ? 'Stop camera' : 'Use camera';
    $('duration').textContent = kind === 'camera' ? 'LIVE' : fmt(length());
    $('seek').max = length() || 1;
    for (const n of ['seek', 'prev', 'next', 'speed'])
      $(n).disabled = kind === 'camera' || !!rec || preparing;
    for (const n of ['camera', 'import', 'detach', 'takesTab']) $(n).disabled = !!rec || preparing;
    $('play').disabled = !!rec || preparing;
    $('mark').disabled = preparing;
    $('record').disabled = preparing;
    status();
    updateClock();
  }
  function settingsUI() {
    for (const k of ['depth', 'mode'])
      for (const b of $(k).children)
        b.setAttribute('aria-pressed', String(b.dataset.value === settings[k]));
    for (const k of ['spacing', 'strength']) {
      $(k).value = settings[k];
      $(k + 'Val').textContent = settings[k] + (k === 'spacing' ? ' ms' : '%');
      fill($(k));
    }
    $('count').textContent = settings.count;
    $('minus').disabled = settings.count === 1;
    $('plus').disabled = settings.count === 4;
    $('thresholdWrap').hidden = settings.mode === 'arms';
    if (!$('thresholdWrap').hidden) {
      $('threshold').value = settings[settings.mode];
      $('thresholdVal').textContent = $('threshold').value;
      fill($('threshold'));
    }
    for (const n of $('swatches').children)
      n.setAttribute('aria-pressed', String(n.title === settings.palette));
    $('colorName').textContent = settings.palette;
    $('timings').innerHTML = palettes[settings.palette]
      .slice(0, settings.count)
      .map(
        (color, i) =>
          '<span><b style="background:' +
          (color || '#fff') +
          '"></b>' +
          settings.spacing * (i + 1) +
          ' ms</span>',
      )
      .join('');
    status();
  }
  function changes(patch) {
    const prev = settings;
    settings = { ...settings, ...patch };
    settingsUI();
    if (rec)
      rec.events.push({
        at: round((performance.now() - rec.start) / 1000),
        source: round(localTime(clock)),
        ...settings,
      });
    const maskChanged =
      prev.mode !== settings.mode || prev[settings.mode] !== settings[settings.mode];
    if (
      maskChanged ||
      (kind !== 'camera' &&
        !playing &&
        (prev.spacing !== settings.spacing || prev.count !== settings.count))
    ) {
      if (kind === 'camera' && !playing) {
        startPlaying();
        toast('Camera resumed to sample the new mask.');
      }
      invalidate();
    } else eng.compose(settings, original);
  }
  for (const k of ['depth', 'mode'])
    for (const b of $(k).children) b.onclick = () => changes({ [k]: b.dataset.value });
  for (const k of ['spacing', 'strength']) $(k).oninput = () => changes({ [k]: +$(k).value });
  $('threshold').oninput = () => changes({ [settings.mode]: +$('threshold').value });
  $('minus').onclick = () => changes({ count: Math.max(1, settings.count - 1) });
  $('plus').onclick = () => changes({ count: Math.min(4, settings.count + 1) });
  $('reset').onclick = () => {
    showOriginal(false);
    changes({ ...defaults });
  };
  for (const [name, styles] of Object.entries(palettes)) {
    const b = document.createElement('button');
    b.title = name;
    b.setAttribute('aria-label', name);
    b.style.background = styles[0]
      ? 'linear-gradient(135deg,' + styles.slice(0, 3).join(',') + ')'
      : 'linear-gradient(135deg,#42414d 47%,#d6d6e1 48%,#d6d6e1 53%,#24242b 54%)';
    b.onclick = () => changes({ palette: name });
    $('swatches').append(b);
  }
  function showOriginal(v) {
    original = v;
    $('original').setAttribute('aria-pressed', v);
    $('original').lastElementChild.textContent = v ? 'Show echoes' : 'Original';
    eng.compose(settings, original);
    if (rec) rec.events.push({ at: round((performance.now() - rec.start) / 1000), original: v });
  }
  $('original').onclick = () => showOriginal(!original);
  function invalidate() {
    version++;
    if (seekJob) seekJob();
    eng.clear();
    recent = [];
    dirty = true;
    lastTick = 0;
  }
  function waitFor(node, type, timeout = 6500) {
    return new Promise((resolve, reject) => {
      let tm;
      function done() {
        clearTimeout(tm);
        node.removeEventListener(type, ok);
        node.removeEventListener('error', err);
        if (seekJob === cancel) seekJob = null;
      }
      function ok() {
        done();
        resolve();
      }
      function err() {
        done();
        reject(Error('Could not read this video. Try an MP4 with H.264.'));
      }
      function cancel() {
        done();
        resolve();
      }
      node.addEventListener(type, ok);
      node.addEventListener('error', err);
      tm = setTimeout(err, timeout);
      if (type === 'seeked') seekJob = cancel;
    });
  }
  async function seekTo(t) {
    if (!media.seeking && Math.abs(media.currentTime - t) < 0.001 && media.readyState >= 2) return;
    const done = waitFor(media, 'seeked');
    media.currentTime = t;
    await done;
  }
  function grab() {
    const c = surface(eng.w, eng.h),
      ctx = c.getContext('2d', { willReadFrequently: settings.mode !== 'arms' });
    if (kind === 'camera') {
      ctx.translate(eng.w, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(media, 0, 0, eng.w, eng.h);
    return c;
  }
  function demoFrame(t, mask) {
    const img = surface(eng.w, eng.h);
    paintDemo(
      img.getContext('2d', { willReadFrequently: settings.mode !== 'arms' }),
      localTime(t),
      mask?.getContext('2d'),
    );
    return img;
  }
  async function sample(t, v, still = false) {
    const s = settings;
    let source, matte, ref;
    if (kind === 'demo') {
      if (s.mode === 'arms') matte = surface(eng.w, eng.h);
      source = demoFrame(t, matte);
      if (s.mode === 'motion') ref = demoFrame(t - 1 / 15);
    } else {
      if (still && kind === 'file') {
        if (s.mode === 'motion') {
          await seekTo(Math.max(0, t - 1 / 15));
          if (v !== version) return;
          ref = grab();
        }
        await seekTo(t);
        if (v !== version) return;
      }
      source = grab();
      if (s.mode === 'arms') {
        try {
          matte = await ArmModel.mask(source);
        } catch (err) {
          if (v !== version) return;
          console.warn(err);
          changes({ mode: 'motion' });
          toast('Arm estimation unavailable here. Switched to Motion.');
          return;
        }
      } else if (s.mode === 'motion' && !still) {
        ref = HandEcho.near(recent, t - 1 / 15, 0.14)?.source;
        recent.push({ time: t, source });
        recent = recent.filter((f) => t - f.time < 0.18);
      }
    }
    if (v === version) eng.push(t, source, eng.isolate(source, s, matte, ref));
  }
  async function refill(v) {
    if (kind === 'demo') {
      const n = playing
        ? Math.max(12, Math.ceil(((settings.spacing * settings.count) / 1000) * 14))
        : settings.count;
      for (let i = n; i > 0; i--) {
        if (v !== version) return;
        const step = playing ? 1 / 14 : settings.spacing / 1000;
        await sample(clock - i * step, v, true);
      }
    } else if (kind === 'file' && (!playing || forceStill)) {
      progress('Sampling the clip…');
      media.pause();
      for (let i = settings.count; i > 0; i--) {
        const t = clock - (i * settings.spacing) / 1000;
        if (t >= 0) await sample(t, v, true);
        if (v !== version) return;
      }
    }
    if (v !== version) return;
    await sample(clock, v, kind === 'file' && (!playing || forceStill));
    if (v !== version) return;
    forceStill = false;
    if (kind === 'file' && playing && media.paused) await media.play();
    progress('');
  }
  async function tick(now) {
    requestAnimationFrame(tick);
    if (busy || preparing || (!playing && !dirty)) return;
    if (!dirty && now - lastTick < 1000 / 32) return;
    const v = version;
    busy = true;
    try {
      if (dirty) {
        dirty = false;
        await refill(v);
        lastTick = performance.now();
      } else {
        if (kind === 'demo')
          clock += Math.max(0, Math.min((now - lastTick) / 1000, 0.15)) * Number($('speed').value);
        else {
          if (media.readyState < 2) return;
          const t =
            kind === 'camera' ? (performance.now() - cameraStart) / 1000 : media.currentTime;
          if (t < clock - 0.03) {
            eng.clear();
            recent = [];
            if (rec && kind === 'file') stopRecording();
          }
          if (t === clock && eng.last) return;
          clock = t;
        }
        lastTick = now;
        await sample(clock, v);
      }
      if (v === version) {
        eng.compose(settings, original);
        updateClock();
        if (rec)
          rec.observations.push({
            at: round((performance.now() - rec.start) / 1000),
            source: round(localTime(eng.time)),
            samples: eng.sampleTimes.map((t) => (t === null ? null : round(localTime(t)))),
          });
      }
    } catch (e) {
      if (v === version) {
        progress('');
        pause();
        toast(e.message);
        console.error(e);
      }
    } finally {
      busy = false;
    }
  }
  function pause() {
    playing = false;
    if (kind === 'file') media.pause();
    state();
  }
  function startPlaying() {
    if (kind === 'file' && !dirty && !forceStill)
      media.play().catch(() => toast('Press Play to resume playback.'));
    if (kind === 'camera' && !playing) invalidate();
    playing = true;
    lastTick = performance.now();
    state();
  }
  $('play').onclick = () => (playing ? pause() : startPlaying());
  function go(t) {
    if (kind === 'camera' || rec) return;
    pause();
    clock = Math.max(0, Math.min(t, length() - 0.001));
    forceStill = kind === 'file';
    invalidate();
    updateClock();
  }
  $('prev').onclick = () => go(localTime(clock) - 1 / 30);
  $('next').onclick = () => go(localTime(clock) + 1 / 30);
  $('seek').oninput = () => go(+$('seek').value);
  $('speed').onchange = () => {
    if (kind === 'file') media.playbackRate = Number($('speed').value);
  };
  $('full').onclick = async () => {
    if (document.fullscreenElement) {
      document.exitFullscreen();
      return;
    }
    if ($('viewer').classList.contains('expanded')) {
      $('viewer').classList.remove('expanded');
      return;
    }
    try {
      await $('viewer').requestFullscreen();
    } catch {
      $('viewer').classList.add('expanded');
    }
  };
  function closeMedia() {
    if (stream) {
      stream.getTracks().forEach((t) => t.stop());
      stream = null;
    }
    media.pause();
    media.srcObject = null;
    media.removeAttribute('src');
    media.load();
    if (url) {
      URL.revokeObjectURL(url);
      url = '';
    }
  }
  function useDemo() {
    invalidate();
    closeMedia();
    forceStill = false;
    kind = 'demo';
    sourceName = 'Demo loop';
    clock = 2.25;
    $('stage').classList.remove('portrait');
    eng.resize(864, 540);
    playing = true;
    preparing = false;
    progress('');
    state();
  }
  // Chromium writes a streaming WebM without Duration. Only adapt its recognized,
  // unindexed millisecond header. Preserve all encoded media and other containers.
  async function timedWebM(file, ms) {
    if (!file.type.includes('webm') || file.size < 80 || !(ms > 0)) return file;
    const header = new Uint8Array(await file.slice(0, 80).arrayBuffer());
    const expected =
      '1853806701ffffffffffffff1549a966992ad7b1830f42404d80864368726f6d655741864368726f6d65';
    const found = Array.from(header.slice(36, 78), (n) => n.toString(16).padStart(2, '0')).join('');
    if (expected !== found) return file;
    const duration = new Uint8Array(11);
    duration.set([0x44, 0x89, 0x88]);
    new DataView(duration.buffer).setFloat64(3, ms);
    header[52] += duration.length;
    return new Blob([header.slice(0, 78), duration, file.slice(78)], { type: file.type });
  }
  // On mobile, waiting for a decoded frame before requesting playback can stall.
  // Keep the source muted and inline. Only the processed canvas is displayed.
  async function startSource() {
    media.muted = true;
    media.playsInline = true;
    const ready = waitFor(media, 'playing', 15000);
    await Promise.all([ready, media.play()]);
  }
  async function openSource(file) {
    if (preparing || rec) return;
    showTab(false);
    invalidate();
    preparing = true;
    playing = false;
    forceStill = false;
    state();
    closeMedia();
    showOriginal(false);
    try {
      if (file) {
        progress('Opening video…');
        kind = 'file';
        sourceName = file.name;
        url = URL.createObjectURL(file);
        media.loop = true;
        media.src = url;
        await startSource();
        media.pause();
        if (!Number.isFinite(media.duration)) {
          // Some local MediaRecorder files have no duration until the decoder seeks to the end.
          media.loop = false;
          await seekTo(1e8);
          const normalized = await timedWebM(file, media.duration * 1000);
          if (normalized !== file) {
            URL.revokeObjectURL(url);
            url = URL.createObjectURL(normalized);
            media.src = url;
            await startSource();
            media.pause();
          } else await seekTo(0);
          media.loop = true;
        }
        if (!Number.isFinite(media.duration) || !media.duration)
          throw Error('Try a video file with a fixed duration, such as an MP4.');
        await seekTo(0);
        media.playbackRate = Number($('speed').value);
      } else {
        kind = 'camera';
        sourceName = 'Camera · Mirrored';
        progress('Waiting for camera…');
        if (!navigator.mediaDevices?.getUserMedia)
          throw Error('Open Hand Echo over HTTPS in Safari or import a video.');
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'user', width: { ideal: 960 } },
          audio: false,
        });
        media.srcObject = stream;
        await startSource();
        if (!stream.active || !stream.getVideoTracks().length || media.videoWidth <= 2)
          throw Error('No active camera feed.');
        const opened = stream;
        opened.getVideoTracks()[0].onended = () => {
          if (kind === 'camera' && opened === stream) {
            stopRecording();
            useDemo();
            toast('Camera disconnected.');
          }
        };
      }
      $('stage').classList.toggle('portrait', media.videoHeight > media.videoWidth);
      const scale = Math.min(
        1,
        960 / Math.max(media.videoWidth, media.videoHeight),
        Math.sqrt(500000 / (media.videoWidth * media.videoHeight)),
      );
      eng.resize(
        2 * Math.max(1, Math.round((media.videoWidth * scale) / 2)),
        2 * Math.max(1, Math.round((media.videoHeight * scale) / 2)),
      );
      if (settings.mode === 'arms') {
        progress('Loading local arm model…');
        try {
          await ArmModel.load();
        } catch {
          settings.mode = 'motion';
          settingsUI();
          toast('Arm model unavailable. Using Motion.');
        }
      }
      await media.play();
      cameraStart = performance.now();
      clock = kind === 'camera' ? 0 : media.currentTime;
      playing = true;
      preparing = false;
      invalidate();
      state();
    } catch (e) {
      useDemo();
      const hint = navigator.mediaDevices?.getUserMedia
        ? 'Camera unavailable. Allow camera access or import a clip.'
        : 'Open Hand Echo over HTTPS in Safari or import a video.';
      toast(file ? e.message : hint, 5500);
    }
  }
  $('import').onclick = () => $('pick').click();
  $('pick').onchange = () => {
    const file = $('pick').files[0];
    $('pick').value = '';
    if (file) openSource(file);
  };
  $('detach').onclick = useDemo;
  $('camera').onclick = () => (kind === 'camera' ? useDemo() : openSource(null));
  document.ondragover = (e) => {
    e.preventDefault();
    $('studio').classList.add('dragging');
  };
  document.ondragleave = () => $('studio').classList.remove('dragging');
  document.ondrop = (e) => {
    e.preventDefault();
    $('studio').classList.remove('dragging');
    const f = e.dataTransfer.files[0];
    if (f) openSource(f);
  };
  // Captures persist locally where IndexedDB is available. No server or telemetry.
  let db = null,
    takes = [],
    videoURL = null,
    thumbs = [];
  function openStore() {
    try {
      const req = indexedDB.open('HandEchoStudio', 1);
      req.onupgradeneeded = () => req.result.createObjectStore('takes', { keyPath: 'id' });
      req.onerror = memoryOnly;
      req.onsuccess = () => {
        db = req.result;
        const q = db.transaction('takes').objectStore('takes').getAll();
        q.onsuccess = () => {
          for (const t of q.result) if (!takes.find((a) => a.id === t.id)) takes.push(t);
          takes.sort((a, b) => b.id - a.id);
          refresh();
        };
      };
    } catch {
      memoryOnly();
    }
  }
  function memoryOnly() {
    $('saveState').textContent =
      'Storage is unavailable or full. Download new takes before closing this tab.';
    toast('Download your new takes before closing this tab. Browser storage is unavailable.', 5000);
  }
  function store(t, remove = false) {
    if (db)
      try {
        const tx = db.transaction('takes', 'readwrite');
        tx.onabort = memoryOnly;
        const st = tx.objectStore('takes');
        if (remove) st.delete(t.id);
        else st.put(t);
      } catch {
        memoryOnly();
      }
  }
  function add(t) {
    takes.unshift(t);
    store(t);
    refresh();
    toast((t.type === 'frame' ? 'Moment' : 'Recording') + ' saved in Takes.');
  }
  function blob(canvas, type = 'image/png') {
    return new Promise((resolve) => canvas.toBlob(resolve, type, 0.88));
  }
  function thumb() {
    const c = surface(360, Math.round((360 * eng.h) / eng.w));
    c.getContext('2d').drawImage(screen, 0, 0, c.width, c.height);
    return blob(c, 'image/jpeg');
  }
  function metadata(type) {
    return {
      id: Date.now(),
      type,
      created: new Date().toISOString(),
      sourceName,
      kind,
      sourceTime: round(localTime(eng.time ?? clock)),
      output: [eng.w, eng.h],
      speed: kind === 'camera' ? 1 : Number($('speed').value),
      settings: { ...settings },
      original,
      delaysMs: Array.from({ length: settings.count }, (_, i) => settings.spacing * (i + 1)),
      sampledSourceTimes: eng.sampleTimes.map((t) => (t === null ? null : round(localTime(t)))),
      note: '',
    };
  }
  $('mark').onclick = async () => {
    if (!eng.last || dirty || forceStill || !$('progress').hidden) {
      toast('Wait for the preview to update.');
      return;
    }
    const t = metadata('frame');
    [t.file, t.thumb, t.raw] = await Promise.all([
      blob(screen),
      thumb(),
      original ? null : blob(eng.raw),
    ]);
    if (t.file) add(t);
    else toast('Could not save this frame.');
  };
  function stopRecording() {
    if (rec && rec.recorder.state !== 'inactive') rec.recorder.stop();
  }
  $('record').onclick = () => {
    if (rec) {
      stopRecording();
      return;
    }
    if (!eng.last || dirty || forceStill || !$('progress').hidden) {
      toast('Wait for the preview to update.');
      return;
    }
    if (!window.MediaRecorder || !screen.captureStream) {
      toast('This browser can save stills only. Try desktop Chrome or Edge.');
      return;
    }
    let output;
    try {
      const formats = ['video/webm;codecs=vp8', 'video/mp4', 'video/webm'];
      // Prefer a Photos-friendly container on touch devices when supported.
      if (navigator.maxTouchPoints > 0) formats.unshift('video/mp4;codecs=avc1.42E01E', 'video/mp4');
      const type = formats.find((s) =>
        MediaRecorder.isTypeSupported(s),
      );
      output = screen.captureStream(30);
      const recorder = new MediaRecorder(output, {
        ...(type ? { mimeType: type } : {}),
        videoBitsPerSecond: 5000000,
      });
      const t = metadata('clip'),
        chunks = [],
        events = [],
        observations = [],
        poster = thumb();
      const start = performance.now();
      recorder.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data);
      };
      recorder.onerror = () => {
        toast('Recording error. Try a shorter take.');
        stopRecording();
      };
      recorder.onstop = async () => {
        clearTimeout(cutoff);
        output.getTracks().forEach((tr) => tr.stop());
        t.seconds = round((performance.now() - start) / 1000);
        t.events = events;
        t.observations = observations;
        t.file = await timedWebM(
          new Blob(chunks, { type: recorder.mimeType || type || 'video/webm' }),
          t.seconds * 1000,
        );
        rec = null;
        $('recordBadge').hidden = true;
        $('record').classList.remove('live');
        $('record').firstElementChild.innerHTML = icon('rec');
        $('record').lastElementChild.textContent = 'Record';
        state();
        t.thumb = await poster;
        if (t.file.size) add(t);
        else toast('Recording was empty. Try a longer take.');
      };
      recorder.start(500);
      rec = { recorder, start, events, observations };
      const cutoff = setTimeout(stopRecording, 60000);
      if (!playing) startPlaying();
      $('recordBadge').hidden = false;
      $('record').classList.add('live');
      $('record').firstElementChild.innerHTML = icon('stop');
      $('record').lastElementChild.textContent = 'Stop';
      state();
      toast('Recording the preview without audio. Up to 60 seconds.', 2400);
    } catch (e) {
      output?.getTracks().forEach((tr) => tr.stop());
      toast('Recording is unavailable in this browser. Try desktop Chrome or Edge.');
    }
  };
  function download(file, name) {
    const u = URL.createObjectURL(file),
      a = document.createElement('a');
    a.href = u;
    a.download = name;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 30000);
  }
  function fileName(t) {
    return (
      'HandEcho-' +
      t.id +
      (t.type === 'frame' ? '.png' : t.file.type.includes('mp4') ? '.mp4' : '.webm')
    );
  }
  function manifest(items) {
    const rows = items.map(({ file, thumb, raw, ...t }) => ({
      ...t,
      filename: fileName({ ...t, file }),
      rawFile: raw ? 'HandEcho-' + t.id + '-source.png' : null,
    }));
    download(
      new Blob(
        [
          JSON.stringify(
            {
              format: 'handEcho/1',
              units: 'source time and event offsets in seconds, delays in ms',
              takes: rows,
            },
            null,
            2,
          ),
        ],
        { type: 'application/json' },
      ),
      'HandEcho-' + (rows.length === 1 ? rows[0].id : 'session') + '.json',
    );
  }
  $('data').onclick = () => manifest(takes);
  function refresh() {
    $('total').textContent = takes.length;
    $('data').disabled = !takes.length;
    if ($('takes').hidden) return;
    thumbs.forEach((t) => URL.revokeObjectURL(t));
    thumbs = [];
    const g = $('gallery');
    g.replaceChildren();
    if (!takes.length) {
      g.innerHTML =
        '<div><h1>No takes yet</h1><p>Choose Save moment for a still or Record for a silent clip. Each take keeps its settings.</p><button class="btn" id="backToStudio">Go to studio</button></div>';
      $('backToStudio').onclick = () => showTab(false);
      return;
    }
    for (const t of takes) {
      const box = document.createElement('article');
      box.className = 'take';
      box.innerHTML = '<button><img alt=""><strong></strong><small></small></button>';
      const src = URL.createObjectURL(t.thumb || t.file);
      thumbs.push(src);
      box.querySelector('img').src = src;
      box.querySelector('strong').textContent =
        t.note || (t.type === 'frame' ? 'Moment' : 'Video') + ' · ' + t.sourceName;
      box.querySelector('small').textContent =
        fmt(t.sourceTime) +
        '  /  ' +
        t.settings.palette +
        '  /  ' +
        t.settings.count +
        ' × ' +
        t.settings.spacing +
        ' ms';
      box.querySelector('button').onclick = () => inspect(t);
      g.append(box);
    }
  }
  function modal(title, content) {
    $('dialogTitle').textContent = title;
    $('panel').innerHTML = content;
    $('dialog').showModal();
  }
  $('dismiss').onclick = () => $('dialog').close();
  $('dialog').onclose = () => {
    if (videoURL) {
      URL.revokeObjectURL(videoURL);
      videoURL = null;
    }
    $('panel').replaceChildren();
  };
  function inspect(t) {
    const clip = t.type === 'clip';
    modal(
      clip ? 'Recording' : 'Saved moment',
      (clip ? '<video controls muted playsinline></video>' : '<img alt="Saved output">') +
        '<p id="details"></p><textarea maxlength="600" id="notes" aria-label="Take notes" placeholder="What worked? What got lost?"></textarea><div class="btm"><button id="note" class="btn accent">Save note</button><button id="load" class="btn">Use settings</button><button id="save" class="btn"></button><button id="json" class="btn">JSON</button><button id="remove" class="btn">Delete</button></div>',
    );
    $('panel').firstElementChild.src = videoURL = URL.createObjectURL(t.file);
    $('details').textContent = [
      t.sourceName,
      fmt(t.sourceTime),
      t.settings.mode,
      t.settings.depth,
      t.settings.palette,
      t.delaysMs.join(' / ') + ' ms',
      t.original ? 'original view' : '',
      clip ? t.seconds.toFixed(1) + 's silent' : '',
    ]
      .filter(Boolean)
      .join(' · ');
    $('notes').value = t.note;
    function save() {
      t.note = $('notes').value.trim();
      store(t);
      refresh();
    }
    $('note').onclick = () => {
      save();
      $('dialog').close();
    };
    $('load').onclick = () => {
      save();
      $('dialog').close();
      showTab(false);
      changes(t.settings);
      showOriginal(t.original);
      if (t.kind === 'demo' && kind === 'demo') go(t.sourceTime);
      else if (t.kind === 'file' && kind === 'file' && t.sourceName === sourceName)
        go(t.sourceTime);
      else toast('Settings applied to the current source.');
    };
    $('save').textContent = 'Save ' + fileName(t).split('.').pop().toUpperCase();
    $('save').onclick = () => {
      save();
      download(t.file, fileName(t));
    };
    if (t.raw) {
      const button = document.createElement('button');
      button.className = 'btn';
      button.textContent = 'Source PNG';
      button.onclick = () => download(t.raw, 'HandEcho-' + t.id + '-source.png');
      $('save').after(button);
    }
    $('json').onclick = () => {
      save();
      manifest([t]);
    };
    $('remove').onclick = () => {
      if ($('remove').textContent === 'Delete') {
        $('remove').textContent = 'Confirm delete';
        return;
      }
      takes = takes.filter((x) => x.id !== t.id);
      store(t, true);
      refresh();
      $('dialog').close();
    };
  }
  function showTab(saved) {
    if (rec) return;
    if (saved) {
      if (kind === 'camera') useDemo();
      pause();
    }
    $('studio').hidden = saved;
    $('takes').hidden = !saved;
    $('studioTab').classList.toggle('selected', !saved);
    $('takesTab').classList.toggle('selected', saved);
    refresh();
  }
  $('takesTab').onclick = () => showTab(true);
  $('studioTab').onclick = () => showTab(false);
  $('guide').onclick = () =>
    modal(
      'Quick guide',
      '<p><strong>Start with any movement.</strong> Import a local video, drag it here or enable the camera. Camera preview is mirrored. Close the source to return to the demo.</p>' +
        '<p><strong>Arms</strong> estimates arms and hands on this device. Include your shoulders in the shot. Small fingers and face crossings can be lost. The demo uses exact drawn masks.</p>' +
        '<p><strong>Motion</strong> follows changing pixels anywhere. <strong>LEDs</strong> follows bright pixels. Raise the threshold to filter out more of the room.</p>' +
        '<p><strong>Weave</strong> alternates past layers behind and over the present. With just one echo it goes in front. <strong>Live in front</strong> restores the current selection above every echo.</p>' +
        '<p><strong>Save moment</strong> keeps the output and its source frame at preview size, plus settings. <strong>Record</strong> captures the preview silently for up to 60 seconds. Open Takes to download, annotate or reuse starting settings. Session JSON includes timings and control changes. Source files stay local.</p>' +
        '<p>Space · Play or pause &nbsp; O · Original &nbsp; F · Expand &nbsp; M · Save moment</p>',
    );
  document.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || $('dialog').open || $('studio').hidden) return;
    if (e.key === 'Escape') $('viewer').classList.remove('expanded');
    if (e.target.matches('textarea,select,input') || (e.key === ' ' && e.target.matches('button')))
      return;
    const target = { ' ': 'play', o: 'original', m: 'mark', f: 'full' }[e.key.toLowerCase()];
    if (target) {
      e.preventDefault();
      $(target).click();
    }
  });
  window.addEventListener('pagehide', () => {
    if (kind === 'camera') {
      stopRecording();
      useDemo();
    }
  });
  openStore();
  settingsUI();
  state();
  requestAnimationFrame(tick);
})();

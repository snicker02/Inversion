/* Inversion on snicker-kit, the shared snicker02 desktop controls (its own copy in kit/, with the Simple / My setup / Full setups). Every panel section
   becomes a kit section (a floating palette on desktop, a tab on phones); the kit turns its sliders, toggles and
   lists into compact fields that drive the original inputs, so the panel code keeps working as it is.
   MIT License, Copyright (c) 2026 Brad Stefanov (snicker02) */
const $ = (id) => document.getElementById(id);
// shared by the kit glue files: fit a rendered canvas to the size picked in the kit's Export panel and save it
function skFit(src, w, h, smooth) {
  if (src.width === w && src.height === h) return src;
  let cur = src, cw = src.width, ch = src.height;
  if (smooth !== false) {
    while (cw / 2 >= w && ch / 2 >= h) {
      const t = document.createElement('canvas'); t.width = Math.round(cw / 2); t.height = Math.round(ch / 2);
      const g = t.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(cur, 0, 0, t.width, t.height);
      cur = t; cw = t.width; ch = t.height;
    }
  }
  const out = document.createElement('canvas'); out.width = w; out.height = h;
  const g = out.getContext('2d'); g.imageSmoothingEnabled = smooth !== false; g.imageSmoothingQuality = 'high';
  g.drawImage(cur, 0, 0, w, h);
  return out;
}
function skSave(canvas, o, base) {
  return new Promise((res, rej) => canvas.toBlob((b) => {
    if (!b) { rej(new Error('encode failed')); return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = base + '.' + o.ext;
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); res();
  }, o.mime, o.quality));
}

function start() {
  if (!window.SnickerKit) {
    document.body.insertAdjacentHTML('afterbegin', '<p style="padding:30px;font:15px system-ui;color:#ddd;background:#111;margin:0">The controls (kit/snicker-kit.js) did not load.</p>');
    return;
  }
  const I = window.inversion, app = I.app, A = I.actions;
  const ICONS = { engine: 'layers', pform: 'shape', shape: 'shape', mirror: 'swap', group: 'detail', lsdraw: 'curve', sform: 'sparkle', light: 'light',
    cut: 'crop', ginv: 'lens', iter: 'random', colour: 'color', curv: 'curve', render: 'render', anim: 'anim', presets: 'preset' };
  const secs = [...document.querySelectorAll('#controls > .sec')];
  const sections = secs.map((s) => {
    s.classList.remove('closed');
    const id = s.id.replace(/^sec-/, '');
    return { id: s.id, title: s.querySelector(':scope > .hd').textContent.trim(), icon: ICONS[id] || 'dot', el: s };
  });
  const render = async (w, h) => {
    A._busy = true;
    try {
      const mult = Math.max(w / app.canvas.width, h / app.canvas.height);
      const { blob } = await I.exportPNG(app, mult, (p) => kit.toast('Rendering ' + Math.round(p * 100) + '%'));
      const bmp = await createImageBitmap(blob);
      const c = document.createElement('canvas'); c.width = bmp.width; c.height = bmp.height; c.getContext('2d').drawImage(bmp, 0, 0);
      return skFit(c, w, h);
    } finally { A._busy = false; app.changed({}); }
  };
  const mk = (label, title, fn) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.title = title; b.onclick = fn; return b; };
  const fit = mk('Fit view', 'Fit the view (F)', () => A.fit()), hb = mk('Handles', 'Show / hide the handles (H)', () => { A.toggleHandles(); sync(); });
  const sync = () => hb.classList.toggle('on', !!app.S.handles);
  // what Simple and My setup show: fields and rows carry their own names (ui/panel.js)
  const B = I.pic.btn, on = 'On the picture', TOP = 'Top bar';
  const levels = {
    simple: ['top.undo', 'top.export', 'bar.looks', 'bar.more', 'bar.evolve', 'bar.surprise', 'bar.play', 'bar.view'],
    labels: { export: 'Save' },
    save: async () => {
      if (A._busy) { kit.toast('Still saving the last one'); return; }
      const k = 2880 / Math.max(app.canvas.width, app.canvas.height), w = Math.round(app.canvas.width * k), h = Math.round(app.canvas.height * k); kit.toast('Saving…');
      try { await skSave(await render(w, h), { ext: 'png', mime: 'image/png' }, 'inversion'); kit.toast('Saved ' + w + ' × ' + h); } catch (e) { console.error(e); kit.toast('Saving did not work: ' + e.message); }
    },
    items: [
      { id: 'bar.looks', label: 'Looks', group: on, tip: 'Every preset as a picture', els: [B.looks] },
      { id: 'bar.more', label: 'More like this', group: on, tip: 'Eight variations to pick from', els: [B.more] },
      { id: 'bar.evolve', label: 'Evolve', group: on, tip: 'Change it a little', els: [B.evolve] },
      { id: 'bar.surprise', label: 'Surprise me', group: on, tip: 'A brand-new picture', els: [B.surprise] },
      { id: 'bar.play', label: 'Play and pause', group: on, tip: 'Runs the animation picked under Animate', els: [B.play] },
      { id: 'bar.view', label: 'Reset view', group: on, tip: 'Shows once you have moved', els: [B.view] },
      { id: 'hud', label: 'Zoom, depth and samples', group: on, tip: 'In the corner', els: [$('hud')] },
      { id: 'top.fit', label: 'Fit view', group: TOP, tip: 'Frames the whole picture', els: [fit] },
      { id: 'top.handles', label: 'Handles', group: TOP, tip: 'The dots and circles you can drag on the picture', els: [hb] }
    ],
    note: false,   // a preset sets dozens of values: "hidden in use" would always be on
    onChange: () => I.shown()
  };
  const kit = window.SnickerKit.create({
    app: 'Inversion', version: '3.1.0', levels,
    viewer: $('stage'),
    sections,
    presets: false,
    history: { undo: () => A.undo(), redo: () => A.redo(), state: I.history, keys: false },
    actions: {
      random: () => A.randomise(),
      shelf: app.shelf ? () => app.shelf.toggle() : null
    },
    export: {
      formats: ['png', 'jpg', 'webp'], maxSize: 16384,
      source: () => [app.canvas.width, app.canvas.height],
      run: async (o) => {
        if (A._busy) { kit.toast('Still rendering the last export'); return; }
        try { await skSave(await render(o.w, o.h), o, 'inversion'); kit.toast('Saved ' + o.w + ' × ' + o.h); }
        catch (e) { console.error(e); kit.toast('Export failed: ' + e.message); }
      }
    },
    keys: [['Scroll / drag', 'Zoom / pan (Space view: drag orbits, Shift-drag pans)'], ['H', 'Show / hide handles'], ['R', 'Randomise'], ['F', 'Fit view'],
      ['S', 'Quick PNG (view size)'], ['Space', 'Play / stop the animation'], ['Ctrl+Z / Ctrl+Shift+Z', 'Undo / redo'], ['Double-click a label', 'Reset that setting']],
    about: 'Packings, Schottky and Kleinian groups, and their 3D cousins, all generated by inversion in circles and spheres. Pick a view under View, then shape it; double-click any label to reset it.'
  });
  window.__kit = kit;
  kit.addTop(fit); kit.addTop(hb);
  sync(); addEventListener('keyup', sync);
  $('app').hidden = true;   // the old frame (panel + stage wrapper); the stage now lives in the kit's view
  app.panel.refresh(); kit.syncHistory(); I.shown();
}
(function wait(n) { if ((window.inversion && window.inversion.app.panel) || n > 400) start(); else setTimeout(() => wait(n + 1), 25); })(0);

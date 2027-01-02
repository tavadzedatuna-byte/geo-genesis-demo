// Episode film: each scene plays full screen while its spacer scrolls past, then holds on its last frame,
// darkened, while that episode's cargo documents scroll over it. A cloud wipe opens the next episode.
(() => {
  const ROOT = '/geo-genesis-demo/assets/film/';
  const SCENES = [
    {name: 'ep1', frames: 96, v: 20, l: true, r: 93, rv_: 6, tb: true}, {name: 'ep2', frames: 90, v: 18, l: true, r: 90, rv_: 6, tb: true, kn: [[0, 0], [0.528, 0.494], [0.562, 0.506], [1, 1]]},
    {name: 'ep3', frames: 36, v: 11, l: true, r: 61, rv_: 7, tb: true}, {name: 'ep4', frames: 146, v: 15, l: true, r: 107, rv_: 8, tb: true}
  ];
  // double buffer: every picture is composed off screen and only a finished one is copied to the visible canvas,
  // so a frame that fails to draw can never leave the screen empty
  const canvas = document.querySelector('.filmtop canvas'), vctx = canvas.getContext('2d');
  const buf = document.createElement('canvas'), ctx = buf.getContext('2d');
  const eps = [...document.querySelectorAll('.ep')], docs = [...document.querySelectorAll('.docs')];
  const cloud = new Image(); cloud.src = ROOT + 'cloud.webp';
  const pad = n => String(n).padStart(3, '0');
  let drawn = false;
  const REV = /[?&]up=rev\b/.test(location.search);
  const ready = im => im && (im.close ? im.width : (im.complete && im.naturalWidth));
  const W_ = im => im.naturalWidth || im.width, H_ = im => im.naturalHeight || im.height;
  SCENES.forEach(s => { s.img = new Array(s.frames); });
  // wide screens get the landscape cut of an episode once it exists (s.l), phones and tall windows the portrait one
  const ori = s => (s.l && innerWidth / innerHeight > 1.15) ? 'l' : 'p';
  // every frame: decoded off the scroll path, redrawn the moment it is ready, retried twice if the network drops it
  const mk = (url) => { const im = new Image(); im.decoding = 'async'; im.tries = 0;
    im.onload = function () { (this.decode ? this.decode().catch(() => {}) : Promise.resolve()).then(queue); };
    im.onerror = function () { if (this.tries++ < 2) setTimeout(() => { if (this.onerror) this.src = url + '&r=' + this.tries; }, 500 * this.tries); };
    im.src = url; return im; };
  const load = (s, i) => s.img[i] || (s.img[i] = mk(`${ROOT}${s.name}-${ori(s)}/${pad(i + 1)}.webp?v=${s.v || 1}`));
  SCENES.forEach(s => { s.o = ori(s); });
  // scroll-up frames: every vehicle turned round, driving back nose-first
  const loadR = (s, i) => (s.rimg || (s.rimg = []))[i] || (s.rimg[i] = mk(`${ROOT}${s.name}-${s.tb ? 't' : 'r'}${ori(s)}/${pad(i + 1)}.webp?v=${s.rv_ || 1}`));
  // film time -> scroll-up frame time; episodes built from two places line their seams up (s.kn: [[film t, return t], ...])
  const rmap = (s, t) => { t = Math.max(0, Math.min(1, t)); const k = s.kn; if (!k) return t;
    for (let j = 1; j < k.length; j++) if (t <= k[j][0]) { const [a0, b0] = k[j - 1], [a1, b1] = k[j]; return b0 + (b1 - b0) * (t - a0) / Math.max(1e-6, a1 - a0); } return 1; };
  const retreatOf = (s, t) => loadR(s, Math.round(rmap(s, t) * ((s.r || 1) - 1)));
  // memory: only a moving window of frames is kept (iPhone Safari drops every decoded picture once a page holds
  // several hundred, and the film went blue and froze). Pictures far from the playhead are released.
  const free = im => { if (im) { im.onload = im.onerror = null; im.src = ''; } };
  function gc(cur, ci, ri) {
    SCENES.forEach((s, k) => {
      const near = k === cur, prevNext = Math.abs(k - cur) === 1;
      for (let i = 0; i < s.frames; i++) {
        const keep = near ? (i >= ci - 8 && i <= ci + 20) || i < 2 : prevNext ? (k < cur ? i >= s.frames - 3 : i < 4) : false;
        if (!keep && s.img[i] && s.img[i] !== lastGood) { free(s.img[i]); s.img[i] = undefined; }
      }
      if (s.rimg) for (let i = 0; i < s.rimg.length; i++) {
        const keep = near ? (i >= ri - 20 && i <= ri + 6) : (k === cur - 1 && i >= (s.r || 0) - 3);
        if (!keep && s.rimg[i] && s.rimg[i] !== lastGood) { free(s.rimg[i]); s.rimg[i] = undefined; }
      }
    });
  }
  function prefetch(cur, ci, ri) {
    const s = SCENES[cur];
    for (let j = ci - 4; j <= ci + 16; j++) if (j >= 0 && j < s.frames) load(s, j);
    if (s.r) for (let j = ri - 16; j <= ri + 4; j++) if (j >= 0 && j < s.r) loadR(s, j);   // ready for a turn of the finger at any moment
    const nx = SCENES[cur + 1]; if (nx && ci > s.frames * 0.6) for (let j = 0; j < 4; j++) load(nx, j);
    const pv = SCENES[cur - 1]; if (pv) { for (let j = pv.frames - 3; j < pv.frames; j++) load(pv, j); if (pv.r) for (let j = pv.r - 3; j < pv.r; j++) loadR(pv, j); }
  }
  let gcAt = 0;
  for (let j = 0; j < 12; j++) load(SCENES[0], j);
  let lastGood = null;   // the last picture that really reached the screen: kept alive, redrawn after any canvas resize
  // a small window of frames around the playhead is kept fully decoded (ImageBitmap): the phone never has to
  // re-decode a frame mid-scroll, which is what made scrolling back up stutter
  const bm = new Map(), pend = new Set(), hasBM = typeof createImageBitmap === 'function';
  const want = (s, i) => { if (!hasBM || i < 0 || i >= s.frames) return; const key = s.name + ':' + i; if (bm.has(key) || pend.has(key)) return; const im = load(s, i); if (!ready(im)) return; pend.add(key); createImageBitmap(im).then(b => { pend.delete(key); bm.set(key, {b, s, i}); }).catch(() => pend.delete(key)); };
  const trim = (s, c) => { if (bm.size <= 10) return; [...bm.entries()].map(([k, v]) => [k, v, v.s !== s ? 1e9 : (v.i < c ? (c - v.i) * 3 : v.i - c)]).sort((a, b) => b[2] - a[2]).slice(0, bm.size - 8).forEach(([k, v]) => { if (v.b === shown) return; v.b.close(); bm.delete(k); }); };
  let shown = null;
  const frameOf = (s, t) => {
    let i = Math.round(Math.max(0, Math.min(1, t)) * (s.frames - 1)); load(s, i);
    for (let j = i - 1; j <= i + 6; j++) want(s, j); trim(s, i);
    for (let j = i; j >= 0; j--) { const e = bm.get(s.name + ':' + j); if (e) return e.b; if (ready(s.img[j])) return s.img[j]; }
    return s.img[0];
  };
  const puffs = Array.from({length: 16}, (_, k) => ({x: ((k * 37) % 100) / 100, y: ((k * 61) % 100) / 100, s: 0.9 + ((k * 13) % 7) / 6, r: (k * 0.7) % 6.28}));
  const ease = t => t * t * (3 - 2 * t);

  // where are we? returns the scene, its local time, the cloud cover and how dark the film should be
  // the page is laid out in lvh (the tallest viewport): the film is measured the same way, so Safari's toolbar
  // showing or hiding never nudges the picture
  let VH = 0, VW = 0;
  const probe = document.createElement('div'); probe.style.cssText = 'position:absolute;top:0;left:0;width:1px;height:100vh;height:100lvh;visibility:hidden;pointer-events:none'; document.body.append(probe);
  const stableVH = () => { if (innerWidth !== VW) { VW = innerWidth; VH = 0; } if (!VH) VH = probe.offsetHeight || innerHeight; return VH; };
  function state() {
    const vh = stableVH();
    let k = 0, t = 0;
    for (let i = 0; i < eps.length; i++) {
      const r = eps[i].getBoundingClientRect();
      // the first episode is already on screen when the page opens: it starts at its first frame at the very top
      // (the poster), instead of jumping a quarter into the film on load
      if (r.top < vh) { k = i; t = Math.max(0, Math.min(1, i === 0 ? -r.top / Math.max(1, r.height - vh) : (vh - r.top) / r.height)); }
    }
    // cloud wipe at the start of every episode after the first, and the last climb into white
    let c = 0;
    // between two episodes: a clean cross-dissolve from the last picture of one into the first of the next (no clouds)
    const xf = k > 0 && t < 0.12 ? {k: k - 1, a: 1 - ease(t / 0.12)} : null;
    const film = {k, t};
    // documents: the film darkens while a document set covers it
    let dim = 0;
    docs.forEach(d => { const r = d.getBoundingClientRect(); if (r.top < vh && r.bottom > 0) dim = Math.max(dim, Math.min(1, (vh - r.top) / (vh * 0.5), r.bottom / (vh * 0.5))); });
    if (k === eps.length - 1 && t >= 1) { c = Math.max(c, dim * 0.9); const ld = docs[docs.length - 1].getBoundingClientRect(); if (ld.bottom < vh * 0.6) { c = 1; dim = 0; } }   // after the last document the sky stays white for the closing frame
    return {...film, c, dim, xf};
  }

  // offices: a live, interactive map sits on the manifest (loaded only when the document comes near)
  function buildMap(sheet) {
    const box = document.createElement('div'); box.className = 'docmap';
    const head = sheet.querySelector('#offices .section-heading') || sheet.querySelector('.docbar'); head.after(box);
    sheet.classList.add('has-map');
    // the office list becomes the card under the map: pick a city on the map, its card appears on the document
    const offices = {};
    sheet.querySelectorAll('.office-grid > article').forEach(a => {
      const name = a.querySelector('h3')?.textContent.trim(), tpl = a.querySelector('template'), img = tpl && tpl.content.querySelector('img');
      offices[name] = {name, country: a.querySelector('p')?.textContent.trim(), img: img && img.getAttribute('src'), alt: img && img.getAttribute('alt'), credit: img && (img.getAttribute('title') || '').split(' — ')[1]};
    });
    const card = document.createElement('div'); card.className = 'officecard'; box.after(card);
    const select = name => { const o = offices[name]; if (!o) return;
      card.classList.remove('in'); void card.offsetWidth;
      card.innerHTML = `${o.img ? `<figure><img src="${o.img}" alt="${o.alt || ''}" loading="lazy" decoding="async">${o.credit ? `<figcaption>${o.credit}</figcaption>` : ''}</figure>` : ''}<div class="oc-t"><h3>${o.name}</h3><p>${o.country || ''}</p></div>`;
      card.classList.add('in'); };
    select(Object.keys(offices)[0]);
    const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect();
      const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = '/geo-genesis-demo/assets/vendor/maplibre/maplibre-gl.css'; document.head.append(css);
      import('/geo-genesis-demo/assets/office-map.js?v=8').then(m => m.mount(box, select)).catch(err => { console.warn('office map', err); box.classList.add('nomap'); sheet.classList.remove('has-map'); }); } }, {rootMargin: '600px'});   // no map: the full office list shows instead
    io.observe(box);
  }
  function drawMap() {}
  let curK = null, lastT = 0, fade = null;
  function draw() {
    // canvas no larger than the frames themselves (1280 px on the long side): less memory on the phone
    const cw = canvas.clientWidth, ch = canvas.clientHeight, dpr = Math.min(devicePixelRatio || 1, 1280 / Math.max(1, cw, ch), 2);
    const w = Math.round(cw * dpr), h = Math.round(ch * dpr);
    let resized = false;
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; resized = true; if (buf.width) vctx.drawImage(buf, 0, 0, w, h); }   // a resize wipes the canvas (Safari's toolbar does this on every scroll)
    // scrolling down plays the film: the vehicles move on with the camera.
    // Scrolling up never plays the vehicles backwards: they slow down gently and come to rest, then the picture
    // dissolves into a second set of frames (s.r) in which everything stays where the story left it and only the
    // camera travels back along its own path. Scrolling down again dissolves back and the film plays on.
    const st = state(), s = SCENES[st.k], now = performance.now();
    const R = s.r || 0;
    if (st.k !== curK) {
      const fromBelow = curK !== null && st.k < curK;
      s.tp = fromBelow ? 1 : (curK === null ? 0 : st.t); s.p = s.tp;   // the page opens on the first frame
      s.last = st.t; s.at = st.t; s.ap = s.tp; s.dir = 0; s.rate = s.rate || 1; s.r0 = s.tp;
      s.mode = (fromBelow && R) ? 'r' : 'f'; s.rv = st.t; s.off = 0; s.tsw = 1; curK = st.k;     // coming up from below: the story has already happened
    }
    if (REV) { s.mode = 'f'; s.tp = st.t; s.last = st.t; }          // comparison mode: the film simply follows the scroll, both ways
    if (s.tb && !REV) {
      // the film follows the scroll both ways; scrolling up swaps to frames in which every vehicle has turned round
      // and drives nose-first back to where it came from (never in reverse gear). A short dissolve covers the turn.
      const dd = st.t - s.last; s.tp = st.t;
      if (dd) {
        s.acc = (Math.sign(dd) === Math.sign(s.acc || 0) ? s.acc : 0) + dd;          // a small wobble of the finger does not flip the picture
        // (at the very top of the page there is nowhere to go back to)
        if (s.mode === 'f' && s.acc < -0.004 && !(st.k === 0 && st.t < 0.03)) { fade = {im: frameOf(s, s.p), t0: now, w: 450}; s.mode = 'r'; s.rv = s.p; }
        else if (s.mode === 'r' && s.acc > 0.004) { fade = {im: retreatOf(s, s.rv), t0: now, w: 450}; s.mode = 'f'; s.p = s.rv; }
      }
      s.off = 0; s.tsw = 1;
    }
    const d = (REV || s.tb) ? 0 : st.t - s.last, COAST = 0.05;                // how far up the vehicles still roll before resting
    if (d) {
      const dir = d > 0 ? 1 : -1;
      if (dir !== s.dir) { s.dir = dir; s.at = s.last; s.ap = s.tp; s.r0 = s.tp; }
      if (dir > 0) {
        if (s.mode === 'r') {                                       // back into the film where the camera now is
          fade = {im: retreatOf(s, s.rv), t0: now, w: 500}; s.mode = 'f';
          s.tp = s.p = Math.max(0, Math.min(1, s.rv)); s.at = st.t; s.ap = s.tp;   // the film picks up where the camera now is
        }
        // the scroll left below is spread over the frames still to play, so the film never stalls
        const span = Math.max(1e-4, 1 - s.at), prog = (st.t - s.at) / span;
        s.rate = (1 - s.ap) / span;
        s.tp = Math.max(s.tp, Math.min(1, s.ap + (1 - s.ap) * prog));
      } else if (s.mode === 'f') {
        const u = s.at - st.t;
        s.tp = Math.max(s.tp, Math.min(1, s.r0 + s.rate * COAST * (1 - Math.exp(-u / COAST))));   // speed fades away smoothly
        if (R && u > COAST * 0.9 && Math.abs(s.tp - s.p) < 0.01) {  // at rest: hand over to the camera-back frames
          fade = {im: frameOf(s, s.p), t0: now, w: 500}; s.mode = 'r'; s.rv = s.p; s.off = s.p - st.t; s.tsw = Math.max(0.02, st.t);   // start where the film's camera is
        }
      }
    }
    s.last = st.t;
    // the picture glides after the scroll instead of jumping with it: no hard starts or stops
    const dt = Math.min(0.1, (now - (lastT || now)) / 1000); lastT = now;
    s.p += (s.tp - s.p) * (1 - Math.exp(-dt / 0.16));
    // camera-back target: the scroll position, plus whatever lead the film had when it came to rest, melting away on the way up
    const rt = s.mode === 'r' ? Math.min(1, st.t + (s.off || 0) * Math.min(1, st.t / (s.tsw || 1))) : st.t;
    s.rv = (s.rv == null ? rt : s.rv) + (rt - (s.rv == null ? rt : s.rv)) * (1 - Math.exp(-dt / 0.16));
    if (Math.abs(s.tp - s.p) > 2e-4 || (s.mode === 'r' && Math.abs(rt - s.rv) > 2e-4)) queue();
    const put = (im, alpha) => {
      if (!ready(im)) return false;
      const wide = w / h > 1.6 && H_(im) > W_(im), sc = (wide ? Math.min : Math.max)(w / W_(im), h / H_(im)), dw = W_(im) * sc, dh = H_(im) * sc;
      ctx.globalAlpha = alpha; try { ctx.drawImage(im, (w - dw) / 2, (h - dh) / 2, dw, dh); } catch (e) { ctx.globalAlpha = 1; return false; } ctx.globalAlpha = 1;
      if (alpha >= 1 && im instanceof HTMLImageElement) lastGood = im;
      return true;
    };
    if (!drawn) {                                   // until the first picture is decoded the poster under the canvas shows: never an empty screen
      if (!ready(frameOf(s, s.p)) && !(s.mode === 'r' && ready(loadR(s, 0)))) return;
      drawn = true;
    }
    { const ci = Math.round(Math.max(0, Math.min(1, s.p)) * (s.frames - 1)), ri = Math.round(rmap(s, s.rv == null ? s.p : s.rv) * ((s.r || 1) - 1));
      prefetch(st.k, ci, ri); if (now - gcAt > 700) { gcAt = now; gc(st.k, ci, ri); } }
    const main = s.mode === 'r' ? (ready(loadR(s, Math.floor(rmap(s, s.rv) * (R - 1)))) ? loadR(s, Math.floor(rmap(s, s.rv) * (R - 1))) : frameOf(s, s.p)) : frameOf(s, s.p);
    if (!ready(main)) { queue(); return; }   // not decoded yet: the last picture stays on screen, never an empty one
    shown = main;
    if (buf.width !== w || buf.height !== h) { buf.width = w; buf.height = h; }
    let ok = false;
    if (w / h > 1.6) { ctx.fillStyle = '#0a1a2f'; ctx.fillRect(0, 0, w, h); }   // only very wide windows show bars beside the picture
    if (s.mode === 'r') {
      // between two camera-back frames the picture blends, so the camera glides instead of stepping
      const x = rmap(s, s.rv) * (R - 1), i0 = Math.floor(x), fr = x - i0;
      const a0 = loadR(s, i0), a1 = loadR(s, Math.min(R - 1, i0 + 1));
      // a short, eased blend in the middle of each step only: one sharp picture most of the time, no double image
      const bl = Math.max(0, Math.min(1, (fr - 0.3) / 0.4)), bw = bl * bl * (3 - 2 * bl);
      if (ready(a0)) { ok = put(a0, 1); if (ok && bw > 0.01 && ready(a1)) put(a1, bw); }
      else ok = put(frameOf(s, s.p), 1);
    } else ok = put(frameOf(s, s.p), 1);
    if (!ok) { queue(); return; }   // the new picture did not draw: the visible canvas keeps the last good one
    if (fade) {
      const a = 1 - (now - fade.t0) / fade.w;
      if (a > 0 && ready(fade.im)) { put(fade.im, ease(a)); queue(); } else fade = null;
    }
    if (st.xf && st.xf.a > 0.003) { const ps = SCENES[st.xf.k]; put(s.mode === 'r' && ps.r ? retreatOf(ps, 1) : frameOf(ps, 1), st.xf.a); }   // going up: the previous episode's own return picture
    if (st.dim > 0) { ctx.fillStyle = `rgba(4,10,22,${0.64 * ease(st.dim)})`; ctx.fillRect(0, 0, w, h); }
    const last = st.k === eps.length - 1 && st.t >= 1;   // only the closing climb ends in pure white
    if (st.c > 0.001 && ready(cloud)) {
      const size = Math.max(w, h) * 0.75;
      for (const q of puffs) {
        const sz = size * q.s * (0.6 + st.c * 1.1);
        ctx.globalAlpha = (last ? 1 : 0.05) * Math.min(1, st.c * 1.3);     // between episodes the clouds only veil the picture: never a blank white screen
        ctx.translate((q.x * 1.4 - 0.2) * w, (q.y * 1.4 - 0.2) * h); ctx.rotate(q.r); ctx.drawImage(cloud, -sz / 2, -sz / 2, sz, sz); ctx.setTransform(1, 0, 0, 1, 0, 0);
      }
      ctx.globalAlpha = (last ? 1 : 0.12) * Math.max(0, (st.c - 0.55) / 0.45); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h); ctx.globalAlpha = 1;
    }
    vctx.drawImage(buf, 0, 0);   // the finished picture goes on screen in one step
  }

  // dress each document: name of the real transport document for its episode, number, barcode, company stamp
  const bars = n => { let x = 0, out = ''; for (let k = 0; k < 34; k++) { const bw = 1 + ((n * 7 + k * 13) % 3); if ((n + k * 5) % 4) out += `<rect x="${x}" y="0" width="${bw}" height="26"/>`; x += bw + 1.5; } return `<svg viewBox="0 0 ${x} 26" fill="currentColor" aria-hidden="true">${out}</svg>`; };
  // a realistic rubber stamp: double ring, company name around the edge, logo in the middle, uneven ink
  const STAMP = (id) => `<svg viewBox="0 0 120 120" aria-hidden="true"><defs>
    <filter id="ink${id}" x="-10%" y="-10%" width="120%" height="120%">
      <feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="2" seed="${id * 7}" result="n"/>
      <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.4 1.35" result="grain"/>
      <feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="1" seed="${id * 3}" result="w"/>
      <feDisplacementMap in="SourceGraphic" in2="w" scale="1.6" result="d"/>
      <feComposite in="d" in2="grain" operator="in"/></filter>
    <linearGradient id="press${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".55" stop-color="#fff" stop-opacity="1"/><stop offset="1" stop-color="#fff" stop-opacity=".8"/></linearGradient>
    <mask id="pm${id}"><rect width="120" height="120" fill="url(#press${id})"/></mask>
    <mask id="sym${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="120" height="120"><image href="/geo-genesis-demo/assets/film/stamp-symbol.png" x="38" y="46.5" width="44" height="27.3"/></mask>
    <path id="top${id}" d="M60 60 m-42 0 a42 42 0 1 1 84 0"/><path id="bot${id}" d="M60 60 m-47.5 0 a47.5 47.5 0 0 0 95 0"/></defs>
    <g mask="url(#pm${id})"><g filter="url(#ink${id})" fill="currentColor" stroke="currentColor">
      <circle cx="60" cy="60" r="56" fill="none" stroke-width="3"/><circle cx="60" cy="60" r="51.5" fill="none" stroke-width=".9"/><circle cx="60" cy="60" r="30" fill="none" stroke-width="1"/>
      <text font-family="GG Sans, Arial, sans-serif" font-size="10" font-weight="800" letter-spacing="2.2" stroke="none" text-anchor="middle"><textPath href="#top${id}" startOffset="50%">GEO GENESIS LLC</textPath></text>
      <text font-family="GG Sans, Arial, sans-serif" font-size="7.4" font-weight="700" letter-spacing="2" stroke="none" text-anchor="middle"><textPath href="#bot${id}" startOffset="50%">★ TBILISI · GEORGIA ★</textPath></text>
      <rect x="36" y="44" width="48" height="32" stroke="none" mask="url(#sym${id})"/>
    </g></g></svg>`;
  // each section is a page of its episode's document: short sheets, numbered, stamped on the last page
  docs.forEach((d, di) => {
    const secs = [...d.querySelectorAll(':scope > section')];
    secs.forEach((sec, i) => {
      const sheet = document.createElement('div'); sheet.className = 'sheet'; d.insertBefore(sheet, sec);
      const crease = document.createElement('i'); crease.className = 'crease'; crease.setAttribute('aria-hidden', 'true'); crease.style.backgroundPosition = `${(di * 137 + i * 61) % 600}px ${(di * 89 + i * 173) % 600}px, ${(i * 97) % 420}px ${(di * 53) % 420}px`; sheet.append(crease);
      const bar = document.createElement('div'); bar.className = 'docbar';
      const page = secs.length > 1 ? ` · ${i + 1}/${secs.length}` : '';
      bar.innerHTML = `<span class="code">${d.dataset.code}</span><span class="no">GG-${String(di + 1).padStart(4, '0')}${page}</span>${bars(di + 1)}`;
      sheet.append(bar, sec);
      if (i === secs.length - 1) { const st = document.createElement('div'); st.className = 'docstamp'; st.innerHTML = STAMP(di + 1); sheet.append(st); }
      if (d.dataset.code === 'MANIFEST' && i === 0) buildMap(sheet);
    });
  });
  const sheets = [...document.querySelectorAll('.docs > .sheet')];
  function settle() {
    const vh = innerHeight;
    sheets.forEach((d, i) => { const r = d.getBoundingClientRect(); const t = Math.max(0, Math.min(1, (vh - r.top) / (vh * 0.5)));
      const e = 1 - (1 - t) ** 3, side = i % 2 ? 1 : -1; d.style.transform = `translate3d(${side * (1 - e) * 24}px, ${(1 - e) * 70}px, 0) rotate(${side * (1 - e) * 5}deg)`;
      // the company stamp lands once the document has settled
      const st = d.querySelector('.docstamp'); if (st) { const k = Math.max(0, Math.min(1, (t - 0.85) / 0.15)); st.style.opacity = String(0.7 * k); st.style.transform = `rotate(-14deg) scale(${1.6 - 0.6 * k})`; } });
    // shipment tracker: fills along the route; each stop lights up when its episode starts
    const bars_ = document.querySelector('.track .line i'), stops = [...document.querySelectorAll('.track b')];
    if (bars_) { const fs = state(), g = Math.min(1, (fs.k + Math.min(1, fs.t)) / eps.length); bars_.style.transform = `scaleX(${g})`;
      stops.forEach((b, i) => b.classList.toggle('on', eps[i] && eps[i].getBoundingClientRect().top < innerHeight)); }
  }
  let raf = 0; function queue() { if (!raf) raf = requestAnimationFrame(() => { raf = 0; draw(); settle(); drawMap(); }); }
  addEventListener('scroll', queue, {passive: true}); addEventListener('resize', () => {
    // turning the phone or resizing the window across the landscape line swaps the frame set
    SCENES.forEach(sc_ => { const o = ori(sc_); if (sc_.o !== o) { (sc_.img || []).forEach(im => im !== lastGood && free(im)); (sc_.rimg || []).forEach(im => im !== lastGood && free(im)); sc_.img = []; sc_.rimg = []; [...bm.keys()].filter(k => k.startsWith(sc_.name + ':')).forEach(k => { bm.get(k).b.close(); bm.delete(k); }); } sc_.o = o; });
    queue();
  }); cloud.onload = queue; queue();
})();

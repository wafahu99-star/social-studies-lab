/* المسرح: الكاميرا والإضاءة والقاعدة، ومعها المسميات المربوطة بالمجسم */
window.Stage = (() => {
  const T = THREE;
  let R, scene, cam, ctl, box, layer, part, labels = [], dirty = true, tween = null, onPick = () => {};
  function init(el, labelEl, pick) {
    box = el; layer = labelEl; onPick = pick;
    const small = Math.min(innerWidth, innerHeight) < 600;
    R = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: false });
    R.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap;
    R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.12;
    R.domElement.setAttribute('aria-hidden', 'true'); box.prepend(R.domElement);
    scene = new T.Scene();
    { const c = document.createElement('canvas'); c.width = 16; c.height = 512; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, '#0c343c'); g.addColorStop(.55, '#1b5660'); g.addColorStop(1, '#0a282f'); x.fillStyle = g; x.fillRect(0, 0, 16, 512); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; scene.background = t; }
    { /* بيئة انعكاس بسيطة */ const s = new T.Scene(), m = (c, y) => { const q = new T.Mesh(new T.BoxGeometry(20, .1, 20), new T.MeshBasicMaterial({ color: c })); q.position.y = y; s.add(q); }; s.background = new T.Color(0x7fa3ad); m(0xffffff, 9); m(0x3a3026, -9); const p = new T.PMREMGenerator(R); scene.environment = p.fromScene(s, .04).texture; scene.environmentIntensity = .42; p.dispose(); }
    const sun = new T.DirectionalLight(0xfff0d8, 3.1); sun.position.set(-6, 10, 8); sun.castShadow = true; sun.shadow.mapSize.setScalar(small ? 1024 : 2048);
    Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 8, bottom: -9, near: 1, far: 32 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03;
    const fill = new T.DirectionalLight(0xcfe6ff, .85); fill.position.set(7, 3, 9); scene.add(sun, fill, new T.HemisphereLight(0xdcefff, 0x5a4636, .7));
    /* قاعدة العرض */
    const base = new T.Mesh(new T.BoxGeometry(14.9, .34, 7), new T.MeshStandardMaterial({ color: 0xe9dfc9, roughness: .7 })); base.position.y = -6.12; base.receiveShadow = true;
    const edge = new T.Mesh(new T.BoxGeometry(15.2, .12, 7.3), new T.MeshStandardMaterial({ color: 0xb98d3e, roughness: .4, metalness: .5 })); edge.position.y = -6.34; scene.add(base, edge);
    cam = new T.PerspectiveCamera(30, 1, .5, 120);
    ctl = new T.OrbitControls(cam, R.domElement); Object.assign(ctl, { enableDamping: true, dampingFactor: .1, minDistance: 6, maxDistance: 60, maxPolarAngle: Math.PI * .56, enablePan: true, zoomSpeed: .8 });
    ctl.addEventListener('change', () => { dirty = true; }); ctl.addEventListener('start', () => { tween = null; });
    new ResizeObserver(resize).observe(box); resize();
    return { R, scene };
  }
  function resize() {
    const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return;
    const was = cam.aspect; R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); dirty = true;
    if (part && Math.abs(was - cam.aspect) > .02) view(lastView, true);
  }
  let lastView = 'home';
  /* مسافة تُظهر المجسم كاملًا مهما كان شكل الشاشة */
  function fit(dir, look) {
    const d = dir.clone().normalize(), r = new T.Vector3().crossVectors(new T.Vector3(0, 1, 0), d).normalize(), u = new T.Vector3().crossVectors(d, r), tv = Math.tan(cam.fov * Math.PI / 360), th = tv * cam.aspect; let D = 0;
    for (const x of [-7.6, 7.6]) for (const y of [-6.4, part.height + .3]) for (const z of [-3.65, 3.65]) { const v = new T.Vector3(x, y, z).sub(look), k = v.dot(d); D = Math.max(D, k + Math.abs(v.dot(r)) / th, k + Math.abs(v.dot(u)) / tv); }
    return D * (cam.aspect < 1 ? .97 : 1.0);
  }
  function view(name, now) {
    lastView = name; const look = new T.Vector3(0, (part.height - 6.4) / 2 - .3, 0), d = new T.Vector3(...(name === 'front' ? [0, .15, 1] : name === 'top' ? [0, 1, .32] : part.view));
    const c = name === 'top' ? new T.Vector3(0, 0, 0) : look; 
    const to = c.clone().addScaledVector(d.clone().normalize(), fit(d, c) * (name === 'top' ? 1.04 : 1.02));
    { ctl.enableDamping = false; ctl.update(); ctl.enableDamping = true; }   /* إيقاف القصور الذاتي */
    if (now || matchMedia('(prefers-reduced-motion:reduce)').matches) { cam.position.copy(to); ctl.target.copy(c); ctl.update(); tween = null; dirty = true; }
    else tween = { a: cam.position.clone(), b: to, c: ctl.target.clone(), d: c, k: 0 };
  }
  function zoom(f) { tween = null; const v = cam.position.clone().sub(ctl.target), l = Math.min(ctl.maxDistance, Math.max(ctl.minDistance, v.length() * f)); const to = ctl.target.clone().add(v.setLength(l)); tween = { a: cam.position.clone(), b: to, c: ctl.target.clone(), d: ctl.target.clone(), k: 0 }; }
  function orbit(a) { const v = cam.position.clone().sub(ctl.target).applyAxisAngle(new T.Vector3(0, 1, 0), a); tween = { a: cam.position.clone(), b: ctl.target.clone().add(v), c: ctl.target.clone(), d: ctl.target.clone(), k: 0 }; }

  function show(p) {
    if (part) scene.remove(part.root); part = p; scene.add(p.root); layer.replaceChildren();
    labels = p.labels.map((l, i) => {
      const b = document.createElement('button'), s = document.createElement('i'), dot = document.createElement('i'); b.type = 'button'; b.className = 'tag'; b.textContent = l.t; s.className = 'lead'; dot.className = 'dot';
      b.addEventListener('click', () => onPick(l, b)); layer.append(s, dot, b); return { ...l, b, s, dot, i, w: 0 };
    });
    dirty = true;
  }
  const v = new T.Vector3(), n = new T.Vector3();
  function place(t, on) {
    const W = box.clientWidth, H = box.clientHeight, bar = box.querySelector('.cam'), bw = bar.offsetWidth, bh = bar.offsetHeight, pad = bw > bh * 1.5 ? bh + 8 : 0, used = pad || !bw ? [] : [[0, 0, bw + 14, bh + 14]], list = labels.map(l => {
      const p = typeof l.p === 'function' ? l.p(t) : l.p; v.set(...p); n.copy(cam.position).sub(v).normalize();
      const face = n.x * l.n[0] + n.y * l.n[1] + n.z * l.n[2]; v.project(cam);
      return { l, x: (v.x + 1) / 2 * W, y: (1 - v.y) / 2 * H, ok: on && face > .1 && v.z < 1 && t >= (l.from || 0) && t <= (l.to || 2), pr: l.from ? l.from : 0 };
    });
    list.sort((a, b) => b.pr - a.pr);                    /* الأحدث ظهورًا له الأولوية في المكان */
    for (const q of list) {
      const { l, x } = q; let ok = q.ok && x > 0 && x < W && q.y > 0 && q.y < H, cy = q.y, cx = x;
      if (ok) {
        if (!l.w) { l.b.style.display = 'block'; l.w = l.b.offsetWidth; l.h = l.b.offsetHeight; }
        const off = l.up ? Math.min(64, H * .1) : 0, fx = l.off ? l.off[0] * Math.min(1, W / 900) : 0, tries = l.off ? [l.off[1], l.off[1] + 34, l.off[1] - 34, l.off[1] + 68] : l.up ? [-off, -off - 34, -off - 68, -off + 26] : [0, l.h + 5, -l.h - 5, 2 * l.h + 10, -2 * l.h - 10]; ok = false;
        cx = Math.min(W - l.w / 2 - 6, Math.max(l.w / 2 + 6, x + fx));
        for (const d of tries) { cy = Math.min(H - l.h / 2 - 4, Math.max(l.h / 2 + 4 + pad, q.y + d)); const r = [cx - l.w / 2 - 3, cy - l.h / 2 - 2, cx + l.w / 2 + 3, cy + l.h / 2 + 2]; if (!used.some(o => r[0] < o[2] && r[2] > o[0] && r[1] < o[3] && r[3] > o[1])) { used.push(r); ok = true; break; } }
      }
      const vis = ok ? 'block' : 'none'; l.b.style.display = vis; const far = ok && Math.hypot(cx - x, cy - q.y) > l.h * .7; l.s.style.display = l.dot.style.display = far ? 'block' : 'none';
      if (ok) {
        l.b.style.transform = `translate(${cx - l.w / 2}px,${cy - l.h / 2}px)`;
        if (far) { const y0 = cy + Math.sign(q.y - cy) * l.h / 2, dx = x - cx, dy = q.y - y0; l.s.style.width = Math.hypot(dx, dy) + 'px'; l.s.style.transform = `translate(${cx}px,${y0}px) rotate(${Math.atan2(dy, dx)}rad)`; l.dot.style.transform = `translate(${x - 4}px,${q.y - 4}px)`; }
      }
    }
  }
  /* تخفيف الدقة تلقائيًا على الأجهزة الضعيفة */
  let slow = 0;
  function pace(dt) { slow = Math.max(0, slow + (dt > .045 ? 1 : -1)); if (slow > 40 && R.getPixelRatio() > 1) { R.setPixelRatio(Math.max(1, R.getPixelRatio() * .75)); slow = 0; resize(); } }
  function frame(t, dt, on, force) {
    if (tween) { tween.k = Math.min(1, tween.k + dt / .7); const k = Kit.smooth(0, 1, tween.k); ctl.target.lerpVectors(tween.c, tween.d, k); const a = tween.a.clone().sub(tween.c), b = tween.b.clone().sub(tween.d), l = Kit.mix(a.length(), b.length(), k); cam.position.copy(ctl.target).add(a.normalize().lerp(b.normalize(), k).setLength(l)); if (tween.k >= 1) tween = null; dirty = true; }
    ctl.update(); if (!dirty && !force) return false;
    pace(dt); dirty = false; R.render(scene, cam); place(t, on); return true;
  }
  return { init, show, view, zoom, orbit, frame, touch: () => { dirty = true; }, remeasure: () => { labels.forEach(l => { l.w = 0; }); dirty = true; }, get camera() { return cam; }, get canvas() { return R.domElement; } };
})();

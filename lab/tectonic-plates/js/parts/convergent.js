/* المجسم الأول: الحركة التقاربية (اندساس صفيحة محيطية تحت صفيحة قارية) */
Parts.convergent = () => {
  const K = Kit, T = THREE, { smooth, mix, clamp, gauss } = K, root = new T.Group();
  const FLOOR = -1.1, X0 = -3.3, R = 2.6, A = 48 * Math.PI / 180, L = 7, CR = .34, LI = 1.4;

  /* مسار السطح العلوي للصفيحة الغائصة: أفقي، ثم قوس، ثم ميل ثابت */
  function path(s, d, o) {
    let x, y, a;
    if (s <= X0) { x = s; y = FLOOR; a = 0; }
    else if (s < X0 + R * A) { a = (s - X0) / R; x = X0 + R * Math.sin(a); y = FLOOR - R * (1 - Math.cos(a)); }
    else { a = A; const q = s - X0 - R * A; x = X0 + R * Math.sin(A) + q * Math.cos(A); y = FLOOR - R * (1 - Math.cos(A)) - q * Math.sin(A); }
    o.x = x - Math.sin(a) * d; o.y = y - Math.cos(a) * d; return o;
  }
  const slabTop = x => {
    if (x <= X0) return FLOOR;
    const xe = X0 + R * Math.sin(A);
    return x < xe ? FLOOR - R + Math.sqrt(R * R - (x - X0) ** 2) : FLOOR - R * (1 - Math.cos(A)) - (x - xe) * Math.tan(A);
  };
  const sAt = depth => X0 + R * A + (-depth + FLOOR - R * (1 - Math.cos(A))) / Math.sin(A);
  const S0 = sAt(-2.25), S1 = sAt(-4.85), TOE = X0 + 1.33, VX = 1.0;
  const travel = t => (S1 - S0) * (t * .85 + .15 * smooth(0, 1, t));
  const grow = t => .3 + .7 * smooth(.3, 1, t);

  /* تضاريس القارة */
  const cones = [[VX, 3, 1], [VX + .2, .3, .92], [VX - .1, -2.3, .85]], yToe = slabTop(TOE);
  function land(x, z, g) {
    const coast = -.95 + (K.sample(K.soft, .3, z * .06 + .2) - .5) * .8;
    let y = mix(yToe, .1, Math.pow(clamp((x - TOE) / (coast - TOE)), .8));
    const n = K.sample(K.soft, x * .07 + .5, z * .07), r = K.sample(K.ridge, x * .06, z * .06 + .3), inl = smooth(coast, coast + .8, x);
    y += inl * (.12 + n * .32) + (n - .5) * .16 * smooth(TOE, TOE + .5, x);
    y += g * gauss((x - VX - .15) / 1.15) * (.25 + r * .95) * inl;
    for (const [cx, cz, h] of cones) {
      const q = Math.hypot(x - cx, (z - cz)), c = clamp(1 - q / 1.15);
      if (c > 0) y = Math.max(y, .35 + g * h * (Math.pow(c, 1.35) * 2.1 - .42 * gauss(q / .13)) + (r - .5) * .16 * (1 - c));
    }
    return y;
  }

  const hot = K.hotBlock(-2.2); root.add(hot);
  /* الصفيحة المحيطية */
  const NS = 140, oc = new K.Layer({ ns: NS, nz: 28, mat: K.rock('basalt'), topMat: K.rock('basalt'), uv: .3, caps: 'l' }),
    ol = new K.Layer({ ns: NS, mat: K.rock('mantle'), top: false, caps: 'l' }); root.add(ol, oc);
  /* الصفيحة القارية */
  const NC = 130, cc = new K.Layer({ ns: NC, nz: 58, mat: K.rock('crust'), topMat: K.rock('land'), uv: .3, caps: 'r' }),
    cl = new K.Layer({ ns: NC, nz: 8, mat: K.rock('mantle', { color: 0xd8c8b0 }), top: false, caps: 'r' }); root.add(cl, cc);
  const xc = i => TOE + (L - TOE) * Math.pow(i / NC, 1.15);
  const crustB = x => Math.max(slabTop(x), -1.35 - .3 * gauss((x - 1.4) / 1.5)), lithB = x => Math.max(slabTop(x), -2.95 + .3 * gauss((x - 1) / .8));
  cl.set((i, z, o) => { const x = xc(i); o.xt = o.xb = o.u = x; o.yt = crustB(x); o.yb = lithB(x); });
  const sea = new K.Layer({ ns: 60, nz: 12, mat: K.water(), topMat: K.water(), caps: 'l' }); sea.renderOrder = 2; root.add(sea);
  sea.children.forEach(m => { m.renderOrder = 2; }); sea.front.material.opacity = .34; sea.top.material.opacity = .62;

  /* الصهارة: من إسفين الوشاح إلى الغرفة ثم الفوهة */
  const mm = K.magma({ freq: 1.6 });
  root.add(K.ribbon([[.62, -3.95, .16], [.78, -3.6, .34], [.88, -3.15, .22], [.9, -2.6, .13], [.96, -2.1, .15], [1.0, -1.5, .42], [1.0, -1.05, .5], [1.0, -.6, .2], [1.0, 0, .085], [1.0, 1.0, .07], [1.0, 1.98, .06]], 3, mm));
  const craters = cones.map(([x, z]) => { const q = new T.Mesh(new T.CircleGeometry(.12, 20), new T.MeshBasicMaterial({ color: 0xff7a22, transparent: true })); q.rotation.x = -Math.PI / 2; q.position.set(x, 0, z - (z === 3 ? .1 : 0)); root.add(q); return q; });
  const smokes = cones.map(([x, z], i) => { const s = new K.Smoke([x, z - (z === 3 ? .1 : 0)], 12, i ? .7 : .9); root.add(s); return s; });
  /* قطرات الماء الخارجة من الصفيحة الغائصة */
  const drops = Array.from({ length: 16 }, (_, i) => { const m = new T.Mesh(new T.SphereGeometry(.05, 12, 8), new T.MeshStandardMaterial({ color: 0x8fe3ff, emissive: 0x2ba5d8, emissiveIntensity: .8, transparent: true, roughness: .2 })); m.scale.y = 1.4; root.add(m); return m; });
  /* بؤر الزلازل على سطح التلامس */
  const foci = [-1.75, -2.2, -2.75, -3.35, -4.0].map(d => { const g = K.glow(0xfff0c0, .055), q = path(d > -1.96 ? X0 + 1.8 : sAt(d), .05, {}); g.position.set(q.x, q.y, 3.06); root.add(g); return g; });

  const f1 = new K.Flow({ at: [-5.2, .55, 1.4], dir: [1, 0, 0] }), f2 = new K.Flow({ at: [5.1, 1.5, 1.4], dir: [-1, 0, 0] }),
    f3 = new K.Flow({ at: [-.1, -4.0, 3.12], dir: [Math.cos(A), -Math.sin(A), 0], flat: false, len: .95, w: .2, travel: .9 }); root.add(f1, f2, f3);

  const q = {}, q2 = {}, green = [.9, .95, 1];
  function update(t, sec) {
    const d = travel(t), tip = S0 + d, g = grow(t);
    const sCol = i => -L + (tip + L) * i / NS;
    const bumps = (s, z) => (K.sample(K.ridge, (s - d) * .09, z * .05) - .45) * .22 * (1 - smooth(X0 - 1, X0 + .4, s));
    oc.set((i, z, o) => { const s = sCol(i); path(s, 0, q); path(s, CR, q2); o.xt = q.x; o.yt = q.y + bumps(s, z); o.xb = q2.x; o.yb = q2.y; o.u = s - d; o.c = green; });
    ol.set((i, z, o) => { const s = sCol(i); path(s, CR, q); path(s, LI, q2); o.xt = q.x; o.yt = q.y; o.xb = q2.x; o.yb = q2.y; o.u = s - d; });
    cc.set((i, z, o) => {
      const x = xc(i); o.xt = o.xb = o.u = x; o.yt = Math.max(land(x, z, g), slabTop(x) + .004); o.yb = Math.min(o.yt, crustB(x));
      const s = K.sample(K.soft, x * .2, z * .2) - .5; o.ct = K.landColor(o.yt + s * .28);
    });
    sea.set((i, z, o) => { const x = -L + 7.2 * i / 60; o.xt = o.xb = o.u = x; o.yt = 0; o.yb = Math.min(0, x < TOE ? slabTop(x) + bumps(x, z) : land(x, z, g)); });
    mm.uniforms.reveal.value = smooth(.5, .88, t) * 1.1; mm.uniforms.time.value = sec;
    const er = smooth(.84, .92, t);
    cones.forEach(([x, z, h], i) => { const y = .35 + g * h * 1.7; craters[i].position.y = y; craters[i].material.opacity = er; craters[i].visible = er > .02; smokes[i].update(sec, er, y + .1); });
    const w = smooth(.47, .54, t) * (1 - .55 * smooth(.85, .95, t));
    drops.forEach((m, i) => {
      const f = (sec * .16 + i * .381) % 1, s = sAt(-3.2 - (i % 6) * .16); path(s, .02, q);
      m.position.set(q.x + f * .28 + Math.sin(i * 5 + f * 5) * .05, q.y + f * .62, 3.07); m.visible = w > .02 && s < tip; m.material.opacity = w * smooth(0, .15, f) * (1 - smooth(.7, 1, f));
    });
    foci.forEach((m, i) => { m.level(smooth(.8, .86, t) * (.35 + .65 * Math.pow(.5 + .5 * Math.sin(sec * 2.2 - i * 1.3), 3))); });
    f1.update(sec); f2.update(sec); f3.update(sec, smooth(.24, .3, t));
  }

  const F = [0, 0, 1], U = [0, 1, 0];
  return {
    root, update, water: sea, view: [.2, .4, 1], height: 2.4,
    name: 'الحركة التقاربية', tab: 'تقاربية',
    facts: [['حركة الصفيحتين', 'نحو بعضهما'], ['القشرة', 'تُستهلك في الوشاح'], ['ينتج عنها', 'أخدود بحري وجبال بركانية وزلازل'], ['مثال', 'جبال الأنديز: صفيحة نازكا تحت صفيحة أمريكا الجنوبية']],
    steps: [
      ['صفيحتان تتقاربان', 'تتحرك الصفيحة المحيطية والصفيحة القارية نحو بعضهما ببطء شديد، بضعة سنتيمترات في السنة. والصفيحة المحيطية أعلى كثافة من القارية.'],
      ['الاندساس', 'لأن الصفيحة المحيطية أكثف، تنحني وتغوص تحت الصفيحة القارية، ويتكوّن عند خط التقائهما أخدود بحري عميق.'],
      ['تكوّن الصهارة', 'على عمق يقارب 100 كم يخرج الماء من الصفيحة الغائصة إلى الوشاح فوقها، فيخفض درجة انصهار صخوره وينصهر جزء منها.'],
      ['جبال وبراكين', 'تصعد الصهارة لأنها أقل كثافة مما حولها، فتنشأ سلسلة جبال بركانية موازية للأخدود، وتحدث زلازل على امتداد الصفيحة الغائصة.']
    ],
    labels: [
      { t: 'صفيحة محيطية', p: [-5.4, -1.85, 3], n: F, d: 'قشرة بازلتية رقيقة وتحتها جزء صلب من الوشاح. كثافتها أعلى من الصفيحة القارية.' },
      { t: 'صفيحة قارية', p: [4.9, -2.2, 3], n: F, d: 'قشرة سميكة أقل كثافة، أغلبها صخور جرانيتية، وتحتها جزء صلب من الوشاح.' },
      { t: 'قشرة قارية', p: [4.6, -.6, 3], n: F, d: 'الطبقة الصخرية العليا من القارة، ويبلغ متوسط سمكها نحو 35 كم، وتزداد سمكًا تحت الجبال.' },
      { t: 'وشاح لدن', p: [4.6, -4.7, 3], n: F, d: 'صخور صلبة شديدة السخونة تتشوه وتنساب ببطء شديد. اللون البرتقالي يدل على الحرارة، وليس على أنها سائلة.' },
      { t: 'أخدود بحري', p: [TOE - .05, -1.42, 3], n: F, up: 1, from: .22, d: 'أعمق أجزاء قاع المحيط، ويتكوّن حيث تنحني الصفيحة المحيطية وتبدأ الغوص.' },
      { t: 'نطاق الاندساس', p: [-1.35, -2.6, 3], n: F, off: [-90, 40], from: .26, d: 'المنطقة التي تغوص فيها صفيحة تحت أخرى نحو الوشاح.' },
      { t: 'ماء يخرج من الصفيحة', p: [.45, -3.45, 3], n: F, off: [150, 50], from: .5, to: .76, d: 'يخرج الماء من صخور الصفيحة الغائصة بفعل الحرارة والضغط، فتنصهر صخور الوشاح فوقها عند درجة حرارة أقل.' },
      { t: 'غرفة الصهارة', p: [1.35, -1.2, 3], n: F, off: [100, 0], from: .72, d: 'موضع في القشرة تتجمع فيه الصهارة قبل أن يواصل جزء منها الصعود.' },
      { t: 'جبال بركانية', p: [1.2, 2.0, .3], n: U, up: 1, from: .76, d: 'سلسلة براكين تتكون فوق الصفيحة الغائصة موازية للأخدود البحري.' },
      { t: 'بؤر زلازل', p: [-.38, -2.95, 3], n: F, off: [-130, 70], from: .84, d: 'مواضع انزلاق الصخور على امتداد الصفيحة الغائصة. منها الضحل قرب الأخدود، ويزداد عمقها باتجاه القارة.' }
    ]
  };
};

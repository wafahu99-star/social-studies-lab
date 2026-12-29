/* المجسم الثاني: الحركة التباعدية (ظهر المحيط وتكوّن قشرة جديدة) */
Parts.divergent = () => {
  const K = Kit, T = THREE, { smooth, gauss, mix } = K, root = new T.Group(), L = 7, SPREAD = 3.0;
  const axis = z => .16 * Math.sin(z * 1.1 + 1.2) * smooth(3, 1.6, z);     /* تعرج خفيف، ومستقيم عند المقطع */
  const spread = t => SPREAD * t;
  /* العمق يزداد كلما ابتعدت القشرة عن الشق وبردت */
  function floor(dist, side, z, d) {
    const m = dist - d, n = K.sample(K.ridge, side * m * .11 + .5, z * .025 + side * .2) - .5, s = K.sample(K.soft, side * m * .09, z * .09) - .5;
    return -.95 - .3 * Math.sqrt(dist) - .34 * gauss(dist / .2) + .2 * gauss((dist - .5) / .3) + (n * .26 + s * .16) * smooth(.1, .8, dist);
  }
  const crustT = q => .16 + .34 * smooth(0, .7, q), lithT = q => .04 + .56 * Math.sqrt(q);
  const base = q => -.95 - .3 * Math.sqrt(q);

  root.add(K.hotBlock(x => base(Math.abs(x)) - .22));
  const NS = 230, crust = new K.Layer({ ns: NS, nz: 46, mat: K.rock('basalt'), topMat: K.rock('basalt'), uv: .3 }), lith = new K.Layer({ ns: NS, mat: K.rock('mantle'), top: false }); root.add(lith, crust);
  const sea = new K.Layer({ ns: 70, nz: 12, mat: K.water(), topMat: K.water() }); sea.children.forEach(m => { m.renderOrder = 6; }); sea.front.material.opacity = .24; sea.top.material.opacity = .34; root.add(sea);
  const xi = i => { const v = i / NS * 2 - 1; return Math.sign(v) * L * (.35 * Math.abs(v) + .65 * v * v); };

  const mm = K.magma({ freq: 1.2 });
  root.add(K.ribbon([[0, -4.9, .5], [0, -4.2, .8], [0, -3.4, .72], [0, -2.7, .46], [0, -2.1, .3], [0, -1.75, .36], [0, -1.5, .3], [0, -1.32, .07], [0, -1.24, .05]], 3, mm));
  /* الشق المتوهج على امتداد الظهر */
  const rm = K.magma({ freq: 3 }); rm.uniforms.reveal.value = 2;
  const rift = new T.Mesh(new T.PlaneGeometry(1, 1, 4, 60), rm); rift.renderOrder = 4; rift.frustumCulled = false; root.add(rift);
  { const P = rift.geometry.attributes.position; for (let j = 0, q = 0; j <= 60; j++) for (let k = 0; k <= 4; k++, q++) { const z = 3 - 6 * j / 60, a = (k / 4 - .5); P.setXYZ(q, axis(z) + a * .17, -1.26 + Math.abs(a) * .1, z); } }

  const f1 = new K.Flow({ at: [-4.2, .45, 1.2], dir: [-1, 0, 0] }), f2 = new K.Flow({ at: [4.2, .45, 1.2], dir: [1, 0, 0] }),
    up = [-1.45, 1.45].map((x, i) => new K.Flow({ at: [x, -4.2, 3.08], dir: [0, 1, 0], flat: false, len: .9, w: .2, travel: .9, phase: i * .2 })),
    out = [[-3.4, -1], [3.4, 1]].map(([x, s]) => new K.Flow({ at: [x, -3.5, 3.08], dir: [s, -.12, 0], flat: false, len: .9, w: .2, travel: .9 })); root.add(f1, f2, ...up, ...out);
  const lamp = new T.PointLight(0xff6a1e, 0, 4, 1.6); lamp.position.set(0, -.75, 1); root.add(lamp);

  const bands = [[4.6, 2.75, 1.5], [2.7, 1.5, .85]], old = [.8, .86, .95], sed = [2.6, 2.25, 1.7], fresh = [4.4, 1.0, .35];
  function tint(q, d) {                                   /* لون القشرة حسب زمن تكوّنها */
    if (q > d) return old;
    const age = d - q > 0 ? q : 0, k = Math.floor((d - q) / .5) % 2, c = bands[k];
    const h = gauss(age / .28); return c.map((v, i) => mix(v, fresh[i], h));
  }
  function update(t, sec) {
    const d = spread(t);
    crust.set((i, z, o) => {
      const x = xi(i), s = x < 0 ? -1 : 1, q = Math.abs(x); o.xt = o.xb = x + axis(z) * (1 - smooth(1, 5, q));
      o.yt = floor(q, s, z, d); o.yb = base(q) - crustT(q); o.u = s * (q - d); o.c = tint(q, d); o.ct = q > d ? old.map((v, k) => mix(v, sed[k], smooth(0, 2.5, q - d) * .8)) : o.c;
    });
    lith.set((i, z, o) => { const x = xi(i), s = x < 0 ? -1 : 1, q = Math.abs(x); o.xt = o.xb = x + axis(z) * (1 - smooth(1, 5, q)); o.yt = base(q) - crustT(q); o.yb = o.yt - lithT(q); o.u = s * (q - d); });
    sea.set((i, z, o) => { const x = -L + 2 * L * i / 70, s = x < 0 ? -1 : 1; o.xt = o.xb = o.u = x; o.yt = 0; o.yb = floor(Math.abs(x), s, z, d); });
    const lv = .25 + .75 * smooth(.42, .56, t), pulse = .85 + .15 * Math.sin(sec * 1.7);
    mm.uniforms.reveal.value = .3 + .8 * smooth(.2, .52, t); mm.uniforms.time.value = sec; rm.uniforms.time.value = sec; rm.uniforms.power.value = lv * pulse; lamp.intensity = lv * pulse * 5;
    f1.update(sec); f2.update(sec); const u = smooth(.23, .3, t); [...up, ...out].forEach(f => f.update(sec, u));
  }
  const F = [0, 0, 1];
  return {
    root, update, water: sea, view: [.24, .46, 1], height: .7,
    name: 'الحركة التباعدية', tab: 'تباعدية',
    facts: [['حركة الصفيحتين', 'بعيدًا عن بعضهما'], ['القشرة', 'تتكوّن قشرة جديدة'], ['ينتج عنها', 'ظهر محيطي واتساع قاع المحيط وبراكين هادئة غالبًا وزلازل ضحلة'], ['مثال', 'البحر الأحمر: الصفيحة العربية تبتعد عن الصفيحة الأفريقية']],
    steps: [
      ['صفيحتان تتباعدان', 'تتحرك كل صفيحة بعيدًا عن الأخرى، بضعة سنتيمترات في السنة، فتترقق القشرة وتتشقق عند الحد الفاصل بينهما.'],
      ['صعود الوشاح', 'يصعد الوشاح الساخن أسفل الشق، ومع نقص الضغط عليه ينصهر جزء منه ويتحول إلى صهارة.'],
      ['قشرة جديدة', 'تصل الصهارة إلى الشق فتبرد وتتصلب، وتلتحم بحافتي الصفيحتين مكوّنة قشرة محيطية جديدة. تابعي الأشرطة الفاتحة.'],
      ['قاع المحيط يتسع', 'يتكرر ذلك فيتسع القاع، ويبقى ظهر المحيط مرتفعًا عند الشق. وكلما ابتعدت القشرة عنه كانت أقدم.']
    ],
    labels: [
      { t: 'صفيحة محيطية', p: [-5.6, -2.5, 3], n: F, d: 'قشرة بازلتية وتحتها جزء صلب من الوشاح، ويزداد سمكها كلما ابتعدت عن الشق وبردت.' },
      { t: 'صفيحة محيطية', p: [5.6, -2.5, 3], n: F, d: 'الصفيحة المقابلة، تتحرك في الاتجاه المعاكس.' },
      { t: 'وشاح لدن', p: [-4.3, -5.0, 3], n: F, d: 'صخور صلبة شديدة السخونة تتشوه وتنساب ببطء شديد. اللون البرتقالي يدل على الحرارة، وليس على أنها سائلة.' },
      { t: 'ظهر المحيط', p: [.5, -.95, -1.2], n: [0, 1, 0], up: 1, d: 'سلسلة جبال طويلة في قاع المحيط، يمتد الشق على طول قمتها.' },
      { t: 'صهارة صاعدة', p: [.5, -3.4, 3], n: F, off: [105, 10], from: .3, d: 'جزء منصهر من الوشاح يصعد لأنه أقل كثافة مما حوله.' },
      { t: 'قشرة جديدة', p: t => [Math.max(.5, spread(t) * .62), -1.45, 3], n: F, from: .52, d: 'صهارة بردت وتصلبت عند الشق ثم تحركت مع الصفيحة. الأشرطة المتماثلة على الجانبين تكوّنت في الزمن نفسه.' },
      { t: 'قشرة أقدم', p: t => [-Math.min(6.4, spread(t) + 1.2), -1.8, 3], n: F, from: .76, d: 'قشرة تكوّنت قبل بداية العرض. ابتعدت عن الشق وتراكمت عليها الرواسب.' }
    ]
  };
};

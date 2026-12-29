/* المجسم الثالث: الحركة الانزلاقية (صدع تحويلي وعلاقته بالزلازل) */
Parts.transform = () => {
  const K = Kit, T = THREE, { smooth, gauss, mix, clamp } = K, root = new T.Group(), L = 7, FAR = 1.3, E = [.56, .86], FY = -1.05;
  const far = t => FAR * t;
  /* انزلاق حافة الصدع: حركة، ثم تشابك، ثم انطلاق مفاجئ */
  function slip(t) {
    if (t < .25) return far(t);
    if (t < E[0]) return far(.25);
    if (t < E[1]) return mix(far(.25), far(E[0]), smooth(E[0], E[0] + .014, t));
    return Math.max(mix(far(E[0]), far(E[1]), smooth(E[1], E[1] + .014, t)), t > E[1] + .014 ? far(t) : 0);
  }
  const shift = (x, t) => { const f = far(t), s = f - slip(t); return (x < 0 ? 1 : -1) * (f - s * Math.exp(-Math.abs(x) / 1.7)); };

  /* خامة مشتركة: موجات زلزالية كروية من البؤرة + لون الإجهاد حول الصدع */
  const W = { wC: { value: new T.Vector3() }, wR: { value: 0 }, wA: { value: 0 }, sA: { value: 0 } };
  const wave = m => {
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, W);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;uniform vec3 wC;uniform float wR,wA,sA;')
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          float dd=distance(vP,wC),wv=0.;
          for(int i=0;i<4;i++){float r=wR-float(i)*.62;if(r>0.)wv+=exp(-pow((dd-r)/.085,2.))*(1.-float(i)*.2);}
          totalEmissiveRadiance+=vec3(1.,.86,.5)*wv*wA*.95;
          float st=exp(-abs(vP.x)*1.35)*sA*smoothstep(-3.,-.4,vP.y+.3);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.85,.16,.07),st*.62);`);
    }; return m;
  };

  /* سطح الأرض: يُرسم مرة واحدة ويتحرك مع الصفيحة */
  const river = x => -.75 + .42 * Math.sin(x * .75 + .4) + .12 * Math.sin(x * 2.1), ROAD = 1.7;
  const S = 1024, cvs = document.createElement('canvas'); cvs.width = S * 2; cvs.height = S;
  {
    const c = cvs.getContext('2d'), im = c.createImageData(S * 2, S);
    for (let j = 0; j < S; j++) for (let i = 0; i < S * 2; i++) {
      const x = i / (S * 2) * 14 - 7, z = j / S * 6 - 3, n = K.sample(K.soft, x * .13, z * .13), g = K.sample(K.grain, x * .35, z * .35), r = K.sample(K.ridge, x * .09 + .3, z * .09), k = (j * S * 2 + i) * 4;
      let q = [mix(178, 112, n), mix(150, 118, n), mix(98, 62, n)]; if (r > .72) q = q.map((v, a) => mix(v, [128, 100, 74][a], (r - .72) * 3));
      const dr = Math.abs(z - river(x)), gr = smooth(.62, .16, dr + n * .1); q = q.map((v, a) => mix(v, [84, 116, 52][a], gr * .85));
      const wt = smooth(.17, .13, dr); q = q.map((v, a) => mix(v, [48, 126, 146][a], wt));
      const s = wt > .5 ? 1 : .78 + g * .42; im.data[k] = q[0] * s; im.data[k + 1] = q[1] * s; im.data[k + 2] = q[2] * s; im.data[k + 3] = 255;
    }
    c.putImageData(im, 0, 0);
    const y = (ROAD + 3) / 6 * S, h = S * .042; c.fillStyle = '#3b3d40'; c.fillRect(0, y - h / 2, S * 2, h); c.fillStyle = '#e9e4d6'; for (let i = 0; i < S * 2; i += 64) c.fillRect(i, y - 3, 34, 6); c.fillRect(0, y - h / 2 + 2, S * 2, 3); c.fillRect(0, y + h / 2 - 5, S * 2, 3);
  }
  const map = new T.CanvasTexture(cvs); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8;
  const land = (x, z) => {
    const r = Math.abs(z - river(x)), rd = Math.abs(z - ROAD), flat = smooth(.2, .75, r) * smooth(.15, .7, rd);
    return .16 + flat * (K.sample(K.soft, x * .09, z * .09) * .34 + K.sample(K.ridge, x * .08 + .3, z * .08) * .8 * smooth(1.2, 4.6, Math.abs(x) - z * .7)) - .13 * smooth(.2, .1, r);
  };

  root.add(K.hotBlock(-2.72));
  const sideGroup = s => {
    const ns = 90, a = new K.Layer({ ns, nz: 90, mat: wave(K.rock('crust', { color: s < 0 ? 0xffffff : 0xe6d3c4 })), topMat: wave(K.rock('land', { map, bumpMap: K.textures().bump })), uv: .3 }),
      b = new K.Layer({ ns, nz: 12, mat: wave(K.rock('mantle', { color: s < 0 ? 0xffffff : 0xe2dccb })), top: false });
    root.add(b, a);
    const U = a.top.geometry.attributes.uv; let q = 0;
    const xi = i => s < 0 ? -L * Math.pow(1 - i / ns, 1.25) : L * Math.pow(i / ns, 1.25), Z = [], H = [];
    for (let i = 0; i <= ns; i++) for (let k = 0; k <= 90; k++) H.push(land(xi(i), -3 + 6 * k / 90));
    return {
      set(t, rip) {
        a.set((i, z, o) => { const x = xi(i), k = Math.round((z + 3) * 15); o.xt = o.xb = x; o.yt = H[i * 91 + k]; o.yb = -1.3; o.u = x; o.z = z + shift(x || s * 1e-6, t); if (rip) o.yt += rip(x, o.z); });
        b.set((i, z, o) => { const x = xi(i); o.xt = o.xb = o.u = x; o.yt = -1.3; o.yb = -2.75; o.z = z + shift(x || s * 1e-6, t); });
        q = 0; for (let i = 0; i <= ns; i++) for (let k = 0; k <= 90; k++, q++) U.setXY(q, (xi(i) + 7) / 14, 1 - k / 90);
      }
    };
  };
  const left = sideGroup(-1), right = sideGroup(1);

  /* أشجار: صف منتظم يعبر الصدع، وأشجار متفرقة على ضفتي الوادي */
  const trees = [], rr = K.rnd(4); for (let x = -6.6; x < 6.7; x += .42) if (Math.abs(x) > .1) trees.push([x, 1.02, .85]);
  for (let i = 0; i < 90; i++) { const x = rr() * 13.4 - 6.7; if (Math.abs(x) > .2) trees.push([x, river(x) + (rr() < .5 ? -1 : 1) * (.27 + rr() * .3), .5 + rr() * .5]); }
  const cone = new T.ConeGeometry(.095, .3, 7); cone.translate(0, .21, 0); const stem = new T.CylinderGeometry(.018, .024, .1, 5); stem.translate(0, .04, 0);
  const tm = new T.InstancedMesh(cone, new T.MeshStandardMaterial({ color: 0x4b7a34, roughness: 1 }), trees.length), sm = new T.InstancedMesh(stem, new T.MeshStandardMaterial({ color: 0x6b4a2e }), trees.length);
  tm.castShadow = true; tm.frustumCulled = sm.frustumCulled = false; root.add(tm, sm);

  const focus = K.glow(0xffb03a, .11), epi = new T.Group(); root.add(focus, epi);
  { const m = new T.MeshStandardMaterial({ color: 0xe8432a, emissive: 0xc02a14, emissiveIntensity: .5, roughness: .4, transparent: true }), a = new T.Mesh(new T.ConeGeometry(.12, .36, 20), m), b = new T.Mesh(new T.SphereGeometry(.15, 20, 14), m); a.rotation.x = Math.PI; a.position.y = .2; b.position.y = .43; epi.add(a, b); epi.mat = m; }
  const line = new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(0, FY, 0), new T.Vector3(0, .16, 0)]), new T.LineDashedMaterial({ color: 0xffe9b8, dashSize: .09, gapSize: .06, transparent: true })); line.computeLineDistances(); root.add(line);

  const f1 = new K.Flow({ at: [-3.4, 1.35, 0], dir: [0, 0, 1], travel: 1.6, len: 1.7, w: .4 }), f2 = new K.Flow({ at: [3.4, 1.35, 0], dir: [0, 0, -1], travel: 1.6, len: 1.7, w: .4 }); root.add(f1, f2);

  const M = new T.Matrix4(), zF = t => 3 - slip(t);       /* المقطع الأمامي للصفيحة اليمنى عند الصدع */
  function update(t, sec) {
    const ev = t >= E[1] ? E[1] : E[0], age = (t - ev) * 40, on = t >= E[0] ? 1 : 0, z = zF(ev + .014);
    W.wC.value.set(0, FY, z); W.wR.value = on * age * 1.45; W.wA.value = on * smooth(0, .15, age) * (1 - smooth(2.6, 6, age));
    W.sA.value = clamp((far(t) - slip(t)) / .4); const R = W.wR.value, A = W.wA.value * .045;
    const rip = A > .001 ? (x, zz) => { const q = Math.hypot(x, .16 - FY, zz - z) - R; return q > 0 || q < -2.4 ? 0 : A * Math.sin(q * 10) * smooth(-2.4, -.4, q); } : null;
    left.set(t, rip); right.set(t, rip);
    trees.forEach(([x, zz, s], i) => { M.makeScale(s, s, s); const q = zz + shift(x, t); M.setPosition(x, land(x, zz) + (rip ? rip(x, q) : 0), q); tm.setMatrixAt(i, M); sm.setMatrixAt(i, M); });
    tm.instanceMatrix.needsUpdate = sm.instanceMatrix.needsUpdate = true;
    const fl = on * (t < .8 ? 1 - smooth(.76, .8, t) : t >= E[1] ? 1 : 0); focus.level(fl * (.75 + .25 * Math.sin(sec * 5))); focus.position.set(.03, FY, z + .05);
    epi.visible = fl > .02; epi.mat.opacity = fl; epi.position.set(0, .17, z - .06); line.visible = fl > .02; line.material.opacity = fl; line.position.set(.02, 0, z + .03);
    f1.update(sec); f2.update(sec);
  }
  const F = [0, 0, 1], U = [0, 1, 0];
  return {
    root, update, view: [.5, .66, 1], height: .9,
    name: 'الحركة الانزلاقية', tab: 'انزلاقية',
    facts: [['حركة الصفيحتين', 'متحاذيتان في اتجاهين متعاكسين'], ['القشرة', 'لا تتكوّن ولا تُستهلك'], ['ينتج عنها', 'صدوع تحويلية وزلازل، وتندر البراكين'], ['مثال', 'صدع البحر الميت شمال غرب الجزيرة العربية']],
    steps: [
      ['انزلاق جانبي', 'تتحرك الصفيحتان أفقيًا بمحاذاة بعضهما وفي اتجاهين متعاكسين، على امتداد صدع تحويلي. راقبي الوادي والطريق.'],
      ['تراكم الإجهاد', 'تتشابك الصخور عند الصدع بسبب الاحتكاك فتتوقف الحافتان، وتستمر الصفيحتان في الحركة، فتنثني الصخور وتختزن الطاقة.'],
      ['حدوث الزلزال', 'حين يتغلب الإجهاد على الاحتكاك تنزلق الصخور فجأة، فتنطلق الطاقة المختزنة من البؤرة موجات زلزالية في كل اتجاه.'],
      ['أثر الحركة', 'يتكرر التراكم والانزلاق عبر الزمن، فينزاح الوادي والطريق عند الصدع. ولا تتكوّن هنا قشرة جديدة ولا تُستهلك.']
    ],
    labels: [
      { t: 'صفيحة أولى', p: t => [-4.6, -2.0, 3 + far(t)], n: F, d: 'تتحرك أفقيًا بمحاذاة الصفيحة الثانية، ولا تغوص تحتها ولا تبتعد عنها.' },
      { t: 'صفيحة ثانية', p: t => [4.6, -2.0, 3 - far(t)], n: F, d: 'تتحرك في الاتجاه المعاكس للصفيحة الأولى.' },
      { t: 'صدع تحويلي', p: [0, .2, -1.9], n: U, up: 1, d: 'كسر في الصخور تتحرك على جانبيه الصفيحتان أفقيًا.' },
      { t: 'وشاح لدن', p: [3.6, -4.6, 3], n: F, d: 'صخور صلبة شديدة السخونة تتشوه وتنساب ببطء شديد. اللون البرتقالي يدل على الحرارة، وليس على أنها سائلة.' },
      { t: 'منطقة الإجهاد', p: t => [.6, -.55, 3 + shift(.6, t)], n: F, from: .34, to: .555, d: 'صخور تنثني وتختزن الطاقة لأن الاحتكاك يمنع الحافتين من الانزلاق.' },
      { t: 'بؤرة الزلزال', p: [.05, FY, zF(E[0] + .014) + .05], n: F, off: [110, 60], from: .56, to: .78, d: 'الموضع الذي يبدأ منه الانزلاق داخل الأرض، ومنه تنطلق الموجات.' },
      { t: 'المركز السطحي', p: [0, .65, zF(E[0] + .014)], n: U, up: 1, from: .56, to: .78, d: 'النقطة الواقعة على سطح الأرض فوق البؤرة مباشرة.' },
      { t: 'انزياح الطريق', p: t => [.9, .2, ROAD + shift(.9, t)], n: U, up: 1, from: .8, d: 'كان الطريق خطًا واحدًا قبل الحركة، ومقدار انقطاعه يوضح مسافة انزلاق الصفيحتين.' }
    ]
  };
};

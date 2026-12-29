/* أدوات مشتركة: ضوضاء ثابتة، خامات صخرية مرسومة برمجيًا، وباني الطبقات.
   كل شيء يُحسب من الزمن t فقط، فتعطي اللحظة نفسها الصورة نفسها دائمًا. */
window.Kit = (() => {
  const T = THREE;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const smooth = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
  const mix = (a, b, k) => a + (b - a) * k;
  const gauss = v => Math.exp(-v * v);

  /* ---------- ضوضاء متكررة الحواف ---------- */
  const rnd = seed => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const N = 512;
  function bake(seed, base, oct, ridged) {
    const out = new Float32Array(N * N); let amp = 1, sum = 0;
    for (let o = 0; o < oct; o++) {
      const p = base << o, r = rnd(seed + o * 77), g = new Float32Array(p * p).map(r);
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
        const x = i * p / N, y = j * p / N, xi = x | 0, yi = y | 0;
        let fx = x - xi, fy = y - yi; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
        const x1 = (xi + 1) % p, y1 = (yi + 1) % p;
        let v = mix(mix(g[yi * p + xi], g[yi * p + x1], fx), mix(g[y1 * p + xi], g[y1 * p + x1], fx), fy);
        if (ridged) v = 1 - Math.abs(v * 2 - 1);
        out[j * N + i] += v * amp;
      }
      sum += amp; amp *= .5;
    }
    let lo = 9, hi = -9;
    for (let i = 0; i < out.length; i++) { out[i] /= sum; lo = Math.min(lo, out[i]); hi = Math.max(hi, out[i]); }
    for (let i = 0; i < out.length; i++) out[i] = (out[i] - lo) / (hi - lo);
    return out;
  }
  const soft = bake(11, 4, 6), ridge = bake(29, 4, 6, true), grain = bake(5, 32, 4);
  /* قراءة ناعمة من خريطة الضوضاء؛ الوحدة الواحدة = تكرار كامل */
  function sample(map, u, v) {
    u = (u - Math.floor(u)) * N; v = (v - Math.floor(v)) * N;
    const i = u | 0, j = v | 0, fx = u - i, fy = v - j, i0 = i % N, j0 = j % N, i1 = (i + 1) % N, j1 = (j + 1) % N;
    return mix(mix(map[j0 * N + i0], map[j0 * N + i1], fx), mix(map[j1 * N + i0], map[j1 * N + i1], fx), fy);
  }

  /* ---------- خامات ---------- */
  const rgb = h => [h >> 16 & 255, h >> 8 & 255, h & 255];
  function paint(fn, srgb = true) {
    const c = document.createElement('canvas'); c.width = c.height = N;
    const x = c.getContext('2d'), im = x.createImageData(N, N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const q = fn(i, j, j * N + i), k = (j * N + i) * 4;
      im.data[k] = q[0]; im.data[k + 1] = q[1]; im.data[k + 2] = q[2]; im.data[k + 3] = 255;
    }
    x.putImageData(im, 0, 0);
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8;
    if (srgb) t.colorSpace = T.SRGBColorSpace;
    return t;
  }
  const ramp = (a, b, k) => a.map((v, i) => mix(v, b[i], k));
  const gray = (map, lo = 0) => paint((i, j, k) => { const v = (lo + map[k] * (1 - lo)) * 255; return [v, v, v]; }, false);
  let cache;
  function textures() {
    if (cache) return cache;
    const at = (m, i, j) => m[((j % N + N) % N) * N + ((i % N + N) % N)];
    const strata = [0xb98d62, 0x9c6f4a, 0xc9a177, 0x86593c, 0xb58259, 0x74503a, 0xa88463, 0x8c6246].map(rgb);
    cache = {
      crust: paint((i, j, k) => {                       /* طبقات القشرة القارية */
        const y = (j + soft[k] * 60 + at(soft, i * 3, j) * 14) / N * 8, b = Math.floor(y), f = y - b;
        let c = ramp(strata[(b % 8 + 8) % 8], strata[((b + 1) % 8 + 8) % 8], smooth(.8, 1, f));
        const s = .72 + grain[k] * .5 - (f > .93 ? .16 : 0);
        return c.map(v => v * s);
      }),
      basalt: paint((i, j, k) => {                      /* بازلت القشرة المحيطية */
        const cr = ridge[k] > .86 ? .55 : 1, s = (.62 + grain[k] * .62) * cr;
        return ramp([92, 98, 106], [58, 62, 70], soft[k]).map(v => v * s);
      }),
      mantle: paint((i, j, k) => {                      /* الجزء الصلب من الوشاح */
        const s = .66 + grain[k] * .55, o = at(grain, i * 2, j * 2) > .72 ? 1.18 : 1;
        return ramp([128, 104, 66], [88, 84, 58], soft[k]).map(v => v * s * o);
      }),
      hot: paint((i, j, k) => {                         /* الوشاح اللدن */
        const w = at(soft, i + Math.round(soft[k] * 90), j + Math.round(ridge[k] * 50));
        return ramp([134, 66, 42], [196, 112, 62], smooth(.25, .8, w)).map(v => v * (.86 + grain[k] * .22));
      }),
      land: paint((i, j, k) => { const v = 175 + grain[k] * 80 - ridge[k] * 25; return [v, v, v]; }),
      bump: gray(grain), rough: gray(ridge),
      puff: (() => {
        const c = document.createElement('canvas'); c.width = c.height = 128;
        const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 4, 64, 64, 62);
        g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(.5, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
        x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new T.CanvasTexture(c);
      })()
    };
    return cache;
  }
  function rock(name, o = {}) {
    const t = textures();
    return new T.MeshStandardMaterial({ map: t[name], bumpMap: name === 'land' ? t.rough : t.bump, bumpScale: 1.6, roughness: .94, metalness: 0, vertexColors: true, side: T.DoubleSide, ...o });
  }
  const water = () => new T.MeshPhysicalMaterial({ color: 0x2a86a3, roughness: .12, metalness: 0, transparent: true, opacity: .5, depthWrite: false, side: T.DoubleSide, bumpMap: textures().rough, bumpScale: .5, envMapIntensity: 1.1 });

  /* ---------- باني الطبقة ----------
     col(i, z, o) تملأ: أعلى العمود (xt,yt) وأسفله (xb,yb) وz وإحداثي المادة u واللون c */
  class Layer extends T.Group {
    constructor({ ns, nz = 40, D = 6, mat, topMat, top = true, uv = .22, caps = 'lr', nd = 1 }) {
      super(); Object.assign(this, { ns, nz, D, uvk: uv, nd });
      const grid = (a, b, m, name) => {
        const g = new T.BufferGeometry(), n = (a + 1) * (b + 1), ix = [];
        g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3));
        g.setAttribute('normal', new T.BufferAttribute(new Float32Array(n * 3), 3));
        g.setAttribute('uv', new T.BufferAttribute(new Float32Array(n * 2), 2));
        g.setAttribute('color', new T.BufferAttribute(new Float32Array(n * 3).fill(1), 3));
        for (let i = 0; i < a; i++) for (let k = 0; k < b; k++) { const p = i * (b + 1) + k; ix.push(p, p + 1, p + b + 1, p + 1, p + b + 2, p + b + 1); }
        g.setIndex(ix);
        const me = new T.Mesh(g, m); me.name = name; me.frustumCulled = false; me.castShadow = me.receiveShadow = !m.transparent; this.add(me); return me;
      };
      this.front = grid(ns, nd, mat, 'front'); this.back = grid(ns, nd, mat, 'back');
      if (top) this.top = grid(ns, nz, topMat || mat, 'top');
      if (caps.includes('l')) this.capL = grid(nz, nd, mat, 'capL');
      if (caps.includes('r')) this.capR = grid(nz, nd, mat, 'capR');
      this.o = { xt: 0, yt: 0, xb: 0, yb: 0, z: 0, u: 0, c: null, cb: null };
    }
    set(col) {
      const { ns, nz, nd, D, o, uvk } = this, W = [1, 1, 1];
      const zOf = k => -D / 2 + D * k / nz;
      const side = (me, a, get, nx, nzv, uf) => {
        if (!me) return;
        const { position: P, normal: M, uv: U, color: C } = me.geometry.attributes; let q = 0;
        for (let i = 0; i <= a; i++) {
          get(i); const c = o.c || W, cb = o.cb || c, h = Math.hypot(o.xt - o.xb, o.yt - o.yb), u = uf(i);
          for (let d = 0; d <= nd; d++, q++) {
            const f = d / nd;
            P.setXYZ(q, mix(o.xt, o.xb, f), mix(o.yt, o.yb, f), o.z); M.setXYZ(q, nx, 0, nzv);
            U.setXY(q, u * uvk, -h * f * uvk); C.setXYZ(q, mix(c[0], cb[0], f), mix(c[1], cb[1], f), mix(c[2], cb[2], f));
          }
        }
        P.needsUpdate = M.needsUpdate = U.needsUpdate = C.needsUpdate = true;
      };
      const get = (i, z) => { o.c = o.cb = null; o.z = z; col(i, z, o); };
      side(this.front, ns, i => get(i, D / 2), 0, 1, () => o.u);
      side(this.back, ns, i => get(i, -D / 2), 0, -1, () => o.u);
      side(this.capL, nz, k => get(0, zOf(k)), -1, 0, k => zOf(k));
      side(this.capR, nz, k => get(ns, zOf(k)), 1, 0, k => zOf(k));
      if (this.top) {
        const { position: P, uv: U, color: C } = this.top.geometry.attributes; let q = 0;
        for (let i = 0; i <= ns; i++) for (let k = 0; k <= nz; k++, q++) {
          const z = zOf(k); get(i, z); const c = o.ct || o.c || W;
          P.setXYZ(q, o.xt, o.yt, o.z); U.setXY(q, o.u * uvk, z * uvk); C.setXYZ(q, c[0], c[1], c[2]); o.ct = null;
        }
        P.needsUpdate = U.needsUpdate = C.needsUpdate = true;
        this.top.geometry.computeVertexNormals();
        const n = this.top.geometry.attributes.normal;     /* الوجه للأعلى دائمًا */
        for (let i = 0; i < n.count; i++) if (n.getY(i) < 0) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i));
      }
    }
  }

  /* ---------- الصهارة ---------- */
  const magmaMats = [];
  function magma(o = {}) {
    const m = new T.ShaderMaterial({
      transparent: true, side: T.DoubleSide, depthWrite: false,
      uniforms: { time: { value: 0 }, reveal: { value: 0 }, power: { value: 1 }, freq: { value: o.freq || 1.5 }, map: { value: textures().rough }, map2: { value: textures().bump } },
      vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform float time,reveal,power,freq;uniform sampler2D map,map2;varying vec2 vUv;
        void main(){
          vec2 p=vec2(vUv.x*.22,vUv.y*freq-time*.05);
          float n=texture2D(map,p+texture2D(map,p*.7+time*.004).r*.12).r;
          float e=1.-abs(vUv.x*2.-1.);
          float edge=smoothstep(0.,.22,e+(n-.5)*.18);
          float a=edge*smoothstep(0.,.05,reveal-vUv.y+(n-.5)*.05);
          vec3 c=mix(vec3(.55,.03,.0),vec3(1.25,.2,.015),smoothstep(.05,.6,e*.75+n*.35));
          c=mix(c,vec3(1.9,.72,.09),smoothstep(.7,1.2,e*.55+n*.62));
          gl_FragColor=vec4(c*power,a);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    });
    magmaMats.push(m); return m;
  }
  /* شريط صهارة: نقاط [x, y, نصف العرض] من الأسفل إلى الأعلى، على وجه المقطع */
  function ribbon(pts, z, mat, seg = 90, across = 12) {
    const cv = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(p[0], p[1], p[2])), false, 'centripetal');
    const P = [], U = [], I = [];
    for (let i = 0; i <= seg; i++) {
      const c = cv.getPoint(i / seg), t = cv.getTangent(i / seg), L = Math.hypot(t.x, t.y) || 1, nx = t.y / L, ny = -t.x / L, w = Math.max(.01, c.z);
      for (let k = 0; k <= across; k++) {
        const a = k / across * 2 - 1;
        P.push(c.x + nx * a * w, c.y + ny * a * w, z + .02 + Math.sqrt(1 - a * a) * Math.min(w, .4) * .3); U.push(k / across, i / seg);
      }
    }
    for (let i = 0; i < seg; i++) for (let k = 0; k < across; k++) { const p = i * (across + 1) + k; I.push(p, p + 1, p + across + 1, p + 1, p + across + 2, p + across + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I);
    const m = new T.Mesh(g, mat); m.renderOrder = 3; return m;
  }

  /* ---------- أسهم الحركة ---------- */
  function arrow(len, color = 0xffc107, w = .34) {
    const s = new T.Shape(), h = w * 1.9, n = len - h * 1.05;
    s.moveTo(0, -w / 2); s.lineTo(n, -w / 2); s.lineTo(n, -h / 1.9); s.lineTo(len, 0); s.lineTo(n, h / 1.9); s.lineTo(n, w / 2); s.lineTo(0, w / 2); s.closePath();
    const g = new T.ExtrudeGeometry(s, { depth: .1, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, bevelSegments: 2 }); g.translate(-len / 2, 0, -.05);
    const m = new T.Mesh(g, new T.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: .3, roughness: .45, transparent: true }));
    m.castShadow = true; m.renderOrder = 8; return m;
  }
  /* سهم ينساب على محور الحركة ثم يعود */
  class Flow extends T.Group {
    constructor({ at, dir, len = 1.5, travel = 1.3, flat = true, color, w, phase = 0 }) {
      super(); this.at = new T.Vector3(...at); this.dir = new T.Vector3(...dir).normalize(); this.travel = travel; this.phase = phase;
      this.items = [.25].map(p => {
        const a = arrow(len, color, w), x = this.dir;
        const n = flat ? new T.Vector3(0, 1, 0) : new T.Vector3(0, 0, 1), y = new T.Vector3().crossVectors(n, x).normalize();
        a.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, n)); a.userData.p = p; this.add(a); return a;
      });
    }
    update(sec, level = 1) {
      this.visible = level > .02;
      for (const a of this.items) {
        const f = (sec * .3 + a.userData.p + this.phase) % 1;
        a.position.copy(this.at).addScaledVector(this.dir, (f - .5) * this.travel);
        a.material.opacity = level * smooth(0, .12, f) * (1 - smooth(.86, 1, f)); a.castShadow = a.material.opacity > .5;
      }
    }
  }

  /* ---------- دخان هادئ ---------- */
  class Smoke extends T.Group {
    constructor(at, n = 14, size = 1) {
      super(); this.at = at; this.size = size;
      for (let i = 0; i < n; i++) {
        const s = new T.Sprite(new T.SpriteMaterial({ map: textures().puff, color: 0xd9d4cc, transparent: true, depthWrite: false })); s.renderOrder = 5; this.add(s);
      }
    }
    update(sec, level, y) {
      this.visible = level > .02; const n = this.children.length;
      this.children.forEach((s, i) => {
        const f = (sec * .11 + i / n) % 1, w = Math.sin(i * 7.3);
        s.position.set(this.at[0] + f * f * 1.3 + w * .1 * f, y + f * 1.7 * this.size, this.at[1] + Math.cos(i * 4.1) * .12 * f - f * .3);
        s.scale.setScalar((.18 + f * .95) * this.size); s.material.opacity = level * .5 * smooth(0, .12, f) * (1 - smooth(.35, 1, f)); s.material.rotation = w * 3 + f;
      });
    }
  }
  /* نقطة متوهجة (بؤرة) */
  function glow(color, size) {
    const g = new T.Group(), a = new T.Mesh(new T.SphereGeometry(size, 20, 14), new T.MeshBasicMaterial({ color, transparent: true })),
      h = new T.Sprite(new T.SpriteMaterial({ map: textures().puff, color, transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
    h.scale.setScalar(size * 7); g.add(a, h);
    g.level = k => { g.visible = k > .02; a.material.opacity = k; h.material.opacity = k * .8; }; return g;
  }
  /* كتلة الوشاح اللدن: نفسها في المجسمات الثلاثة */
  function hotBlock(topY, z = 6) {
    const m = rock('hot', { emissive: 0xa8461c, emissiveIntensity: .2, roughness: 1 });
    m.emissiveMap = textures().hot;
    const L = new Layer({ ns: 60, nz: 10, D: z - .06, mat: m, uv: .16, nd: 6 });
    const c = [.78, .7, .66], cb = [1.25, 1.12, .95];
    L.set((i, zz, o) => { o.xt = o.xb = -6.98 + 13.96 * i / 60; o.yt = typeof topY === 'function' ? topY(o.xt) : topY; o.yb = -5.9; o.u = o.xt; o.c = c; o.cb = cb; });
    L.traverse(q => { q.castShadow = false; });
    return L;
  }
  const landColor = (() => {
    const S = [[-1.6, .42, .44, .42], [-.25, .62, .56, .42], [.04, .83, .72, .5], [.2, .5, .52, .27], [.6, .36, .43, .2], [1.0, .45, .38, .27], [1.5, .46, .42, .38], [1.95, .62, .6, .58], [2.15, 1.15, 1.17, 1.2]];
    return h => {
      if (h <= S[0][0]) return S[0].slice(1);
      for (let i = 1; i < S.length; i++) if (h < S[i][0]) { const k = (h - S[i - 1][0]) / (S[i][0] - S[i - 1][0]); return [1, 2, 3].map(c => mix(S[i - 1][c], S[i][c], k)); }
      return S[S.length - 1].slice(1);
    };
  })();

  return { clamp, smooth, mix, gauss, rnd, N, soft, ridge, grain, sample, textures, rock, water, Layer, magma, magmaMats, ribbon, arrow, Flow, Smoke, glow, hotBlock, landColor };
})();
window.Parts = {};

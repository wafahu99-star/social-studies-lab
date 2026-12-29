/* التحكم والواجهة. مدة كل حركة 48 ثانية عند السرعة العادية، مقسمة إلى أربع خطوات متساوية. */
{
  const $ = i => document.getElementById(i), DUR = 48, ORDER = ['convergent', 'divergent', 'transform'], made = {};
  const q = new URLSearchParams(location.search), still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  let key, part, t = 0, play = false, speed = 1, step = -1, labels = true, sea = true, stops = false, need = true, last = 0;
  const digits = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]).replace('.', '٫');

  function setPlay(on) {
    if (on && t >= 1) t = 0; play = on; document.body.classList.toggle('playing', on);
    $('play').setAttribute('aria-label', on ? 'إيقاف مؤقت' : 'تشغيل'); $('playText').textContent = on ? 'إيقاف' : t >= 1 ? 'تشغيل من البداية' : 'تشغيل'; need = true;
  }
  function seek(v) { t = Math.min(1, Math.max(0, v)); need = true; ui(); }
  function ui() {
    const s = Math.min(3, Math.floor(t * 4 + 1e-6)); $('time').value = Math.round(t * 1000); $('time').style.setProperty('--p', t * 100 + '%');
    if (s !== step) {
      step = s; const [h, p] = part.steps[s]; $('stepNo').textContent = `الخطوة ${digits(s + 1)} من ٤`; $('stepTitle').textContent = h; $('stepText').textContent = p;
      $('time').setAttribute('aria-valuetext', h); [...$('steps').children].forEach((b, i) => b.setAttribute('aria-current', i === s ? 'step' : 'false')); closeDef();
      const c = $('caption'); c.classList.remove('in'); void c.offsetWidth; c.classList.add('in');
    }
  }
  function open(k, auto = true) {
    key = k; part = made[k] = made[k] || Parts[k](); if (part.water) part.water.visible = sea; Stage.show(part); step = -1; t = 0;
    ORDER.forEach(o => $('tab-' + o).setAttribute('aria-pressed', o === k)); $('water').hidden = !part.water;
    $('steps').replaceChildren(...part.steps.map(([h], i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = h; b.dataset.n = digits(i + 1); b.addEventListener('click', () => { seek(i / 4 + .0001); if (!play && !still) setPlay(true); }); return b; }));
    $('facts').replaceChildren(...part.facts.flatMap(([a, b], i) => { const x = document.createElement('dt'), y = document.createElement('dd'); x.textContent = a; y.textContent = b; if (i === 3) { const e = document.createElement('small'); e.textContent = 'إثرائي'; x.append(' ', e); } return [x, y]; }));
    part.update(0, 0); Stage.view('home', true); ui(); setPlay(auto && !still);
  }
  function closeDef() { $('def').hidden = true; }
  function pick(l) { $('defT').textContent = l.t; $('defP').textContent = l.d; $('def').hidden = false; }

  function draw(sec) { part.update(t, sec); }
  function loop(now) {
    const dt = Math.min(.1, (now - last) / 1000 || 0); last = now;
    if (play) {
      const was = Math.floor(t * 4 + 1e-6); t += dt * speed / DUR; const at = Math.floor(t * 4 + 1e-6);
      if (stops && at > was && at < 4) { t = at / 4 - .0005; setPlay(false); hold = at; }
      if (t >= 1) { t = 1; setPlay(false); } need = true; ui();
    }
    const n = need; if (need) { draw(t * DUR); need = false; } Stage.frame(t, dt, labels, n); requestAnimationFrame(loop);
  }
  let hold = 0;
  const toggle = () => { if (!play && hold) { seek(hold / 4 + .0001); } hold = 0; setPlay(!play); };
  const restart = () => { hold = 0; seek(0); setPlay(true); };

  /* ملء الشاشة، مع بديل للأجهزة التي لا تدعمه مثل آيفون */
  const el = document.documentElement, isFull = () => document.fullscreenElement || document.webkitFullscreenElement;
  const board = on => { document.body.classList.toggle('board', on); $('full').setAttribute('aria-pressed', on); $('fullText').textContent = on ? 'إنهاء ملء الشاشة' : 'ملء الشاشة'; setTimeout(Stage.remeasure, 60); };
  function full() {
    if (document.body.classList.contains('board')) { if (isFull()) (document.exitFullscreen || document.webkitExitFullscreen).call(document); board(false); return; }
    board(true); const f = el.requestFullscreen || el.webkitRequestFullscreen; if (f) try { const p = f.call(el); if (p && p.catch) p.catch(() => {}); } catch (e) { /* يبقى العرض موسعًا داخل الصفحة */ }
  }
  for (const e of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(e, () => { if (!isFull()) board(false); });

  const press = (id, get, set) => $(id).addEventListener('click', () => { const v = !get(); set(v); $(id).setAttribute('aria-pressed', v); });
  function boot() {
    try { Stage.init($('stage'), $('labels'), pick); } catch (e) { $('load').textContent = 'هذا الجهاز لا يدعم العرض ثلاثي الأبعاد (WebGL). جرّبي متصفح Chrome أو Edge محدّثًا.'; return; }
    ORDER.forEach(o => $('tab-' + o).addEventListener('click', () => { hold = 0; open(o); }));
    $('play').addEventListener('click', toggle); $('again').addEventListener('click', restart); $('full').addEventListener('click', full);
    $('time').addEventListener('input', e => { hold = 0; setPlay(false); seek(e.target.value / 1000); });
    $('speed').addEventListener('input', e => { speed = +e.target.value; $('speedOut').textContent = digits(speed) + '×'; });
    $('in').addEventListener('click', () => Stage.zoom(.8)); $('out').addEventListener('click', () => Stage.zoom(1.25));
    for (const v of ['home', 'front', 'top']) $('v-' + v).addEventListener('click', () => Stage.view(v));
    press('tags', () => labels, v => { labels = v; Stage.touch(); }); press('water', () => sea, v => { sea = v; if (part.water) part.water.visible = v; Stage.touch(); }); press('stops', () => stops, v => { stops = v; });
    $('defX').addEventListener('click', closeDef);
    addEventListener('keydown', e => {
      if (e.ctrlKey || e.metaKey || e.altKey) return; const inp = /INPUT/.test(e.target.tagName), btn = e.target.tagName === 'BUTTON';
      if (e.code === 'Space' && !btn) { e.preventDefault(); toggle(); } else if (e.key === 'Escape') { closeDef(); if (document.body.classList.contains('board') && !isFull()) board(false); }
      else if (inp) return; else if (/^[1-3]$/.test(e.key)) open(ORDER[e.key - 1]); else if (e.code === 'KeyR') restart(); else if (e.code === 'KeyF') full();
      else if (e.code === 'KeyH') { document.body.classList.toggle('clean'); } else if (e.key === 'ArrowLeft') Stage.orbit(.25); else if (e.key === 'ArrowRight') Stage.orbit(-.25); else if (e.key === '+' || e.key === '=') Stage.zoom(.8); else if (e.key === '-') Stage.zoom(1.25);
    });
    if (q.get('clean')) document.body.classList.add('clean');
    open(ORDER.includes(q.get('scene')) ? q.get('scene') : 'convergent', q.get('auto') !== '0'); $('load').remove(); requestAnimationFrame(loop);
    if (document.fonts) document.fonts.ready.then(Stage.remeasure);
    /* واجهة للتحويل إلى فيديو: الزمن وحده يحدد الصورة */
    window.Tectonics = { duration: DUR, scenes: ORDER, open: k => open(k, false), play: () => setPlay(true), pause: () => setPlay(false), view: v => Stage.view(v, true), seek: s => { setPlay(false); seek(s / DUR); draw(s); need = false; Stage.frame(t, 0, labels, true); }, state: () => ({ key, t, play, speed, step, labels, sea, stops }) };
    if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
  }
  requestAnimationFrame(() => setTimeout(boot, 30));
}

const $ = id => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
let grade = 0;

function card(item, section) {
  const n = el(item.type === 'video' ? 'button' : 'a', { className: 'card' },
    el('img', { src: item.image, alt: '', loading: 'lazy' }),
    el('div', {}, el('span', { className: 'g', textContent: item.grade.length === 3 && item.grade.every(g => g < 4) ? 'المرحلة المتوسطة' : item.grade.map(g => GRADES[g]).join('، ') }),
      el('h3', { textContent: item.title }), el('p', { textContent: item.lesson }), el('b', { textContent: section.action })));
  if (item.type === 'video') n.onclick = () => play(item); else n.href = item.link;
  return n;
}

function render() {
  $('sections').replaceChildren(); $('nav').replaceChildren(); let shown = 0;
  for (const s of SECTIONS) {
    const all = CONTENT.filter(i => i.type === s.type);
    const list = all.filter(i => !grade || i.grade.includes(grade));
    if (all.length) $('nav').append(el('a', { href: '#' + s.id, textContent: s.title, onclick: () => { if (!list.length) { grade = 0; render(); } } }));
    if (!list.length) continue;
    shown += list.length;
    const grid = el('div', { className: 'grid' }, ...list.map(i => card(i, s)));
    const sec = el('section', { id: s.id, className: (s.cover ? 'has ' : '') + (list.length === 1 ? 'one' : '') });
    if (s.cover) sec.append(el('h2', { className: 'sr', textContent: s.title }), el('img', { className: 'cover', src: s.cover, alt: '' }));
    else sec.append(el('h2', { textContent: s.title }));
    sec.append(grid); $('sections').append(sec);
  }
  $('none').hidden = shown > 0;
  for (const b of $('filter').querySelectorAll('button')) b.setAttribute('aria-pressed', +b.dataset.g === grade);
}

function play(item) { $('vt').textContent = item.title; $('v').src = item.link; $('player').showModal(); $('v').play().catch(() => {}); }
$('vx').onclick = () => $('player').close();
$('player').onclick = e => { if (e.target === $('player')) $('player').close(); };
$('player').addEventListener('close', () => { $('v').pause(); $('v').removeAttribute('src'); $('v').load(); });
for (const h of document.querySelectorAll('.hot')) h.addEventListener('click', () => { if (grade) { grade = 0; render(); } });

$('filter').append(el('span', { textContent: 'اختاري صفك:' }));
for (const g of [0, ...Object.keys(GRADES).map(Number).filter(g => CONTENT.some(i => i.grade.includes(g)))]) {
  const b = el('button', { textContent: g ? GRADES[g] : 'الكل', onclick: () => { grade = g; render(); } }); b.dataset.g = g; $('filter').append(b);
}
render();

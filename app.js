(() => {
const L = window.LESSON, id = 'lesson-' + String(L.number).padStart(2, '0'), KEY = 'learnWithAI.v1';
let store = {}; try { store = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {}
const mine = store[id] = Object.assign({ at: 0, tasks: {}, done: false }, store[id]);
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch {} };
const screens = [{ type: 'intro', ...L.intro }, ...L.steps.map(s => ({ type: 'step', ...s })),
  ...(L.builder ? [{ type: 'builder', ...L.builder }] : []), { type: 'summary', ...L.summary },
  ...(window.SIMS && SIMS[L.number] ? [{ type: 'sim', title: 'מתרגלים בסימולטור' }] : []),
  { type: 'practice', ...L.practice }, { type: 'quiz', title: 'בודקים מה זכרנו' }];
const $ = s => document.querySelector(s), main = $('main');
let at = location.hash === '#quiz' ? screens.length - 1 : Math.min(mine.at, screens.length - 1);
const SCORES = 'learnWithAI.scores', IDS = COURSE.lessons.map((_, i) => i + 1);
const li = a => a.map(t => `<li>${t}</li>`).join(''), pct = (v, t) => (v / t * 100).toFixed(2) + '%';
const CREDIT = '<footer class="credit">פותח על ידי הדר בן שוע, למידה במרחב הדיגיטלי</footer>';

function shot(s, still) {
  if (s.live && !still) return '<div id="live"></div>';
  if (s.art) return `<div>${s.art}</div>`;
  const marks = s.marks.map(m => `<span class="mark ${m.kind || ''} ${m.pos || ''}" style="left:${pct(m.x, s.w)};top:${pct(m.y, s.h)};width:${pct(m.w, s.w)};height:${pct(m.h, s.h)}"><b>${m.n}</b></span>`).join('');
  const legend = s.marks.map(m => `<li><span class="dot ${m.kind || ''}">${m.n}</span>${m.label}</li>`).join('');
  return `<figure class="shot"><div class="scroll" dir="ltr"><div class="frame"${s.max ? ` style="max-width:${s.max}px;margin:auto"` : ''}><img src="img/${id}/${s.img}.png" width="${s.w}" height="${s.h}" alt="${s.alt.replace(/"/g, '&quot;')}">${marks}</div></div><button class="btn zoom">הגדלת התמונה</button><ul class="legend">${legend}</ul></figure>`;
}
/* מסך חי, ומעבר לתמונה הרגילה ובחזרה (live.js) */
function live(s) {
  const root = $('#live'); if (!root) return;
  const still = el => {
    el.innerHTML = '<button class="btn again">להדגמה החיה</button>' + shot(s, true); tidy();
    el.firstElementChild.onclick = () => { LIVE.mount(el, s, id, still); el.querySelector('.start').focus({ preventScroll: true }); };
    el.firstElementChild.focus({ preventScroll: true });
  };
  LIVE.mount(root, s, id, still);
}
const body = {
  intro: s => s.html + '<p class="box touch"><b>לומדים בטלפון או בטאבלט?</b> הצילומים צולמו במחשב. אצלכם כפתורים יכולים להופיע במקום אחר.</p>',
  sim: () => '<div id="sim"></div>',
  step: s => s.html + (/Ctrl/.test(s.html) ? '<p class="box touch"><b>בטלפון ובטאבלט:</b> במקום <bdi>Ctrl</bdi>, לוחצים לחיצה ארוכה ובוחרים "העתקה" או "הדבקה".</p>' : '') + (s.copy ? `<p class="prompt" id="copytext">${s.copy}</p><p><button class="btn" data-copy>${s.copyLabel || 'העתקת הבקשה'}</button></p>` : '') + (s.tip ? `<p class="box"><b>טיפ:</b> ${s.tip}</p>` : '') + (s.warn ? `<p class="box free"><b>שימו לב:</b> ${s.warn}</p>` : ''),
  builder: s => s.html + s.fields.map(f => `<div class="field"><label for="f-${f.id}">${f.label}</label>${f.options ? `<select id="f-${f.id}">${f.options.map((o, i) => `<option value="${i}">${o[0]}</option>`).join('')}</select>` : `<input id="f-${f.id}" maxlength="120" autocomplete="off" placeholder="${f.placeholder}">`}</div>`).join('') + '<h2>הבקשה שלכם</h2><p class="prompt" id="copytext" aria-live="polite"></p><p><button class="btn main" data-copy>העתקת הבקשה</button></p>',
  summary: s => `<ul>${li(s.items)}</ul>`,
  practice: s => `<p>${s.lead}</p>` + s.tasks.map((t, i) => `<label class="task"><input type="checkbox" data-t="${i}" ${mine.tasks[i] ? 'checked' : ''}><span>${t}</span></label>`).join('') + '<h2 style="margin-top:28px">נתקעתם?</h2>' + s.stuck.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join(''),
  quiz: () => L.quiz.map((q, i) => `<fieldset data-q="${i}"><legend>${i + 1}. ${q.q}</legend>${q.o.map((o, j) => `<button class="opt" data-o="${j}">${o}</button>`).join('')}<p class="fb" role="status"></p></fieldset>`).join('') + '<div id="end" role="status"></div>' + nextLesson()
};
function nextLesson() {
  const n = L.number + 1, next = COURSE.lessons[n - 1], back = '<a class="btn" href="index.html">כל השיעורים</a>';
  if (!next) return '<div class="onward"><a class="btn main" href="certificate.html">לתעודת הסיום</a><a class="btn" href="index.html">חזרה לדף הקורס</a></div>';
  return `<div class="onward">${n <= COURSE.READY ? `<a class="btn main" href="${COURSE.file(n)}.html">מעבר לשיעור הבא: ${next[0]}</a>` : `<p class="note">השיעור הבא: ${next[0]}. בקרוב.</p>`}${back}</div>`;
}
function compose() {
  const topic = $('#f-topic').value.trim() || L.builder.fields.find(f => f.id === 'topic').placeholder;
  const parts = L.builder.fields.filter(f => f.options).map(f => f.options[$('#f-' + f.id).value][1]);
  $('#copytext').textContent = `אני רוצה ללמוד על: ${topic}. ` + parts.join(' ');
}
function show(n, focus = true) {
  at = n; mine.at = n; save();
  const s = screens[n], text = `<div class="text"><h1 tabindex="-1">${s.title}</h1>${n ? '' : `<p>${L.goal}</p>`}${body[s.type](s)}</div>`;
  main.innerHTML = `<p class="count">מסך ${n + 1} מתוך ${screens.length}</p><div class="bar"><i style="width:${(n + 1) / screens.length * 100}%"></i></div><div class="step ${s.type === 'step' ? '' : s.type === 'sim' ? 'plain wide' : 'plain'}">${text}${s.type === 'step' ? shot(s) : ''}</div>${!n || n === screens.length - 1 ? CREDIT : ''}`;
  $('#prev').disabled = !n; $('#next').hidden = n === screens.length - 1;
  if (s.type === 'builder') compose();
  if (s.type === 'sim') makeSim($('#sim'), SIMS[L.number], () => { mine.sim = true; save(); });
  if (window.LIVE) LIVE.stop();
  live(s); tidy(); scrollTo(0, 0); if (focus) $('h1').focus({ preventScroll: true });
}
/* מספרי הסימון: אם מספר נחתך בקצה התמונה או עולה על מספר אחר (מסך צר), מוצאים לו צד אחר */
function tidy() {
  const fr = $('.frame'); if (!fr) return;
  const F = fr.getBoundingClientRect(), POS = ['below', 'above', 'left', 'in', 'corner'], put = [];
  for (const m of [...fr.querySelectorAll('.mark')].sort((a, b) => a.offsetTop - b.offsetTop)) {
    const b = m.firstElementChild, own = m.dataset.pos = m.dataset.pos ?? (POS.find(p => m.classList.contains(p)) || '');
    b.style.translate = '';
    const at = p => { m.classList.remove(...POS); if (p) m.classList.add(p); return b.getBoundingClientRect(); };
    const free = r => put.every(o => r.right <= o.left + 2 || r.left >= o.right - 2 || r.bottom <= o.top + 2 || r.top >= o.bottom - 2);
    const inside = r => r.left >= F.left - 1 && r.right <= F.right + 1 && r.top >= F.top - 1 && r.bottom <= F.bottom + 1;
    /* max: כמה מותר להזיז את המספר פנימה כדי שלא ייחתך */
    const place = (p, max) => {
      b.style.translate = ''; const r = at(p);
      const dx = Math.max(F.left + 1 - r.left, 0) + Math.min(F.right - 1 - r.right, 0), dy = Math.max(F.top + 1 - r.top, 0) + Math.min(F.bottom - 1 - r.bottom, 0);
      if (Math.abs(dx) + Math.abs(dy) > max) return false;
      if (!inside(r)) b.style.translate = `${dx}px ${dy}px`;
      return free(b.getBoundingClientRect());
    };
    const all = [own, '', 'left', 'above', 'below', 'corner', 'in'];
    if (!all.some(p => place(p, 10)) && !all.some(p => place(p, 99))) { b.style.translate = ''; at(own); }
    put.push(b.getBoundingClientRect());
  }
}
addEventListener('resize', tidy);
async function copy(btn) {
  const p = $('#copytext'), label = btn.dataset.label = btn.dataset.label || btn.textContent;
  try { await navigator.clipboard.writeText(p.textContent); btn.textContent = '✓ הועתק'; }
  catch { getSelection().selectAllChildren(p); btn.textContent = document.execCommand('copy') ? '✓ הועתק' : 'הטקסט סומן. העתיקו אותו'; }
  setTimeout(() => { btn.textContent = label; }, 2500);
}
main.addEventListener('click', e => {
  if (e.target.matches('[data-copy]')) return copy(e.target);
  if (e.target.matches('.zoom')) {
    const f = e.target.closest('.shot'), big = f.classList.toggle('big'), sc = f.querySelector('.scroll');
    e.target.textContent = big ? 'הקטנת התמונה' : 'הגדלת התמונה';
    tidy(); sc.scrollLeft = big ? sc.scrollWidth : 0;
    return;
  }
  if (e.target.id === 'redo') return show(at);
  const o = e.target.closest('.opt'); if (!o) return;
  const f = o.closest('fieldset'), q = L.quiz[f.dataset.q], ok = +o.dataset.o === q.a;
  f.querySelectorAll('.opt').forEach(b => b.classList.remove('no'));
  o.classList.add(ok ? 'ok' : 'no');
  f.querySelector('.fb').innerHTML = ok ? `<b>נכון!</b> ${q.why}` : '<b>עוד לא.</b> נסו תשובה אחרת.';
  f.dataset.tries = +(f.dataset.tries || 0) + 1;
  if (ok) { f.dataset.ok = 1; f.querySelectorAll('.opt').forEach(b => b.disabled = true); }
  if (main.querySelectorAll('[data-ok]').length === L.quiz.length) {
    mine.done = true; save();
    const now = CERT.percent([...main.querySelectorAll('[data-ok]')].map(x => CERT.points(+x.dataset.tries))), best = CERT.put(SCORES, IDS, L.number, now);
    $('#end').innerHTML = '<h2>כל הכבוד, סיימתם את השיעור!</h2><p>' + L.done + '</p>' + `<p><b>הציון בשאלות: ${now}.</b> ${now < CERT.PASS ? 'אפשר לענות שוב מיד, כמה פעמים שתרצו.' : 'הציון נשמר לתעודת הסיום.'}${best > now ? ` לתעודה נחשב הציון הגבוה שלכם, ${best}.` : ''}</p>${now < CERT.PASS ? '<p><button class="btn" id="redo">לענות שוב על השאלות</button></p>' : ''}`;
  }
});
main.addEventListener('input', e => { if (e.target.id.startsWith('f-')) compose(); });
main.addEventListener('change', e => { if (e.target.dataset.t) { mine.tasks[e.target.dataset.t] = e.target.checked; save(); } });
$('#prev').onclick = () => show(at - 1); $('#next').onclick = () => show(at + 1);
const menu = $('dialog');
$('#menu').onclick = () => {
  $('#screens').innerHTML = screens.map((s, i) => `<button class="opt" data-go="${i}" ${i === at ? 'aria-current="true"' : ''}>${i + 1}. ${s.title}</button>`).join('');
  menu.showModal();
};
menu.addEventListener('click', e => { if (e.target.dataset.go) { menu.close(); show(+e.target.dataset.go); } });
document.querySelector('.top').insertAdjacentHTML('beforeend', '<img class="logo" src="img/logo.png" width="424" height="126" alt="Hadar Ben Shoa, מעצבים במרחב הדיגיטלי">');
$('#lesson').textContent = `שיעור ${L.number}: ${L.title}`;
show(at, false);
})();

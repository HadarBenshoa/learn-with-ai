/* סימולטור: ממשק דמה שמגיב, משימות שנבדקות לבד. התוכן של כל שיעור ב-sims.js */
(() => {
const E = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const has = v => !!String(v || '').trim();
const inp = (k, ph, S, x = '') => `<textarea data-in="${k}" rows="1" dir="auto" aria-label="${E(ph)}" placeholder="${E(ph)}" ${x}>${E(S.d[k])}</textarea>`;
const SEND = '<span aria-hidden="true">↑</span>';

/* ---------- שיחה: משותפת לשתי האפליקציות ---------- */
function chatCore(S, C, api) {
  const reply = t => {
    const hit = (C.replies || []).find(r => (!r.on || S.expect === r.on) && (!r.mode || S.mode === r.mode) && (!r.re || r.re.test(t)) && (!r.not || !r.not.test(t)));
    S.busy = true; api.draw();
    setTimeout(() => {
      S.busy = false;
      const a = hit ? (typeof hit.a === 'function' ? hit.a(S, t) : hit.a) : C.fallback || '<p>בסימולטור הזה יש תשובות מוכנות רק לתרגיל. נסו את הנוסח שבמשימה.</p>';
      S.msgs.push({ html: a, i: S.msgs.length });
      if (hit) { if (hit.ev) S.ev[hit.ev] = true; if (hit.next !== undefined) S.expect = hit.next; if (hit.say) api.say(typeof hit.say === 'function' ? hit.say(S, t) : hit.say, hit.bad ? 'bad' : ''); }
      else api.say('ההודעה נשלחה, אבל היא לא מתאימה למשימה. בדקו מה חסר בנוסח.', 'bad');
      api.step(); api.bottom();
    }, 650);
  };
  return {
    log: () => S.msgs.map((m, i) => m.me != null
      ? (S.edit === i ? `<div class="sm-edit">${inp('edit', 'עריכת הבקשה', S, 'data-enter="update"')}<button data-a="update" data-need="edit">עדכון</button><button data-a="editoff">ביטול</button></div>`
        : `<div class="sm-me"><p>${E(m.me)}</p>${C.edit && i === S.msgs.findLastIndex(x => x.me != null) ? '<button data-a="edit" aria-label="עריכת הבקשה" title="עריכה">✎</button>' : ''}</div>`)
      : `<div class="sm-ai">${m.html}</div>`).join('') + (S.busy ? '<div class="sm-ai sm-wait">רגע, חושב…</div>' : ''),
    send(text) {
      const t = (text ?? S.d.msg ?? '').trim();
      if (S.busy) return; if (!t) return api.say('התיבה ריקה. כתבו משהו, ואז שלחו.', 'bad');
      const stop = C.guard && C.guard(t, S); if (stop) return api.say(stop, 'bad');
      if (text == null) S.d.msg = '';
      S.menu = null; S.edit = null; S.msgs.push({ me: t }); reply(t); api.bottom();
    },
    edit() { const i = S.msgs.findLastIndex(x => x.me != null); S.edit = i; S.d.edit = S.msgs[i].me; api.focus('edit'); },
    editoff() { S.edit = null; },
    update() {
      const t = (S.d.edit || '').trim(), old = S.msgs[S.edit]; if (!t || S.busy) return;
      if (t === old.me) return api.say('הטקסט לא השתנה. תקנו משהו, ואז לחצו על עדכון.', 'bad');
      S.msgs.length = S.edit; S.edit = null; S.ev.edited = t; S.msgs.push({ me: t }); reply(t);
    }
  };
}

/* ---------- אפליקציית צ'אט: Gemini, ChatGPT, Perplexity, Claude ---------- */
const SKIN = {
  plain: { name: 'צ\'אט AI', ph: 'כתבו כאן', hi: 'במה אפשר לעזור?' },
  gemini: { name: 'Gemini', ph: 'רוצה לקבל עזרה מ-Gemini?', hi: 'במה אפשר לעזור?', temp: 'שיחה זמנית', plus: 1 },
  chatgpt: { name: 'ChatGPT', ph: 'Ask ChatGPT', hi: 'What can I help with?', plus: 1 },
  perplexity: { name: 'Perplexity', ph: 'שאלו כל דבר', hi: 'מה תרצו לדעת?', plus: 0 },
  claude: { name: 'Claude', ph: 'How can I help you today?', hi: 'How can I help you today?', temp: 'שיחה אנונימית' }
};
function Chat(S, C, api) {
  const K = SKIN[C.skin], core = chatCore(S, C, api); S.msgs = S.msgs || [];
  const typed = () => (S.d.msg || '').trim().toLowerCase();
  const item = (a, t, i = '') => `<button data-a="${a}">${i ? `<i aria-hidden="true">${i}</i>` : ''}${t}</button>`;
  function menu() {
    if (C.skin === 'claude') return /^\/[a-z]*$/.test(typed()) && 'learn'.startsWith(typed().slice(1)) ? `<div class="sm-menu">${item('mode:learn', 'learn', '◆')}</div>` : '';
    if (S.menu == null) return '';
    if (C.skin === 'gemini') return `<div class="sm-menu">${item('file', 'העלאת קבצים', '📎')}${item('more', 'כלים נוספים ‹', '⚒')}${S.menu === 'more' ? `<div class="sm-sub">${item('nope', 'יצירת תמונה', '▣')}${item('mode:למידה', 'למידה מותאמת אישית', '🎓')}</div>` : ''}</div>`;
    const all = [['nope', 'Add photos & files', '📎'], ['nope', 'Create image', '▣'], ['nope', 'Web search', '⌕']], q = typed();
    const hits = q ? [['mode:Study', 'Study', '📖'], ...all].filter(x => x[1].toLowerCase().includes(q)) : all;
    return `<div class="sm-menu" dir="ltr">${hits.map(h => item(...h)).join('') || '<p>No results</p>'}</div>`;
  }
  const act = {
    ...core, send() { core.send(); },
    plus() { S.menu = S.menu == null ? 'main' : null; if (S.menu && C.skin === 'chatgpt') { api.focus('msg'); api.say('התפריט נפתח. עכשיו מקלידים study.'); } },
    more() { S.menu = S.menu === 'more' ? 'main' : 'more'; },
    nope() { api.say('זה כפתור אחר. חפשו את הכפתור שכתוב במשימה.', 'bad'); },
    mode(m) { S.mode = m; S.menu = null; if (C.skin !== 'gemini') S.d.msg = ''; S.ev.mode = true; api.focus('msg'); },
    modeoff() { S.mode = null; S.ev.modeoff = true; },
    file() { S.menu = null; S.modal = 'file'; },
    pickfile(n) { S.modal = null; S.file = n; S.ev.file = n; api.focus('msg'); },
    close() { S.modal = null; },
    temp() { S.temp = !S.temp; if (S.temp) S.ev.temp = true; },
    kind(k) { S.kind = k; },
    back() { if (S.mode && !S.d.msg) act.modeoff(); },
    draft() { S.d.msg = C.draft; S.ev.draft = true; api.focus('msg'); },
    link() { S.ev.link = true; },
    popoff() { S.pop = null; }, peek(id) { S.pop = id; S.ev['peek' + id] = true; },
    list() { S.list = !S.list; S.pop = null; },
    src(id) { S.src = id; S.ev['src'] = id; const s = C.web[id]; api.say(s.say, s.good ? '' : 'bad'); if (s.good) S.ev.goodsrc = true; },
    srcoff() { S.src = null; if (S.ev.goodsrc) S.list = false; },
    line(i) { const ok = C.web[S.src].lines[i][1]; S.hit = i; if (ok) S.ev.line = true; api.say(ok || 'המשפט הזה לא אומר כמה שעות לפני השינה. חפשו משפט אחר.', ok ? '' : 'bad'); }
  };
  return {
    act, live: ['msg'], back: act.back,
    view() {
      if (S.src != null) { const s = C.web[S.src]; return `<div class="sm-page"><button data-a="srcoff">חזרה ל-Perplexity</button><small dir="ltr">${s.url}</small><h3>${s.title}</h3><p>${s.by}</p>${s.lines.map((l, i) => `<button class="sm-line ${S.hit === i ? (l[1] ? 'ok' : 'no') : ''}" data-a="line:${i}">${l[0]}</button>`).join('')}</div>`; }
      const chip = S.mode ? `<button class="sm-chip" data-a="modeoff" aria-label="כיבוי ${E(S.mode)}">${E(S.mode)} <span aria-hidden="true">×</span></button>` : '';
      const kinds = C.skin === 'perplexity' ? `<span class="sm-kinds">${['חיפוש', 'Computer'].map(k => `<button data-a="kind:${k}" aria-pressed="${S.kind === k}">${k}</button>`).join('')}</span>` : '';
      return `<div class="sm-head"><b dir="ltr">${K.name}</b>${K.temp ? `<button data-a="temp" aria-pressed="${!!S.temp}"><span aria-hidden="true">◌</span> ${K.temp}</button>` : ''}</div>
      ${S.temp ? `<p class="sm-note">${K.temp} פועלת. השיחה לא תופיע ברשימה.</p>` : ''}
      <div class="sm-log">${S.msgs.length || S.busy ? core.log() : `<p class="sm-hi"${/^[A-Z]/.test(K.hi) ? ' dir="ltr"' : ''}>${K.hi}</p>`}</div>
      ${S.pop ? `<div class="sm-pop in"><p><b>מי כתב:</b> ${C.web[S.pop].by}</p><p>${C.web[S.pop].title}</p><button data-a="popoff">סגירה</button></div>` : ''}
      ${S.list ? `<div class="sm-srcs"><h3>מקורות</h3>${Object.entries(C.web).map(([k, s]) => `<button data-a="src:${k}"><small dir="ltr">${s.url}</small><b>${s.title}</b><span>${s.by}</span></button>`).join('')}</div>` : ''}
      <div class="sm-dock">${menu()}<div class="sm-comp">${S.file ? `<span class="sm-chip">📎 ${E(S.file)}</span>` : ''}${chip}${K.plus ? '<button class="sm-round" data-a="plus" aria-label="פלוס">+</button>' : ''}${inp('msg', S.mode === 'למידה' ? 'מה רוצים ללמוד?' : K.ph, S, 'data-enter="send"')}${kinds}<button class="sm-round go" data-a="send" data-need="msg" aria-label="שליחה">${SEND}</button></div></div>
      ${S.modal === 'file' ? files(C.files) : ''}`;
    }
  };
}
const files = l => `<div class="sm-modal" role="dialog" aria-label="בחירת קובץ"><div><button class="sm-x" data-a="close" aria-label="סגירה">×</button><h3>הורדות</h3><p>בחרו קובץ:</p>${l.map(f => `<button class="sm-file" data-a="pickfile:${E(f)}"><span aria-hidden="true">📄</span> <bdi>${E(f)}</bdi></button>`).join('')}</div></div>`;

/* ---------- Gemini Notebook ---------- */
const TOOLS = [['audio', 'סקירה קולית', '♫'], ['deck', 'מצגת', '▭'], ['video', 'סקירה בווידאו', '▶'], ['map', 'מפת חשיבה', '⑂'], ['report', 'דוחות', '☰'], ['cards', 'כרטיסי עזר', '❐'], ['quiz', 'בוחן', '?'], ['info', 'אינפוגרפיקה', '▥']];
const FORM = {
  audio: { t: 'התאמה אישית של הסקירה הקולית', g: { f: ['פורמט', ['ירידה לפרטים', 'תקציר']] }, q: 'על מה מנחה ה-AI יתמקד בפרק הזה?' },
  video: { t: 'התאמה אישית של הסקירה בווידאו', g: { f: ['פורמט', ['סרטון הסבר', 'קצר']], s: ['במה הסרטון צריך להתמקד?', ['איך לשפר איכות שינה בקלות', 'איך לנהל יומן שינה אישי']] }, q: 'נושא בהתאמה אישית (לא חובה)' },
  report: { t: 'יצירת דוח', g: { f: ['פורמט', ['אינטראקטיבי', 'מסמך']], s: ['תבנית', ['יצירת תוכן משלך', 'תקציר', 'מדריך לימוד', 'פוסט בבלוג']] }, q: 'כאן צריך לתאר את הדוח שברצונך ליצור' },
  map: { t: 'מפת חשיבה', g: {}, q: 'נושא (לא חובה)' },
  cards: { t: 'כרטיסי תרגול', g: { n: ['מספר הכרטיסים', ['פחות', 'רגיל', 'יותר']], l: ['רמת הקושי', ['קלה', 'בינונית', 'קשה']] }, q: 'מה יהיה הנושא?' },
  quiz: { t: 'בוחן', g: { n: ['מספר השאלות', ['פחות', 'רגיל', 'יותר']], l: ['רמת הקושי', ['קלה', 'בינונית', 'קשה']] }, q: 'מה יהיה הנושא?' }
};
function Notebook(S, C, api) {
  const core = chatCore(S, C, api), D = C.data;
  Object.assign(S, { screen: S.screen || 'nb', name: S.name || 'נוטבוק בלי שם', src: S.src || [], msgs: S.msgs || [], outs: S.outs || [], tab: 'chat' });
  const on = () => S.src.filter(s => s.on).length, find = id => S.src.find(s => s.id === id);
  const addSrc = id => { if (!find(id)) S.src.push({ id, name: D[id].name, on: true }); S.modal = null; S.d.url = S.d.text = ''; S.ev['add_' + id] = true; S.tab = 'src'; };
  let timer;
  const act = {
    ...core, send() { if (!S.src.length) return api.say('אין עדיין מקורות. קודם מוסיפים מקור.', 'bad'); core.send(); },
    enter() { S.screen = 'home'; }, create() { S.screen = 'nb'; S.created = true; }, home() { S.screen = 'home'; S.modal = null; if (S.created) S.ev.home = true; },
    reopen() { S.screen = 'nb'; if (S.ev.home) S.ev.reopen = true; },
    rename() { S.naming = true; S.d.name = S.name === 'נוטבוק בלי שם' ? '' : S.name; api.focus('name'); },
    name() { if (!has(S.d.name)) return api.say('כתבו שם, ואז לחצו Enter.', 'bad'); S.name = S.d.name.trim(); S.naming = false; S.ev.named = true; },
    tab(t) { S.tab = t; }, close() { S.modal = null; S.menu = null; },
    addsrc() { S.modal = 'kinds'; }, kind(k) { S.modal = k; if (k !== 'file') api.focus(k); },
    pickfile(n) { if (!/sleep-diary/.test(n)) return api.say('זה לא הקובץ. חפשו את sleep-diary.', 'bad'); addSrc('pdf'); },
    addtext() { if ((S.d.text || '').trim().length < 40) return api.say('הטקסט קצר מדי. הדביקו את כל הטקסט מהמשימה.', 'bad'); addSrc('text'); },
    addurl() {
      const u = S.d.url.trim(), id = /wikipedia\.org/.test(u) ? 'wiki' : /youtu/.test(u) ? 'video' : null;
      if (!id) return api.say(/^https?:/.test(u) ? 'בסימולטור עובדות רק שתי הכתובות שבמשימות.' : 'זו לא כתובת של אתר. כתובת מתחילה ב-https.', 'bad');
      if (find(id)) return api.say('המקור הזה כבר נמצא במחברת.', 'bad'); addSrc(id);
    },
    open(id) { S.open = id; S.hl = null; S.hit = null; S.menu = null; S.tab = 'src'; S.ev['open_' + id] = true; }, list() { if (S.open) S.ev.back = true; S.open = null; },
    check(id) { const s = find(id); s.on = !s.on; if (!s.on) S.ev['off_' + id] = true; else if (S.ev['off_' + id]) S.ev['on_' + id] = true; },
    dots(id) { S.menu = S.menu === id ? null : id; },
    del(id) { if (id !== C.junk) { S.menu = null; return api.say('המקור הזה עוסק בשינה, ונצטרך אותו. איזה מקור לא קשור לנושא?', 'bad'); } S.src = S.src.filter(s => s.id !== id); S.menu = null; S.ev.del = true; },
    ren(id) { S.menu = null; S.modal = 'ren'; S.renid = id; S.d.ren = ''; api.focus('ren'); }, saveren() { find(S.renid).name = S.d.ren.trim(); S.ev['ren_' + S.renid] = true; S.modal = null; },
    peek(k) { S.pop = k; S.ev.peek = true; },
    cite(k) { const c = C.cites[k]; act.open(c.src); S.hl = c.i; S.pop = null; S.ev.cite = true; },
    line(i) { const ok = C.find && C.find(S.open, +i); S.hit = +i; if (ok) S.ev.line = true; if (C.find) api.say(ok || 'המשפט הזה מדבר על משהו אחר. חפשו את המשפט על קפה.', ok ? '' : 'bad'); },
    pin() { S.ev.pin = true; if (!S.outs.some(o => o.type === 'note')) S.outs.push({ type: 'note', name: 'פתק: תשובה ששמרתי', ready: true }); api.say('התשובה נשמרה כפתק בסטודיו.'); },
    tool(t) { if (!FORM[t] || (C.tools && !C.tools.includes(t))) return api.say('זה כפתור אחר. חפשו את הכפתור שכתוב במשימה.', 'bad'); S.modal = t; S.f = {}; S.d.topic = ''; },
    set(a) { const [k, v] = a.split('='); S.f[k] = v; },
    make() {
      const t = S.modal, bad = Object.keys(FORM[t].g).find(k => !S.f[k]);
      if (bad) return api.say('עוד לא בחרתם: ' + FORM[t].g[bad][0], 'bad');
      const f = { ...S.f, topic: S.d.topic || '' }, wrong = C.want && C.want[t] && C.want[t](f);
      const o = { type: t, f, name: C.names[t], ready: false }; S.modal = null; S.tab = 'studio'; S.outs.push(o); if (!wrong) S.ev['made_' + t] = true;
      api.say(wrong || 'היצירה התחילה. בסימולטור זה לוקח שתי שניות. באמת מחכים כמה דקות.', wrong ? 'bad' : '');
      setTimeout(() => { o.ready = true; api.step(); }, 2000);
    },
    out(i) { const o = S.outs[i]; if (!o.ready) return api.say('עוד רגע, זה עדיין בהכנה.'); if (o.type === 'note') return; S.out = o; S.ev['open_' + o.type] = true; if (o.type === 'cards') S.deck = S.deck || { i: 0, m: {} }; if (o.type === 'quiz') S.q = S.q || { i: 0, a: {} }; if (/audio|video/.test(o.type)) S.play = { t: 0, on: false, sp: 1 }; },
    studio() { S.out = null; clearInterval(timer); if (S.play) S.play.on = false; },
    play() {
      const p = S.play, L = C.script[S.out.type]; p.on = !p.on; clearInterval(timer); if (!p.on) { S.ev['pause_' + S.out.type] = true; return; }
      if (p.t >= 100) p.t = 0; S.ev['play_' + S.out.type] = true;
      timer = setInterval(() => { if (!api.alive()) { p.on = false; return clearInterval(timer); } p.t = Math.min(100, p.t + 1.2 * p.sp); const l = Math.min(L.length - 1, Math.floor(p.t / 100 * L.length)); api.patch(p.t, L[l]); if (p.t >= 100) { p.on = false; clearInterval(timer); api.step(); } }, 200);
    },
    speed(v) { S.play.sp = +v; S.ev.speed = +v; },
    branch(i) { S.br = S.br === i ? null : i; S.ev.branch = true; },
    node(t) { S.ev.node = true; S.out = null; S.tab = 'chat'; core.send('מה המקורות אומרים על ' + t + '?'); },
    flip() { S.deck.up = true; S.ev.flip = true; },
    mark(v) { const d = S.deck, l = deck(); d.m[l[d.i % l.length]] = v; d.up = false; if (v === 'no') S.ev.no = true; d.i = d.only ? 0 : d.i + 1; S.ev.marks = Object.keys(d.m).length; if (d.only) { S.ev.again = true; } if (!deck().length) { d.only = false; d.i = 0; api.say('יופי, לא נשארו כרטיסיות שלא ידעתם.'); } },
    only() { const d = S.deck; if (!Object.values(d.m).includes('no')) return api.say('עוד לא סימנתם ✗ על אף כרטיסייה, אז אין על מה לחזור.', 'bad'); d.only = !d.only; d.i = 0; d.up = false; if (d.only) S.ev.only = true; },
    ans(j) { const q = S.q; if (q.a[q.i] == null) q.a[q.i] = +j; if (Object.keys(q.a).length === C.quiz.length) S.ev.quizall = true; },
    nextq() { S.q.i++; if (S.q.i >= C.quiz.length) S.ev.score = true; }, retry() { S.q = { i: 0, a: {} }; S.ev.retry = true; }
  };
  const deck = () => C.cards.map((_, i) => i).filter(i => !S.deck.only || S.deck.m[i] === 'no');
  const ico = { text: '📄', pdf: '📕', wiki: 'W', video: '▶', cake: '📄' };
  const box = (t, h, x = '') => `<div class="sm-modal" role="dialog" aria-label="${t}"><div><button class="sm-x" data-a="close" aria-label="סגירה">×</button><h3>${t}</h3>${h}${x}</div></div>`;
  const modal = () => {
    const m = S.modal; if (!m) return '';
    if (m === 'kinds') return box('הוספת מקורות', `<div class="sm-grid"><button data-a="kind:file">⇧ העלאת קבצים</button><button data-a="kind:url">🔗 אתרים</button><button data-a="kind:text">📋 טקסט שהועתק</button></div>`);
    if (m === 'file') return files(C.files || ['sleep-diary.pdf']);
    if (m === 'url') return box('כתובת של אתר או יוטיוב', inp('url', 'הדביקו כאן את הכתובת', S) + '<button class="sm-ok" data-a="addurl" data-need="url">הוספה</button>');
    if (m === 'text') return box('הדבקת טקסט שהועתק', inp('text', 'הדביקו כאן את הטקסט', S, 'class="big"') + '<button class="sm-ok" data-a="addtext" data-need="text">הוספה</button>');
    if (m === 'ren') return box('שינוי שם המקור', inp('ren', 'השם החדש', S, 'data-enter="saveren"') + '<button class="sm-ok" data-a="saveren" data-need="ren">שמירה</button>');
    const F = FORM[m], custom = m !== 'report' || S.f.s === 'יצירת תוכן משלך';
    return box(F.t, Object.entries(F.g).map(([k, [l, o]]) => `<p class="sm-l">${l}</p><div class="sm-grid">${o.map(v => `<button data-a="set:${k}=${v}" aria-pressed="${S.f[k] === v}">${v}</button>`).join('')}</div>`).join('') + (custom ? `<p class="sm-l">${F.q}</p>` + inp('topic', 'כתבו כאן', S, 'class="mid"') : ''), '<button class="sm-ok" data-a="make">ליצירה</button>');
  };
  const viewer = () => {
    const o = S.out, back = '<button class="sm-back" data-a="studio">חזרה לסטודיו</button>', t = `<h3>${o.name}</h3>`;
    if (o.type === 'report') return back + t + C.report;
    if (o.type === 'map') return back + t + `<div class="sm-map"><b>שינה טובה</b>${C.map.map(([n, kids], i) => `<div><span><button data-a="node:${n}">${n}</button><button class="sm-arrow" data-a="branch:${i}" aria-expanded="${S.br == i}" aria-label="פתיחת הענף ${n}">${S.br == i ? '−' : '+'}</button></span>${S.br == i ? `<ul>${kids.map(k => `<li><button data-a="node:${k}">${k}</button></li>`).join('')}</ul>` : ''}</div>`).join('')}</div>`;
    if (o.type === 'cards') { const d = S.deck, l = deck(), i = l[d.i % l.length]; return back + t + `<button class="sm-only" data-a="only" aria-pressed="${!!d.only}">${d.only ? 'חזרה לכל הכרטיסיות' : 'רק מה שלא ידוע לי'}</button><div class="sm-card ${d.up ? 'up' : ''}"><small>${d.i % l.length + 1} / ${l.length}</small><p>${C.cards[i][d.up ? 1 : 0]}</p>${d.up ? '' : '<button data-a="flip">הצגת התשובה</button>'}</div>${d.up ? '<div class="sm-marks"><button data-a="mark:yes" aria-label="ידעתי">✓ ידעתי</button><button data-a="mark:no" aria-label="עוד לא ידעתי">✗ עוד לא</button></div>' : ''}`; }
    if (o.type === 'quiz') {
      const s = S.q, Q = C.quiz, q = Q[s.i];
      if (!q) { const ok = Q.filter((x, i) => s.a[i] === x.a).length; return back + `<h3>הציון: ${ok} מתוך ${Q.length}</h3>` + Q.map((x, i) => s.a[i] === x.a ? '' : `<p><b>כדאי לחזור על:</b> ${x.q}<br>${x.why}</p>`).join('') + '<button class="sm-ok" data-a="retry">אני רוצה להיבחן שוב</button>'; }
      const a = s.a[s.i], d = a != null;
      return back + `<div class="sm-q"><small>שאלה ${s.i + 1} מתוך ${Q.length}</small><h3>${q.q}</h3>` + q.o.map((x, j) => `<button class="sm-line ${d && j === q.a ? 'ok' : d && j === a ? 'no' : ''}" data-a="ans:${j}">${x}</button>`).join('') + (d ? `<p><b>${a === q.a ? 'נכון.' : 'לא בדיוק.'}</b> ${q.why}</p><button class="sm-ok" data-a="nextq">${s.i + 1 === Q.length ? 'סיום' : 'הבא'}</button>` : '') + '</div>';
    }
    const p = S.play, L = C.script[o.type], l = L[Math.min(L.length - 1, Math.floor(p.t / 100 * L.length))];
    return back + t + `<div class="sm-player ${o.type}"><p class="sm-cap">${l}</p><div class="sm-track"><i style="width:${p.t}%"></i></div><button class="sm-round go" data-a="play" aria-label="${p.on ? 'עצירה' : 'הפעלה'}">${p.on ? '❚❚' : '▶'}</button>${o.type === 'audio' ? `<span class="sm-kinds">${[0.8, 1, 1.2].map(v => `<button data-a="speed:${v}" aria-pressed="${p.sp === v}">${v.toFixed(1)}x</button>`).join('')}</span>` : ''}</div><p class="sm-note">בסימולטור אין קול. במקומו רואים את הטקסט.</p>`;
  };
  const sources = () => {
    if (S.open) { const s = D[S.open]; return `<button class="sm-back" data-a="list">חזרה לרשימה</button><h3>${E(find(S.open)?.name || s.name)}</h3><div class="sm-guide"><b>מדריך בנושא המקור</b><p>${s.guide}</p></div>${s.text.map((l, i) => `<button class="sm-line ${S.hl === i ? 'hl' : ''} ${S.hit === i ? (C.find && C.find(S.open, i) ? 'ok' : 'no') : ''}" data-a="line:${i}">${l}</button>`).join('')}`; }
    return `<button class="sm-add" data-a="addsrc">+ מקורות</button>` + (S.src.map(s => `<div class="sm-src"><input type="checkbox" data-a="check:${s.id}" aria-label="שימוש במקור ${E(s.name)}" ${s.on ? 'checked' : ''}><button data-a="open:${s.id}"><i aria-hidden="true">${ico[s.id]}</i>${E(s.name)}</button><button class="sm-dots" data-a="dots:${s.id}" aria-label="עוד אפשרויות: ${E(s.name)}">⋮</button>${S.menu === s.id ? `<div class="sm-menu"><button data-a="del:${s.id}">הסרת המקור</button><button data-a="ren:${s.id}">שינוי שם המקור</button></div>` : ''}</div>`).join('') || '<p class="sm-note">כאן יופיעו המקורות שתוסיפו.</p>');
  };
  const cite = () => S.pop != null ? (c => `<div class="sm-pop"><b>${E(find(c.src)?.name || D[c.src].name)}</b><p>${D[c.src].text[c.i]}</p></div>`)(C.cites[S.pop]) : '';
  return {
    act, live: [],
    view() {
      if (S.screen === 'site') return `<div class="sm-site"><small dir="ltr">notebook.google</small><h3>Gemini Notebook</h3><p>שותף לחשיבה, שעובד עם המקורות שלכם.</p><button class="sm-dark" data-a="enter">אני רוצה לנסות את Gemini Notebook</button></div>`;
      if (S.screen === 'home') return `<div class="sm-head"><b dir="ltr">Gemini Notebook</b></div><div class="sm-home"><button class="sm-new" data-a="create" ${S.created ? 'disabled' : ''}>+ נוטבוק חדש</button>${S.created ? `<button class="sm-nb" data-a="reopen"><b>${E(S.name)}</b><small>${S.src.length} מקורות</small></button>` : '<p class="sm-note">כאן יופיעו המחברות שלכם.</p>'}</div>`;
      const p = (k, t, h) => `<section class="nb-p ${S.tab === k ? 'cur' : ''}" data-p="${k}" aria-label="${t}"><h4>${t}</h4>${h}</section>`;
      return `<div class="sm-head"><button class="sm-round" data-a="home" aria-label="חזרה למסך הראשי">⌂</button>${S.naming ? `<input data-in="name" data-enter="name" aria-label="שם המחברת" value="${E(S.d.name)}"><button data-a="name" data-need="name">שמירת השם</button>` : `<button class="sm-name" data-a="rename">${E(S.name)}</button>`}</div>
      <div class="nb-tabs">${[['src', 'מקורות'], ['chat', 'שיחה'], ['studio', 'סטודיו']].map(([k, t]) => `<button data-a="tab:${k}" aria-pressed="${S.tab === k}">${t}</button>`).join('')}</div>
      <div class="nb">${p('src', 'מקורות', sources())}${p('chat', 'שיחה', `<div class="sm-log">${S.src.length ? `<div class="sm-ai"><b>${E(S.name)}</b><p>${C.about}</p></div>` : '<p class="sm-hi">מוסיפים מקור, ואז אפשר לשאול.</p>'}${core.log()}${cite()}</div><div class="sm-dock"><div class="sm-comp">${inp('msg', 'כאן אפשר לשאול שאלה', S, 'data-enter="send"')}<small>${on()} מקורות</small><button class="sm-round go" data-a="send" data-need="msg" aria-label="שליחה">${SEND}</button></div></div>`)}${p('studio', 'סטודיו', S.out ? viewer() : `<div class="sm-tools">${TOOLS.map(([k, t, i]) => `<button data-a="tool:${k}"><i aria-hidden="true">${i}</i>${t}</button>`).join('')}</div>${S.outs.map((o, i) => `<button class="sm-out" data-a="out:${i}">${o.ready ? '' : '<span class="sm-spin"></span>'}${o.name}${o.ready ? '' : ' (בהכנה)'}</button>`).join('')}`)}</div>${modal()}`;
    }
  };
}

/* ---------- מתכנן הלמידה: בוחרים כלי, ואז משבצים שבוע ---------- */
const DAYS = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
function Planner(S, C, api) {
  Object.assign(S, { n: 0, w: {}, scr: 'cases' });
  const idx = k => DAYS.map((_, i) => i).filter(i => S.w[i] === k);
  const text = () => `התוכנית שלי: ${S.topic}\n` + DAYS.map((d, i) => `${i < 6 ? 'יום ' : ''}${d}: ${S.w[i] ? C.acts[S.w[i]] + ' (10 דקות)' : 'מנוחה'}`).join('\n');
  const flaw = () => {
    const used = Object.keys(S.w).map(Number), last = Math.max(...used), miss = Object.keys(C.acts).find(k => !idx(k).length);
    if (miss) return `חסר בלוח: "${C.acts[miss]}".`;
    if (idx('review').length < 2) return 'חסרה עוד חזרה. צריך לחזור בשני ימים שונים.';
    if (S.w[Math.min(...used)] !== 'learn') return 'מתחילים בלימוד. עוד אין על מה לחזור לפני כן.';
    if (S.w[last] !== 'quiz') return 'הבוחן צריך להיות אחרון, אחרי החזרות וההסבר.';
    return used.length > 6 ? 'אין אף יום מנוחה. פנו יום אחד: לחצו על יום מלא.' : '';
  };
  return {
    live: [],
    act: {
      tool(k) {
        const c = C.cases[S.n], ok = c.a[k]; if (S.right) return;
        if (!ok) { S.bad = k; return api.say(c.no[k] || c.no.x, 'bad'); }
        S.right = k; S.bad = null; S.ev.cases = S.n + 1; api.say(ok);
      },
      nextcase() { S.n++; S.right = null; },
      week() { S.scr = 'week'; api.focus('topic'); }, topic() { S.topic = S.d.topic.trim(); },
      retopic() { S.d.topic = S.topic; S.topic = ''; api.focus('topic'); },
      pick(k) { S.sel = S.sel === k ? null : k; if (S.sel) api.say('עכשיו לחצו על היום המתאים בלוח.'); },
      day(i) {
        S.ready = false;
        if (!S.sel) { if (S.w[i]) { delete S.w[i]; api.say('היום התפנה.'); } else api.say('קודם בחרו פעילות מהרשימה, ואז יום.', 'bad'); return; }
        if (S.sel !== 'review') idx(S.sel).forEach(j => delete S.w[j]);
        S.w[i] = S.sel; S.sel = null;
      },
      ready() { const f = flaw(); if (f) return api.say(f, 'bad'); S.ready = S.ev.ready = true; },
      async copyplan() { try { await navigator.clipboard.writeText(text()); api.say('התוכנית הועתקה. אפשר להדביק אותה בפתק או בהודעה לעצמכם.'); } catch { api.say('ההעתקה לא עבדה. אפשר לצלם את המסך.', 'bad'); } }
    },
    view() {
      const head = `<div class="sm-head"><b>מתכנן הלמידה</b></div>`;
      if (S.scr === 'cases') { const c = C.cases[S.n]; return head + `<div class="sm-page sm-case"><small>מצב ${S.n + 1} מתוך ${C.cases.length}</small><h3>"${c.t}"</h3><p>מה הכי מתאים?</p><div class="pl-tools">${Object.entries(C.tools).map(([k, [n, d]]) => `<button data-a="tool:${k}" class="${S.right === k ? 'ok' : S.bad === k ? 'no' : ''}"><b>${n}</b><span>${d}</span></button>`).join('')}</div>${S.right ? `<div class="sm-guide" role="status">${c.a[S.right]}</div>` + (S.n + 1 < C.cases.length ? '<button class="sm-ok" data-a="nextcase">למצב הבא</button>' : '<button class="sm-ok" data-a="week">ללוח השבועי</button>') : ''}</div>`; }
      if (!S.topic) return head + `<div class="sm-page"><h3>מה תרצו ללמוד השבוע?</h3><div class="pl-topic">${inp('topic', 'הנושא שלי', S, 'data-enter="topic"')}</div><button class="sm-ok" data-a="topic" data-need="topic">המשך</button></div>`;
      return head + `<div class="sm-page picked-${S.sel}"><h3>השבוע שלי: ${E(S.topic)} <button data-a="retopic">שינוי</button></h3><p>1. בוחרים פעילות. 2. לוחצים על יום. לחיצה על יום מלא מפנה אותו.</p><div class="pl-acts">${Object.entries(C.acts).map(([k, n]) => `<button data-a="pick:${k}" aria-pressed="${S.sel === k}">${n}</button>`).join('')}</div><div class="pl-week">${DAYS.map((d, i) => `<button data-a="day:${i}" class="${S.w[i] || 'empty'}"><b>${d}</b><span>${S.w[i] ? C.acts[S.w[i]] : 'מנוחה'}</span></button>`).join('')}</div>${S.ready ? '<div class="sm-guide"><b>התוכנית מוכנה!</b><p>לימוד, חזרות, הסבר, בוחן ומנוחה. 10 דקות בכל יום.</p><button data-a="copyplan">העתקת התוכנית</button></div>' : '<button class="sm-ok" data-a="ready">התוכנית מוכנה</button>'}</div>`;
    }
  };
}

/* ---------- המסגרת: משימות, משוב, רמז ---------- */
window.makeSim = (root, conf, onDone) => {
  let S, app, want, last = { t: '', k: '' }, alive = root;
  const T = conf.tasks, $ = q => root.querySelector(q);
  root.innerHTML = `<div class="sim-intro"><p><b>מה לומדים כאן:</b> ${conf.learn}</p><p><b>איך עובדים:</b> קוראים את המשימה, עושים אותה במסך הדמה, ומקבלים ✓. לא מוצאים? לוחצים על "הראו לי איפה".</p><p class="note">זה תרגול בלבד. התשובות מוכנות מראש, ושום דבר לא נשלח ל-AI. אפשר לטעות.</p></div><div class="sim"><div class="sim-now"></div><div class="sim-stage" lang="he"></div><div class="sim-list"></div></div>`;
  const stage = $('.sim-stage'), now = $('.sim-now'), list = $('.sim-list');
  const cur = () => T.findIndex((_, i) => !S.done[i]);
  const say = (t, k = '') => { last = { t, k }; const f = $('.sim-fb'); if (f) { f.textContent = t; f.className = 'sim-fb ' + k; } };
  const needs = () => stage.querySelectorAll('[data-need]').forEach(b => { b.disabled = !has(S.d[b.dataset.need]); });
  const grow = t => { if (t.tagName === 'TEXTAREA') { t.style.height = 'auto'; t.style.height = Math.min(t.scrollHeight + 4, 190) + 'px'; } };
  function draw() {
    const a = document.activeElement, inside = stage.contains(a), key = inside && (a.dataset.in ? `[data-in="${a.dataset.in}"]` : a.dataset.a ? `[data-a="${CSS.escape(a.dataset.a)}"]` : ''), sel = inside && a.dataset.in ? [a.selectionStart, a.selectionEnd] : null;
    const tops = [...stage.querySelectorAll('.sm-log,.nb-p')].map(e => e.scrollTop), hadModal = !!$('.sm-modal');
    stage.className = 'sim-stage ' + (conf.app === 'notebook' ? 'is-nb' : conf.app === 'planner' ? 'is-plan' : 'is-chat sk-' + conf.skin); stage.innerHTML = app.view();
    stage.querySelectorAll('.sm-log,.nb-p').forEach((e, i) => { e.scrollTop = tops[i] || 0; });
    stage.querySelectorAll('textarea').forEach(grow); needs();
    const m = $('.sm-modal');
    let f = want && $(`[data-in="${want}"]`) || key && stage.querySelector(key); want = null;
    if (m && !(f && m.contains(f))) f = hadModal && !f ? null : m.querySelector('.sm-x');
    if (inside || f) { f = f && !f.disabled ? f : (stage.tabIndex = -1, stage); f.focus({ preventScroll: true }); if (sel && f.dataset.in && key.includes(f.dataset.in)) try { f.setSelectionRange(...sel); } catch {} }
  }
  function panel() {
    const i = cur(), t = T[i];
    now.innerHTML = t ? `<p class="sim-n">משימה ${i + 1} מתוך ${T.length}</p><p class="sim-t">${t.t}</p>${t.fill ? `<p class="sim-fill" id="simfill" dir="auto">${E(t.fill)}</p>` : ''}<div class="sim-b">${t.fill ? '<button class="btn" data-s="copy">העתקה</button><button class="btn" data-s="fill">הדביקו בשבילי</button>' : ''}${t.draft ? '<button class="btn" data-s="draft">הכניסו את הטיוטה לתיבה</button>' : ''}<button class="btn" data-s="where">הראו לי איפה</button></div><p class="sim-fb ${last.k}" role="status">${last.t}</p>`
      : `<p class="sim-t">✓ כל הכבוד, סיימתם את כל המשימות!</p><p>${conf.end}</p><p class="sim-fb" role="status">${last.t}</p>`;
    list.innerHTML = `<h2>המשימות</h2><ol>${T.map((x, j) => `<li class="${S.done[j] ? 'done' : j === i ? 'cur' : ''}">${x.s}${S.done[j] ? ' <b aria-label="בוצע">✓</b>' : ''}</li>`).join('')}</ol><button class="btn" data-s="reset">להתחיל מחדש</button>`;
  }
  function step() {
    let got = false;
    for (let i = cur(); i >= 0 && i < T.length && T[i].ok(S); i = cur()) { S.done[i] = got = true; if (i === T.length - 1) break; }
    if (got) { const n = cur(); last = { t: n < 0 ? '' : `✓ יפה, משימה ${n} בוצעה.`, k: 'good' }; if (n < 0) onDone(); }
    draw(); panel();
  }
  const api = { draw, step, say, focus: k => { want = k; }, bottom: () => { const l = stage.querySelector('.sm-log'); if (l) { const m = l.querySelectorAll('.sm-me'); const x = m[m.length - 1]; l.scrollTop = x ? x.offsetTop - l.offsetTop - 8 : l.scrollHeight; } }, alive: () => document.contains(alive),
    patch: (p, line) => { const i = $('.sm-track i'), c = $('.sm-cap'); if (i) i.style.width = p + '%'; if (c && c.innerHTML !== line) c.innerHTML = line; } };
  function start() { S = { ev: {}, d: {}, done: [], ...structuredClone(conf.state || {}) }; app = ({ notebook: Notebook, planner: Planner }[conf.app] || Chat)(S, conf, api); last = { t: '', k: '' }; }
  function run(a) { const i = a.indexOf(':'), n = i < 0 ? a : a.slice(0, i); last = { t: '', k: '' }; app.act[n](i < 0 ? undefined : a.slice(i + 1)); step(); }
  stage.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) run(b.dataset.a); });
  stage.addEventListener('mouseover', e => { const b = e.target.closest('[data-h]'); if (b && S.pop !== b.dataset.h.split(':')[1]) run(b.dataset.h); });
  stage.addEventListener('input', e => { const k = e.target.dataset.in; if (!k) return; S.d[k] = e.target.value; if (app.live.includes(k) && conf.skin !== 'gemini') draw(); else { needs(); grow(e.target); } });
  stage.addEventListener('keydown', e => {
    const x = e.target.dataset;
    if (e.key === 'Enter' && x.enter && !e.shiftKey && !e.isComposing) { e.preventDefault(); run(x.enter); }
    else if (e.key === 'Backspace' && x.in === 'msg' && !e.target.value && app.back) { app.back(); step(); }
    else if (e.key === 'Escape' && S.modal) run('close');
  });
  function where() {
    const m = $('.sm-modal'), t = T[cur()];
    const el = t.at.map(q => [...(m || stage).querySelectorAll(q)].find(x => !x.disabled)).filter(Boolean).pop();
    let x = el || (m ? m.querySelector('.sm-x') : null); if (!x) return say('כמעט. המשיכו במסך הדמה, והכפתור יופיע.');
    const p = x.closest('.nb-p'); if (p && !p.offsetParent) x = $(`[data-a="tab:${p.dataset.p}"]`) || x;
    stage.querySelectorAll('.sim-hot').forEach(h => h.classList.remove('sim-hot')); void x.offsetWidth; x.classList.add('sim-hot');
    x.scrollIntoView({ block: 'center', behavior: 'instant' }); say(x.dataset.in ? 'המקום מסומן במסגרת אדומה. כאן כותבים.' : x.dataset.a ? 'המקום מסומן במסגרת אדומה. לחצו עליו.' : 'האזור מסומן במסגרת אדומה. התשובה נמצאת בו.');
  }
  root.addEventListener('click', async e => {
    const b = e.target.closest('[data-s]'); if (!b) return; const t = T[cur()], s = b.dataset.s;
    if (s === 'reset') { start(); draw(); panel(); now.scrollIntoView({ block: 'nearest' }); }
    if (s === 'where') where();
    if (s === 'draft') { app.act.draft(); step(); say('הטיוטה בתיבה. קראו אותה לפני שאתם שולחים.'); }
    if (s === 'copy') { try { await navigator.clipboard.writeText(t.fill); say('הועתק. לחצו בתוך התיבה, ואז ' + (matchMedia('(pointer:coarse)').matches ? 'לחיצה ארוכה ו"הדבקה". אפשר גם "הדביקו בשבילי".' : 'Ctrl ו-V.')); } catch { getSelection().selectAllChildren($('#simfill')); say(document.execCommand('copy') ? 'הועתק. לחצו בתוך התיבה, ואז Ctrl ו-V.' : 'ההעתקה לא עבדה. לחצו על "הדביקו בשבילי".'); } }
    if (s === 'fill') {
      const m = $('.sm-modal'), el = (t.into ? stage.querySelector(`[data-in="${t.into}"]`) : null); if (!el || (m && !m.contains(el))) return say('קודם פותחים את התיבה. לחצו על "הראו לי איפה".', 'bad');
      const p = el.closest('.nb-p'); if (p) S.tab = p.dataset.p;
      S.d[t.into] = t.fill; want = t.into; draw(); say(t.after || 'הטקסט בתיבה. עכשיו שלחו.');
    }
  });
  start(); draw(); panel();
};
})();

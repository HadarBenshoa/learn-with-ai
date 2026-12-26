/* מסכים חיים: צילום אמיתי שנבנה צעד אחר צעד, או איור מונפש (svg).
   scenes: say = הכיתוב; z = אזור להתקרבות; m = אזור קרוב יותר לטלפון; pop = אזורים שמופיעים; wipe = שורות שנכתבות מימין לשמאל;
   step = השהיה (מילישניות) בין אזור לאזור ב-pop.
   לאזור ב-pop אפשר להוסיף עיצוב וטקסט: [x, y, w, h, css, text], למשל כדי להראות את המצב שלפני.
   hi = סימון מילים; cur = יעד הסמן; click = לחיצה; type = כיתוב זמני בתיבה. הכול בפיקסלים של הצילום. */
window.LIVE = (() => {
const calm = matchMedia('(prefers-reduced-motion:reduce)');
const LINE = 750, PAD = 10;
let stop = () => {};
const box = ([x, y, w, h]) => `left:${x}px;top:${y}px;width:${w}px;height:${h}px`;
const CUR = '<svg class="cur" viewBox="0 0 28 34" width="34" height="41" aria-hidden="true"><path d="M3 2v25l6.5-6 4.5 10 5-2.2-4.5-9.8H24z" fill="#231b45" stroke="#fff" stroke-width="2.5" stroke-linejoin="round"/></svg><i class="ring"></i>';

function mount(root, s, id, still) {
  stop();
  const V = s.live, N = V.scenes.length, layer = [];
  V.scenes.forEach(c => { if (c.m) { c.z = [...c.z]; c.z.near = c.m; } });
  if (!V.svg) V.scenes.forEach((c, i) => {
    (c.pop || []).forEach((r, k) => layer.push(`<i class="cover pop" data-i="${i}" data-k="${k}" style="${box(r)};z-index:${N - i}${c.popBg ? ';background:' + c.popBg : ''}${r[4] ? ';' + r[4] : ''}">${r[5] || ''}</i>`));
    (c.wipe || []).forEach((r, k) => layer.push(`<i class="cover wipe" data-i="${i}" data-k="${k}" style="${box(r)};z-index:${N - i}${c.wipeBg ? ';background:' + c.wipeBg : ''}"></i>`));
    (c.hi || []).forEach((r, k) => layer.push(`<i class="hi" data-i="${i}" data-k="${k}" style="${box(r)}"></i>`));
    if (c.type) layer.push(`<b class="typed" data-i="${i}" dir="rtl" style="${box(c.type.at)}${c.type.css ? ';' + c.type.css : ''}"><span>${c.type.text}</span></b>`);
  });
  const view = V.svg || `<div class="cam" style="width:${s.w}px;height:${s.h}px"><img src="img/${id}/${s.img}.png" width="${s.w}" height="${s.h}" alt="${s.alt.replace(/"/g, '&quot;')}">${layer.join('')}<i class="spot"></i>${CUR}</div>`;
  root.innerHTML = `<figure class="live ${V.svg ? 'drawn' : ''}"><p class="say" role="status"></p><div class="stage" dir="ltr" style="--bg:${V.bg || '#fff'}">${view}<button class="start" dir="rtl"><span class="tri" aria-hidden="true"></span>${V.start || 'הפעלת ההדגמה'}</button></div>
<div class="ctl"><button class="btn main toggle"></button><div class="dots" role="group" aria-label="שלבי ההדגמה">${V.scenes.map((c, i) => `<button data-s="${i}" aria-label="שלב ${i + 1} מתוך ${N}">${i + 1}</button>`).join('')}</div></div>
${V.svg ? '' : '<button class="btn swap">לתמונה עם המספרים</button>'}</figure>`;
  const $ = q => root.querySelector(q), $$ = q => [...root.querySelectorAll(q)];
  const stage = $('.stage'), cam = $('.cam'), spot = $('.spot'), cur = $('.cur'), ring = $('.ring'), art = $('.stage>svg'), tog = $('.toggle'), say = $('.say');
  let at = -1, mode = 'idle', clock = null, extra = [];

  function camera(z) {
    if (!cam) return;
    const W = stage.clientWidth; if (z && W < 520 && z.near) z = z.near;
    const base = W / s.w, H = Math.min(Math.max(s.h * base, Math.min(210, W * .62)), innerHeight < 480 ? Math.max(180, innerHeight - 140) : Math.max(260, innerHeight - 370));
    stage.style.height = H + 'px';
    let k = Math.min(base, H / s.h);
    if (z) k = Math.max(base, Math.min(W * .9 / z[2], H * .82 / z[3], Math.max(base, V.max || 1.55)));
    const fit = (size, img, mid) => size >= img * k ? (size - img * k) / 2 : Math.min(0, Math.max(size - img * k, size / 2 - mid * k));
    const x = fit(W, s.w, z ? z[0] + z[2] / 2 : s.w / 2), y = fit(H, s.h, z ? z[1] + z[3] / 2 : s.h / 2);
    cam.style.transform = `translate(${x}px,${y}px) scale(${k})`;
    spot.classList.toggle('on', !!z);
    if (z) spot.style.cssText = box([z[0] - PAD, z[1] - PAD, z[2] + 2 * PAD, z[3] + 2 * PAD]);
    /* הסמן נשאר באותו גודל על המסך, גם כשהצילום מוקטן */
    cam.style.setProperty('--k', Math.min(2, 1 / k));
  }
  /* איור: data-on="1 2" = באילו שלבים החלק מופיע */
  const stay = i => art.querySelectorAll('[data-on]').forEach(e => e.classList.toggle('in', e.dataset.on.split(' ').includes(String(i))));
  const anim = (el, frames, o) => { const a = el.animate(frames, { fill: 'backwards', easing: 'linear', ...o }); extra.push(a); return a; };
  const running = () => [...new Set([...stage.getAnimations({ subtree: true }), ...extra, clock].filter(Boolean))];

  function scene(i, play = true) {
    clock?.cancel(); extra.forEach(a => a.cancel()); extra = [];
    at = i; mode = play ? 'play' : 'pause';
    const c = V.scenes[i], fast = calm.matches; let busy = 500;
    say.textContent = c.say;
    $$('.dots button').forEach((b, k) => { b.classList.toggle('past', k < i); k === i ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current'); });
    if (art) { art.setAttribute('class', V.scenes.slice(0, i + 1).map((_, k) => 's' + k).join(' ') + ' now' + i); stay(i); busy = 1800; }
    else {
      camera(c.z);
      $$('.cover').forEach(e => {
        const n = +e.dataset.i; e.hidden = n < i;
        if (n !== i) return;
        const wipe = e.classList.contains('wipe'), delay = (c.click && !wipe ? 1500 : 600) + e.dataset.k * (wipe ? LINE : c.step || 0);
        e.hidden = false; e.style.visibility = 'hidden';
        if (!fast) anim(e, wipe ? [{ visibility: 'visible', clipPath: 'inset(0 0 0 0)' }, { visibility: 'visible', clipPath: 'inset(0 100% 0 0)' }] : [{ visibility: 'visible', opacity: 1 }, { visibility: 'visible', opacity: 0 }], { delay, duration: wipe ? LINE : 450 });
        busy = Math.max(busy, delay + LINE);
      });
      $$('.cover').forEach(e => { if (+e.dataset.i > i) e.style.visibility = 'visible'; });
      $$('.hi').forEach(e => {
        const n = +e.dataset.i; e.hidden = n > i || (n < i && !V.keep); e.classList.toggle('old', n < i);
        if (n === i && !fast) anim(e, [{ clipPath: 'inset(0 0 0 100%)' }, { clipPath: 'inset(0 0 0 0)' }], { delay: 700 + e.dataset.k * 500, duration: 500 });
      });
      $$('.typed').forEach(e => {
        e.hidden = +e.dataset.i !== i; if (e.hidden) return;
        const t = c.type.text; if (c.type.now) return; if (!fast) anim(e.firstElementChild, [{ clipPath: 'inset(0 0 0 100%)' }, { clipPath: 'inset(0 0 0 0)' }], { delay: 1700, duration: t.length * 55, easing: `steps(${t.length})` });
        busy = 1700 + t.length * 55;
      });
      cur.classList.toggle('on', !!c.cur); ring.getAnimations().forEach(a => a.cancel());
      if (c.cur) {
        cur.style.left = ring.style.left = c.cur[0] + 'px'; cur.style.top = ring.style.top = c.cur[1] + 'px';
        if (c.click && !fast) anim(ring, [{ opacity: 1, transform: 'scale(var(--k)) scale(.2)' }, { opacity: 0, transform: 'scale(var(--k)) scale(1.5)' }], { delay: 1150, duration: 600, iterations: 2, fill: 'none' });
        busy = Math.max(busy, 1800);
      }
    }
    /* זמן לקרוא: גם הכיתוב וגם מה שמופיע בצילום */
    const time = c.time || Math.max(busy + 1300, 1500 + c.say.length * 75);
    clock = say.animate([{ opacity: 1 }, { opacity: 1 }], time);
    clock.onfinish = () => { if (i + 1 < N) scene(i + 1); else finish(); };
    if (!play) { clock.cancel(); clock = null; }
    label();
  }
  function finish() { mode = 'done'; clock = null; if (cam) { camera(); cur.classList.remove('on'); } label(); }
  function label() {
    tog.textContent = { idle: 'הפעלה', play: 'השהיה', pause: 'המשך', done: 'להפעיל שוב' }[mode];
    tog.dataset.mode = mode; stage.classList.toggle('idle', mode === 'idle'); stage.classList.toggle('run', mode === 'play');
    $('.ctl').hidden = mode === 'idle';
  }
  const begin = () => { scene(0); tog.focus({ preventScroll: true }); const f = $('.live'); f.scrollIntoView({ block: f.offsetHeight > innerHeight - 100 ? 'start' : 'nearest', behavior: calm.matches ? 'auto' : 'smooth' }); };
  $('.start').onclick = begin;
  tog.onclick = () => {
    if (mode === 'play') { mode = 'pause'; running().forEach(a => a.pause()); label(); }
    else if (mode === 'pause') {
      if (!clock) return at + 1 < N ? scene(at + 1) : finish();
      mode = 'play'; running().forEach(a => { if (a.playState === 'paused') a.play(); }); label();
    } else begin();
  };
  /* לחיצה על מספר: מציגים את השלב ועוצרים בו, כדי שאפשר יהיה להסתכל בנחת */
  $('.dots').onclick = e => { if (e.target.dataset.s) scene(+e.target.dataset.s, false); };
  const swap = $('.swap'); if (swap) swap.onclick = () => { stop(); still(root); };
  const ro = new ResizeObserver(() => requestAnimationFrame(() => { if (!cam || !stage.isConnected) return; cam.classList.add('jump'); camera(mode === 'play' || mode === 'pause' ? V.scenes[at].z : null); cam.offsetWidth; cam.classList.remove('jump'); }));
  ro.observe(stage);
  stop = () => { ro.disconnect(); if (clock) clock.onfinish = null; clock?.cancel(); extra.forEach(a => a.cancel()); stop = () => {}; };
  /* מצב פתיחה: רואים את הצילום המלא */
  $$('.cover,.hi,.typed').forEach(e => { e.hidden = true; });
  if (art) art.setAttribute('class', V.scenes.map((_, k) => 's' + k).join(' ') + ' now' + (N - 1)), stay(N - 1);
  say.textContent = V.lead || 'לחצו, וראו את השיחה נבנית שלב אחר שלב.';
  camera(); label();
}
/* דמויות ובועות לאיורים (viewBox ברוחב 600). from: me = הלומד מימין, ai = הרובוט משמאל */
const art = {
  cast: '<g><rect x="22" y="40" width="96" height="86" rx="24" fill="#5039a3"/><path d="M70 40V20" stroke="#5039a3" stroke-width="8"/><circle cx="70" cy="16" r="10" fill="#ffc56b"/><g class="eye"><circle cx="50" cy="78" r="9" fill="#fff"/><circle cx="90" cy="78" r="9" fill="#fff"/></g><path d="M54 102q16 11 32 0" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/><text x="70" y="166" font-size="28">AI</text></g><g><circle cx="530" cy="46" r="29" fill="#e79a5b"/><path d="M478 128a52 48 0 0 1 104 0z" fill="#35246f"/><text x="530" y="166" font-size="28">אתם</text></g>',
  bubble: (from, on, a, b) => { const me = from === 'me', c = me ? 'fill="#fff" stroke="#35246f"' : 'fill="#ebe6fa" stroke="#5039a3"';
    return `<g class="g ${me ? 'fromMe' : 'fromAi'}" data-on="${on}"><rect x="146" y="22" width="308" height="100" rx="24" ${c} stroke-width="4"/><path d="${me ? 'M451 58l24 13l-24 13' : 'M149 58l-24 13l24 13'}" ${c} stroke-width="4"/>${b ? `<text x="300" y="64" font-size="29">${a}</text><text x="300" y="100" font-size="29">${b}</text>` : `<text x="300" y="82" font-size="29">${a}</text>`}</g>`; }
};
return { mount, art, stop: () => stop() };
})();

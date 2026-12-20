/* Chispa — moteur de leçons et exercices */
'use strict';
const C = window.Conj;
const W = s => { const [es, fr, em] = s.split('|'); return { es, fr, em: em || '' }; };
const Sn = s => { const [a, b] = s.split('='); return { es: a.split('~'), fr: b.split('~') }; };

/* dictionnaire de survol : mots du cours + formes verbales */
let HINT = null;
function hints() {
  if (HINT) return HINT;
  HINT = new Map();
  const add = (k, v) => { k = norm(k); if (k && !HINT.has(k)) HINT.set(k, v); };
  for (const u of COURSE) for (const l of u.L) for (const w of l.w) { const x = W(w); add(x.es, x.fr); add(x.es.replace(/^(el|la|los|las|un|una) /, ''), x.fr); }
  for (const c of CUST) for (const w of c.w || []) { const x = W(w); add(x.es, x.fr); add(x.es.replace(/^(el|la|los|las|un|una) /, ''), x.fr); }
  const simple = ['pres', 'indef', 'imperf', 'fut', 'cond', 'subj', 'subji'];
  for (const v of C.allVerbs()) {
    if (C.isRefl(v)) continue;
    for (const t of simple) C.conj(v, t).forEach((f, p) => { if (f && !HINT.has(norm(f))) add(f, `${v} (${C.meaning(v)}) · ${C.TN[t].fr} · ${C.PRON_S[p]}`); });
    add(v, C.meaning(v)); add(C.pp(v), `${v} · participe`); add(C.ger(v), `${v} · gérondif`);
  }
  const small = { el: 'le', la: 'la', los: 'les', las: 'les', un: 'un', una: 'une', de: 'de', del: 'du', en: 'en, dans', y: 'et', a: 'à', con: 'avec', por: 'par, pour', para: 'pour', que: 'que, qui', mi: 'mon, ma', mis: 'mes', tu: 'ton, ta', su: 'son, sa, leur', es: 'est', muy: 'très', no: 'non, ne… pas', me: 'me, moi', te: 'te, toi', se: 'se', lo: 'le', le: 'lui', nos: 'nous', hay: 'il y a', este: 'ce', esta: 'cette', aquí: 'ici', pero: 'mais', o: 'ou', al: 'au', yo: 'je, moi', tú: 'tu, toi', él: 'il, lui', ella: 'elle', usted: 'vous (poli)', nosotros: 'nous', ellos: 'ils', ustedes: 'vous (pluriel)', qué: 'quoi, que', cómo: 'comment', mucho: 'beaucoup', más: 'plus', ya: 'déjà', todos: 'tous', otra: 'une autre', vez: 'fois' };
  for (const k in small) add(k, small[k]);
  return HINT;
}
function hintSpan(sentence) {
  return sentence.split(/(\s+)/).map(tok => {
    if (/^\s+$/.test(tok)) return ' ';
    const h = hints().get(norm(tok));
    return h ? `<span class="hw" tabindex="0" data-h="${esc(h)}">${esc(tok)}</span>` : `<span>${esc(tok)}</span>`;
  }).join('');
}
document.addEventListener('click', e => {
  $$('.hwtip').forEach(t => t.remove());
  const h = e.target.closest('.hw'); if (!h) return;
  const t = document.createElement('span'); t.className = 'hwtip'; t.textContent = h.dataset.h; h.appendChild(t);
});

/* ——— construction des exercices ——— */
function tokens(s) { return s.replace(/[¿?¡!.,;:"«»]/g, ' ').split(/\s+/).filter(Boolean); }
function poolSentences() {
  const out = [];
  for (const u of COURSE) for (const l of u.L) for (const s of l.s) out.push(Sn(s));
  for (const c of CUST) for (const s of c.s || []) out.push(Sn(s));
  return out;
}
function poolWords() {
  const out = [];
  for (const u of COURSE) for (const l of u.L) for (const w of l.w) out.push(W(w));
  for (const c of CUST) for (const w of c.w || []) out.push(W(w));
  return out;
}
let PS = null, PW = null;
function pools() { if (!PS) { PS = poolSentences(); PW = poolWords(); } return { PS, PW }; }
function resetPools() { PS = null; PW = null; HINT = null; }
function distractTokens(answer, lang, n) {
  const have = new Set(tokens(answer).map(norm));
  const all = uniq(pools().PS.flatMap(s => tokens(s[lang][0]))).filter(t => !have.has(norm(t)) && t.length > 1);
  return pick(all, n);
}
function otherWords(w, n, needEm) {
  return pick(pools().PW.filter(x => x.es !== w.es && x.fr !== w.fr && (!needEm || x.em)), n);
}

function mkWordItem(w, type) { return { type, w }; }
function mkSentItem(s, type) { return { type, s }; }

function buildContentLesson(words, sents, level, n = 14) {
  words = words.map(x => typeof x === 'string' ? W(x) : x);
  sents = sents.map(x => typeof x === 'string' ? Sn(x) : x);
  const L = listenOn(), items = [];
  const newW = words.filter(w => !S.words[w.es]);
  if (level === 0) for (const w of newW.slice(0, 4)) items.push(mkWordItem(w, w.em && pools().PW.filter(x => x.em).length > 4 ? 'pic' : 'wmcq'));
  const bag = [];
  const S2 = () => rnd(sents), W2 = () => rnd(words);
  const plan = [
    ['match', 1, 1, 1, 1, 1],
    ['bank_es', 2, 2, 1, 1, 0],
    ['bank_fr', 2, 2, 1, 1, 0],
    ['type_es', 0, 1, 2, 2, 3],
    ['type_fr', 0, 0, 1, 2, 3],
    ['cloze', 1, 2, 1, 1, 1],
    ['wmcq', 2, 1, 1, 0, 0],
    ['wtype', 0, 1, 2, 2, 2],
    ['lbank', L ? 1 : 0, L ? 1 : 0, L ? 1 : 0, 0, 0],
    ['ltype', 0, L ? 1 : 0, L ? 1 : 0, L ? 2 : 0, L ? 2 : 0],
  ];
  const lv = clamp(level, 0, 4);
  for (const row of plan) for (let i = 0; i < row[lv + 1]; i++) bag.push(row[0]);
  const used = new Set();
  for (const t of shuffle(bag)) {
    if (items.length >= n) break;
    if (t === 'match') { if (words.length >= 4) items.push({ type: 'match', ws: pick(words, Math.min(5, words.length)) }); continue; }
    if (t === 'wmcq' || t === 'wtype') { const w = W2(); items.push(mkWordItem(w, t === 'wmcq' && Math.random() < .5 ? 'wmcq_r' : t)); continue; }
    let s = S2(), tries = 0; while (used.has(s.es[0] + t) && tries++ < 6) s = S2(); used.add(s.es[0] + t);
    items.push(mkSentItem(s, t));
  }
  const intro = items.filter(i => i.type === 'pic' || (level === 0 && i.type === 'wmcq' && newW.includes(i.w)));
  return intro.concat(shuffle(items.filter(i => !intro.includes(i))));
}

/* verbes : choix des formes à travailler */
function personsFor(t, restrict) {
  let ps = restrict || [0, 1, 2, 3, 4, 5];
  if (t === 'imp' || t === 'impn') ps = ps.filter(p => p > 0);
  if (!S.set.vos) ps = ps.filter(p => p !== 4);
  return ps;
}
function verbCandidates(verbs, tenses, persons) {
  const out = [], t0 = todayN();
  for (const v of verbs) for (const t of tenses) {
    if ((t === 'imp' || t === 'impn') && C.isRefl(v)) continue;
    for (const p of personsFor(t, persons)) {
      const e = vsGet(v, t, p);
      const w = !e ? 1.2 : e[1] <= t0 ? 3 + (6 - e[0]) * .6 : .25 + (6 - e[0]) * .08;
      out.push({ v, t, p, e, w });
    }
  }
  return out;
}
function weightedPick(c, n) {
  const out = []; c = c.slice();
  while (out.length < n && c.length) {
    const tot = c.reduce((a, x) => a + x.w, 0); let r = Math.random() * tot, i = 0;
    while (i < c.length - 1 && (r -= c[i].w) > 0) i++;
    out.push(c.splice(i, 1)[0]);
  }
  return out;
}
function buildVerbLesson({ verbs, tenses, persons, n = 12, modes, level = 0, cands }) {
  modes = modes || ['type', 'mcq', 'ctx', 'table', 'which'];
  const pickd = cands ? cands.slice(0, n) : weightedPick(verbCandidates(verbs, tenses, persons), n);
  const items = []; let tables = 0;
  for (const c of pickd) {
    const box = c.e ? c.e[0] : 0;
    const opts = [];
    if (modes.includes('mcq') && (box <= 1 || level === 0)) opts.push('vmcq', 'vmcq');
    if (modes.includes('type')) opts.push('vtype', 'vtype');
    if (modes.includes('ctx') && C.CTX[c.t]) opts.push('vctx', 'vctx');
    if (modes.includes('which') && box >= 2 && !/^(imp|impn)$/.test(c.t)) opts.push('vwhich');
    if (modes.includes('listen') && listenOn() && box >= 2) opts.push('vlisten');
    if (!opts.length) opts.push('vtype');
    if (modes.includes('table') && tables < 1 && items.length > 2 && Math.random() < .25 && !(persons && persons.length < 4)) { tables++; items.push({ type: 'vtable', v: c.v, t: c.t }); continue; }
    items.push({ type: rnd(opts), v: c.v, t: c.t, p: c.p });
  }
  return items;
}
function contrastItems(n = 10) { return pick(C.CONTRAST, n).map(r => ({ type: 'vcontrast', r })); }

/* ——— lecteur de leçon ——— */
let L = null;
function startLesson(o) {
  if (!o.items || !o.items.length) { toast('Rien à réviser pour l’instant.'); return; }
  regenHearts();
  L = Object.assign({ hearts: true, kind: 'lesson', xp: 10 }, o, { q: o.items.slice(), total: o.items.length, done: 0, ok: 0, ko: 0, first: 0, combo: 0, maxc: 0, forms: 0, t0: Date.now(), bad: new Set(), seen: 0 });
  $('#lesson').classList.remove('hide'); document.body.style.overflow = 'hidden';
  $('#lx').innerHTML = I.x;
  nextItem();
}
function lessonHearts() {
  const el = $('#lhearts');
  if (!heartsOn()) { el.innerHTML = ''; return; }
  if (!L.hearts) el.innerHTML = `${I.heart}<span>∞</span>`;
  else el.innerHTML = `${I.heart}<span>${S.hearts}</span>`;
  el.className = 'lhearts' + (L.hearts && heartsOn() && S.hearts <= 1 ? ' c-heart' : '');
}
function nextItem() {
  if (!L.q.length) return finishLesson();
  L.cur = L.q.shift(); L.phase = 'answer'; L.hint = false;
  $('#lbar').style.width = (L.done / L.total * 100) + '%';
  lessonHearts();
  const foot = $('#lfoot'); foot.className = ''; $('#fmsg').innerHTML = '';
  const chk = $('#lcheck'); chk.textContent = 'Vérifier'; chk.className = 'btn good'; chk.disabled = true;
  const skip = $('#lskip'); skip.classList.remove('hide'); skip.textContent = /^l|vlisten/.test(L.cur.type) ? 'Pas d’audio' : 'Passer';
  const body = $('#lbody'); body.innerHTML = ''; body.scrollTop = 0;
  const wrap = document.createElement('div'); wrap.className = 'ch'; body.appendChild(wrap);
  if (L.combo >= 5) wrap.insertAdjacentHTML('beforeend', `<div class="combo">${L.combo} bonnes réponses d’affilée</div>`);
  if (L.bad.has(L.cur)) wrap.insertAdjacentHTML('beforeend', `<div class="tag" style="color:var(--bad)">Erreur précédente</div>`);
  L.ctl = R[L.cur.type](L.cur, wrap, () => { chk.disabled = !L.ctl.ready(); });
  const f = wrap.querySelector('textarea,input'); if (f && matchMedia('(min-width:700px)').matches) f.focus();
}
function checkItem() {
  if (L.phase === 'feedback') { return nextItem(); }
  if (!L.ctl.ready()) return;
  const r = L.ctl.check(); showResult(r);
}
function skipItem() {
  if (L.phase !== 'answer') return;
  if (/^l|vlisten/.test(L.cur.type)) { S.noListenUntil = Date.now() + 15 * 60e3; save(); toast('Exercices d’écoute en pause pendant 15 minutes.'); L.done++; L.total = Math.max(L.total, L.done); return nextItem(); }
  showResult(Object.assign(L.ctl.check(true), { ok: false, skipped: true }));
}
const PRAISE = ['Excellent !', 'Bien joué !', 'Parfait !', 'Bravo !', '¡Muy bien!', 'Génial !', '¡Perfecto!'];
function showResult(r) {
  L.phase = 'feedback';
  const it = L.cur, foot = $('#lfoot');
  if (r.ok) {
    sfx('ok'); L.ok++; L.combo++; S.ex[today()] = (S.ex[today()] || 0) + 1; L.maxc = Math.max(L.maxc, L.combo); L.done++;
    if (!L.bad.has(it)) L.first++;
    if (L.kind === 'review' && it.src) { S.miss = S.miss.filter(m => m.key !== it.src); quest('review', 1); }
    if (/^l|vlisten/.test(it.type)) { quest('listen', 1); S.stats.listen++; }
  } else {
    sfx('ko'); L.ko++; L.combo = 0;
    if (!L.bad.has(it)) { L.bad.add(it); }
    if ((it.rep || 0) < 2) { it.rep = (it.rep || 0) + 1; L.q.splice(Math.min(L.q.length, 3 + Math.floor(Math.random() * 3)), 0, it); }
    else L.done++;
    remember(it);
    if (L.hearts && heartsOn()) { S.hearts = Math.max(0, S.hearts - 1); if (S.hearts < 5 && S.hearts === 4) S.heartsAt = Date.now(); if (S.hearts === 0) L.dead = true; save(); }
  }
  quest('combo', L.combo, true);
  S.stats.combo = Math.max(S.stats.combo, L.combo);
  $('#lbar').style.width = (L.done / L.total * 100) + '%';
  lessonHearts();
  foot.className = r.ok ? 'ok' : 'ko';
  const title = r.ok ? (r.accent ? 'Attention aux accents' : r.typo ? 'Petite faute de frappe' : rnd(PRAISE)) : r.skipped ? 'Réponse :' : 'Bonne réponse :';
  const sol = (!r.ok || r.accent || r.typo) && r.sol ? `<p>${esc(r.sol)}</p>` : '';
  const why = r.why && r.why.length ? `<ul class="why">${r.why.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : '';
  const links = [];
  if (r.es) links.push(`<button data-a="say">Écouter</button>`);
  if (!r.ok && r.typed && !r.skipped) links.push(`<button data-a="right">Ma réponse était correcte</button>`);
  if (r.verb) links.push(`<button data-a="table">Voir la conjugaison</button>`);
  $('#fmsg').innerHTML = `<div class="fi">${r.ok ? I.check : I.x}</div><div><h3>${esc(title)}</h3>${sol}${r.extra ? `<p>${esc(r.extra)}</p>` : ''}${why}${links.length ? `<div class="fl">${links.join('')}</div>` : ''}</div>`;
  $('#fmsg').onclick = e => {
    const a = e.target.closest('[data-a]'); if (!a) return;
    if (a.dataset.a === 'say') say(r.es);
    if (a.dataset.a === 'table') verbTable(r.verb);
    if (a.dataset.a === 'right') {
      if (r.altKey && r.typed) { (S.alts[r.altKey] = S.alts[r.altKey] || []).push(r.typed); }
      L.ko--; L.ok++; L.done++; L.combo = 1; L.bad.delete(it); L.first++;
      const qi = L.q.lastIndexOf(it); if (qi >= 0) L.q.splice(qi, 1);
      S.miss = S.miss.filter(m => m.key !== keyOf(it));
      if (it.type.startsWith('v') && it.p != null) vsUpdate(it.v, it.t, it.p, true);
      if (L.hearts && heartsOn() && !L.dead) S.hearts = Math.min(5, S.hearts + 1);
      L.dead = false; save(); lessonHearts();
      foot.className = 'ok'; $('#fmsg').innerHTML = `<div class="fi">${I.check}</div><div><h3>C’est noté</h3><p>Ta réponse sera acceptée la prochaine fois.</p></div>`;
      $('#lbar').style.width = (L.done / L.total * 100) + '%';
    }
  };
  const chk = $('#lcheck'); chk.disabled = false; chk.textContent = 'Continuer'; chk.className = 'btn ' + (r.ok ? 'good' : 'bad');
  $('#lskip').classList.add('hide');
  if (r.ok && r.es && /^(bank_fr|type_fr|pic|wmcq|cloze)$/.test(it.type)) say(r.es);
  chk.focus();
}
function keyOf(it) {
  if (it.w) return 'w:' + it.w.es;
  if (it.s) return 's:' + it.s.es[0];
  if (it.v && it.p != null) return 'v:' + it.v + '.' + it.t + '.' + it.p;
  return '';
}
function remember(it) {
  const k = keyOf(it); if (!k || S.miss.some(m => m.key === k)) return;
  const m = { key: k, d: today() };
  if (it.w) m.w = it.w; else if (it.s) m.s = it.s; else { m.v = it.v; m.t = it.t; m.p = it.p; }
  S.miss.unshift(m); S.miss = S.miss.slice(0, 120);
}
function quitLesson() {
  if (L && L.done > 0 && L.q.length) confirmBox('Quitter la leçon ?', 'Tu perdras ta progression dans cette leçon.', 'Quitter', closeLesson);
  else closeLesson();
}
function closeLesson() { $('#lesson').classList.add('hide'); document.body.style.overflow = ''; L = null; save(); render(); drainNotes(); }
$('#lx').onclick = () => quitLesson();
$('#lcheck').onclick = () => checkItem();
$('#lskip').onclick = () => skipItem();
document.addEventListener('keydown', e => {
  if (!L || $('#lesson').classList.contains('hide') || !$('#modal').classList.contains('hide')) return;
  if (e.key === 'Enter' && !e.shiftKey) { if (e.target.tagName === 'BUTTON' && e.target.id !== 'lcheck' && L.phase === 'answer') return; e.preventDefault(); $('#lcheck').click(); return; }
  if (L.phase === 'answer' && /^[1-9]$/.test(e.key) && !/INPUT|TEXTAREA/.test(e.target.tagName)) { const b = $$('#lbody [data-k]').find(x => x.dataset.k === e.key && !x.disabled); if (b) b.click(); }
});

function finishLesson() {
  const mins = (Date.now() - L.t0) / 60e3;
  const acc = Math.round(L.first / L.total * 100);
  const perfect = L.ko === 0;
  let xp = L.xp + (perfect ? 5 : 0) + (L.maxc >= 10 ? 2 : 0) + Math.floor(L.forms / 6);
  xp = addXP(xp);
  S.mins[today()] = (S.mins[today()] || 0) + mins;
  S.stats.lessons++; if (perfect) S.stats.perfect++;
  quest('lessons', 1); if (perfect) quest('perfect', 1); if (acc >= 90) quest('acc', 1); quest('time', Math.floor(S.mins[today()]), true);
  const extra = L.onFinish ? L.onFinish({ acc, perfect }) : null;
  const ext = extendStreak();
  checkAch(); save(); flush();
  sfx('done'); confetti();
  const secs = Math.round((Date.now() - L.t0) / 1000);
  const body = $('#lbody');
  $('#lbar').style.width = '100%';
  body.innerHTML = `<div class="endscr">${mascot('cheer', 150)}<h1>${perfect ? 'Leçon parfaite !' : 'Leçon terminée !'}</h1>${extra ? `<p class="mute">${esc(extra)}</p>` : ''}
   <div class="stats3"><div class="stat" style="--c:var(--sunc)"><small>Réussies</small><b>${I.check}${L.first}/${L.total}</b></div>
   <div class="stat" style="--c:var(--good)"><small>${acc >= 90 ? 'Excellent' : 'Précision'}</small><b>${I.target}${acc} %</b></div>
   <div class="stat" style="--c:var(--gem)"><small>Temps</small><b>${I.clock}${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}</b></div></div>
</div>`;
  $('#lfoot').className = ''; $('#fmsg').innerHTML = ''; $('#lskip').classList.add('hide');
  const chk = $('#lcheck'); chk.disabled = false; chk.className = 'btn good'; chk.textContent = 'Continuer';
  L.phase = 'end';
  chk.onclick = () => {
    chk.onclick = () => checkItem(); closeLesson();
  };
}
/* ——— rendus d’exercices ——— */
function bubble(text, es) {
  return `<div class="speech"><div style="flex:none">${mascot('happy', 86)}</div><div class="bubble">${es ? `<button class="spk sm" data-say="${esc(text)}" aria-label="Écouter" style="width:40px;height:40px">${I.speaker}</button>` : ''}${es ? hintSpan(text) : esc(text)}</div></div>`;
}
function bindSay(root) { root.addEventListener('click', e => { const b = e.target.closest('[data-say]'); if (b) say(b.dataset.say, b.dataset.slow === '1'); }); }
function accentKeys(target) {
  const d = document.createElement('div'); d.className = 'keys';
  d.innerHTML = ['á', 'é', 'í', 'ó', 'ú', 'ñ', 'ü', '¿', '¡'].map(k => `<button type="button" tabindex="-1">${k}</button>`).join('');
  d.onclick = e => { const b = e.target.closest('button'); if (!b) return; const t = typeof target === 'function' ? target() : target; if (!t) return; const s = t.selectionStart ?? t.value.length; t.value = t.value.slice(0, s) + b.textContent + t.value.slice(t.selectionEnd ?? s); t.focus(); t.selectionStart = t.selectionEnd = s + 1; t.dispatchEvent(new Event('input')); };
  return d;
}
function optList(wrap, opts, onPick, cls = '') {
  const box = document.createElement('div'); box.className = 'opts ' + cls;
  box.innerHTML = opts.map((o, i) => `<button class="opt" data-k="${i + 1}" data-i="${i}"><kbd>${i + 1}</kbd><span>${o}</span></button>`).join('');
  box.onclick = e => { const b = e.target.closest('.opt'); if (!b) return; $$('.opt', box).forEach(x => x.classList.remove('sel')); b.classList.add('sel'); sfx('tap'); onPick(+b.dataset.i); };
  wrap.appendChild(box); return box;
}
function mcqCtl(answerIdx, sol, extra = {}) {
  let sel = -1;
  return { set: i => sel = i, ready: () => sel >= 0, check: () => Object.assign({ ok: sel === answerIdx, sol }, extra) };
}
const altsFor = k => S.alts[norm(k)] || [];

const R = {
  pic(it, wrap, upd) {
    const w = it.w, opts = shuffle([w, ...otherWords(w, 3, true)]);
    wrap.insertAdjacentHTML('beforeend', `<div class="tag">${I.sparkle} Nouveau mot</div><h2>Lequel signifie « ${esc(w.fr)} » ?</h2>`);
    const ans = opts.indexOf(w); const ctl = mcqCtl(ans, w.es, { es: w.es });
    const box = document.createElement('div'); box.className = 'pics';
    box.innerHTML = opts.map((o, i) => `<button class="opt pic" data-k="${i + 1}" data-i="${i}"><span class="em">${o.em}</span><span>${esc(o.es)}</span></button>`).join('');
    box.onclick = e => { const b = e.target.closest('.opt'); if (!b) return; $$('.opt', box).forEach(x => x.classList.remove('sel')); b.classList.add('sel'); ctl.set(+b.dataset.i); say(opts[+b.dataset.i].es); upd(); };
    wrap.appendChild(box);
    return { ready: ctl.ready, check: () => { const r = ctl.check(); wordSeen(w.es, w.fr, r.ok); return r; } };
  },
  wmcq(it, wrap, upd) {
    const w = it.w, opts = shuffle([w, ...otherWords(w, 3)]);
    wrap.insertAdjacentHTML('beforeend', `${!S.words[w.es] ? `<div class="tag">${I.sparkle} Nouveau mot</div>` : ''}<h2>Comment dit-on « ${esc(w.fr)} » ?</h2>`);
    const ctl = mcqCtl(opts.indexOf(w), w.es, { es: w.es });
    optList(wrap, opts.map(o => esc(o.es)), i => { ctl.set(i); say(opts[i].es); upd(); });
    return { ready: ctl.ready, check: () => { const r = ctl.check(); wordSeen(w.es, w.fr, r.ok); return r; } };
  },
  wmcq_r(it, wrap, upd) {
    const w = it.w, opts = shuffle([w, ...otherWords(w, 3)]);
    wrap.insertAdjacentHTML('beforeend', `<h2>Que signifie « ${esc(w.es)} » ?</h2>`);
    const ctl = mcqCtl(opts.indexOf(w), w.fr, { es: w.es });
    say(w.es);
    optList(wrap, opts.map(o => esc(o.fr)), i => { ctl.set(i); upd(); });
    return { ready: ctl.ready, check: () => { const r = ctl.check(); wordSeen(w.es, w.fr, r.ok); return r; } };
  },
  wtype(it, wrap, upd) {
    const w = it.w;
    wrap.insertAdjacentHTML('beforeend', `<h2>Écris en espagnol</h2>${bubble(w.fr)}`);
    const inp = document.createElement('input'); inp.className = 'ans'; inp.id = 'ans'; inp.autocomplete = 'off'; inp.autocapitalize = 'off'; inp.spellcheck = false; inp.placeholder = 'En espagnol';
    inp.oninput = upd; wrap.appendChild(inp); wrap.appendChild(accentKeys(inp));
    return {
      ready: () => inp.value.trim().length > 0, check: () => {
        const ans = [w.es, w.es.replace(/^(el|la|los|las) /, ''), ...altsFor(w.fr)];
        const g = grade(inp.value, ans, { es: true }); wordSeen(w.es, w.fr, g.ok);
        return { ok: g.ok, accent: g.accent, typo: g.typo, sol: w.es, es: w.es, typed: inp.value, altKey: norm(w.fr) };
      }
    };
  },
  match(it, wrap, upd) {
    const ws = it.ws; wrap.insertAdjacentHTML('beforeend', '<h2>Associe les paires</h2>');
    const L1 = shuffle(ws), L2 = shuffle(ws);
    const box = document.createElement('div'); box.className = 'pairs';
    let k = 0; const html = []; const dk = () => (++k <= 9 ? ` data-k="${k}"` : '');
    for (let i = 0; i < ws.length; i++) { html.push(`<button class="opt"${dk()} data-s="es" data-w="${esc(L1[i].es)}">${esc(L1[i].es)}</button>`); html.push(`<button class="opt"${dk()} data-s="fr" data-w="${esc(L2[i].es)}">${esc(L2[i].fr)}</button>`); }
    box.innerHTML = html.join(''); wrap.appendChild(box);
    let sel = null, left = ws.length, errs = 0;
    box.onclick = e => {
      const b = e.target.closest('.opt'); if (!b || b.classList.contains('done')) return;
      if (b.dataset.s === 'es') say(b.dataset.w);
      if (!sel || sel.dataset.s === b.dataset.s) { if (sel) sel.classList.remove('sel'); sel = b; b.classList.add('sel'); return; }
      if (sel.dataset.w === b.dataset.w) {
        sfx('tap');[sel, b].forEach(x => { x.classList.remove('sel'); x.classList.add('ok'); setTimeout(() => { x.classList.remove('ok'); x.classList.add('done'); }, 350); });
        const wd = ws.find(x => x.es === b.dataset.w); wordSeen(wd.es, wd.fr, true);
        sel = null; if (--left === 0) setTimeout(() => { upd(); checkItem(); }, 380);
      } else {
        errs++; const a = sel;[a, b].forEach(x => { x.classList.remove('sel'); x.classList.add('ko'); setTimeout(() => x.classList.remove('ko'), 450); }); sel = null;
      }
    };
    return { ready: () => left === 0, check: () => ({ ok: true, extra: errs ? `${errs} erreur${errs > 1 ? 's' : ''} d’association` : '' }) };
  },
  bank_es(it, wrap, upd) { return bankLike(it, wrap, upd, 'es'); },
  bank_fr(it, wrap, upd) { return bankLike(it, wrap, upd, 'fr'); },
  lbank(it, wrap, upd) { return bankLike(it, wrap, upd, 'listen'); },
  type_es(it, wrap, upd) { return typeLike(it, wrap, upd, 'es'); },
  type_fr(it, wrap, upd) { return typeLike(it, wrap, upd, 'fr'); },
  ltype(it, wrap, upd) { return typeLike(it, wrap, upd, 'listen'); },
  cloze(it, wrap, upd) {
    const s = it.s, toks = tokens(s.es[0]);
    const cand = toks.map((t, i) => [t, i]).filter(([t]) => t.length >= 3);
    const [word, idx] = rnd(cand.length ? cand : toks.map((t, i) => [t, i]));
    const others = uniq(pools().PS.flatMap(x => tokens(x.es[0]))).filter(t => norm(t) !== norm(word) && t.length >= 3 && Math.abs(t.length - word.length) < 4);
    const opts = shuffle([word, ...pick(others, 2)]);
    let k = 0;
    const shown = s.es[0].replace(/[^\s]+/g, m => { const clean = m.replace(/[¿?¡!.,;:"«»]/g, ''); if (clean && k++ === idx) return m.replace(clean, '<span class="blank" id="blank">&nbsp;</span>'); return esc(m); });
    wrap.insertAdjacentHTML('beforeend', `<h2>Complète la phrase</h2><p class="mute" style="margin:0">${esc(s.fr[0])}</p><div class="cloze">${shown}</div>`);
    const ctl = mcqCtl(opts.indexOf(word), s.es[0], { es: s.es[0] });
    optList(wrap, opts.map(esc), i => { ctl.set(i); $('#blank').textContent = opts[i]; upd(); });
    return ctl;
  },
  vtype(it, wrap, upd) { return verbType(it, wrap, upd, 'plain'); },
  vctx(it, wrap, upd) { return verbType(it, wrap, upd, 'ctx'); },
  vlisten(it, wrap, upd) { return verbType(it, wrap, upd, 'listen'); },
  vai(it, wrap, upd) { return verbType(it, wrap, upd, 'ai'); },
  vmcq(it, wrap, upd) {
    const f = C.form(it.v, it.t, it.p);
    const pool = uniq([C.naive(it.v, it.t)[it.p], ...C.conj(it.v, it.t), ...['pres', 'indef', 'imperf', 'fut', 'cond', 'subj'].map(t => C.form(it.v, t, it.p))].filter(x => x && x !== f));
    const opts = shuffle([f, ...pick(pool.filter(x => x !== C.naive(it.v, it.t)[it.p]), 2), ...(C.naive(it.v, it.t)[it.p] !== f ? [C.naive(it.v, it.t)[it.p]] : pick(pool, 1))].filter((x, i, a) => x && a.indexOf(x) === i)).slice(0, 4);
    if (!opts.includes(f)) opts[0] = f;
    wrap.insertAdjacentHTML('beforeend', `<h2>Choisis la bonne forme</h2>${verbCard(it)}`);
    const ctl = mcqCtl(opts.indexOf(f), f);
    optList(wrap, opts.map(o => esc(o)), i => { ctl.set(i); upd(); });
    return { ready: ctl.ready, check: () => verbResult(it, ctl.check().ok, f) };
  },
  vwhich(it, wrap, upd) {
    const f = C.form(it.v, it.t, it.p);
    const lab = (t, p) => `${C.TN[t].fr} · ${C.PRON[p]}`;
    const set = new Map([[lab(it.t, it.p), 1]]);
    const ts = ['pres', 'indef', 'imperf', 'fut', 'cond', 'subj', 'subji', 'perf'];
    let guard = 0;
    while (set.size < 4 && guard++ < 50) { const t = rnd(ts), p = rnd([0, 1, 2, 3, 5]); const g = C.form(it.v, t, p); if (g && g !== f) set.set(lab(t, p), 0); }
    const opts = shuffle(Array.from(set.keys())); const ans = opts.indexOf(lab(it.t, it.p));
    wrap.insertAdjacentHTML('beforeend', `<h2>Quel temps, quelle personne ?</h2><div class="vcard"><span class="mute">${esc(it.v)} · ${esc(C.meaning(it.v))}</span><div class="inf">${esc(f)}</div></div>`);
    const ctl = mcqCtl(ans, lab(it.t, it.p));
    optList(wrap, opts.map(esc), i => { ctl.set(i); upd(); });
    return { ready: ctl.ready, check: () => { const r = verbResult(it, ctl.check().ok, f); r.sol = lab(it.t, it.p) + ' → ' + f; return r; } };
  },
  vtable(it, wrap, upd) {
    const forms = C.conj(it.v, it.t), ps = personsFor(it.t);
    wrap.insertAdjacentHTML('beforeend', `<h2>Conjugue tout le tableau</h2>${verbCard(it, true)}`);
    const box = document.createElement('div'); box.className = 'list';
    box.innerHTML = ps.map(p => `<div class="vrow"><label for="vt${p}">${esc(C.PRON[p])}</label><input id="vt${p}" autocomplete="off" autocapitalize="off" spellcheck="false"></div>`).join('');
    wrap.appendChild(box);
    let last = null; box.addEventListener('focusin', e => { if (e.target.tagName === 'INPUT') last = e.target; });
    wrap.appendChild(accentKeys(() => last || box.querySelector('input')));
    box.oninput = upd;
    box.addEventListener('keydown', e => { if (e.key === 'Enter') { const ins = $$('input', box); const i = ins.indexOf(e.target); if (i < ins.length - 1 && L.phase === 'answer') { e.preventDefault(); e.stopPropagation(); ins[i + 1].focus(); } } }, true);
    return {
      ready: () => $$('input', box).every(x => x.value.trim()), check: skip => {
        let all = true, n = 0;
        for (const p of ps) {
          const inp = $('#vt' + p), g = grade(inp.value, [forms[p]], { es: true, strict: S.set.strict });
          inp.classList.add(g.ok ? 'ok' : 'ko'); inp.disabled = true;
          if (!g.ok) { all = false; inp.insertAdjacentHTML('afterend', `<small>${esc(forms[p])}</small>`); } else n++;
          if (!skip) vsUpdate(it.v, it.t, p, g.ok);
        }
        L.forms += n; S.stats.verbs += n; quest('verbs', n);
        return { ok: all, sol: all ? '' : 'Corrections en rouge dans le tableau.', verb: it.v, why: all ? [] : C.explain(it.v, it.t, ps.find(p => $('#vt' + p).classList.contains('ko'))).lines, es: ps.map(p => forms[p]).join(', ') };
      }
    };
  },
  vcontrast(it, wrap, upd) {
    const [s, v, good, bad, why] = it.r; const opts = shuffle([good, bad]);
    wrap.insertAdjacentHTML('beforeend', `<div class="tag">Indefinido ou imperfecto ?</div><h2>Complète avec ${esc(v)}</h2><div class="cloze">${esc(s).replace('___', '<span class="blank" id="blank">&nbsp;</span>')}</div>`);
    const ctl = mcqCtl(opts.indexOf(good), s.replace('___', good), { es: s.replace('___', good), why: [why] });
    optList(wrap, opts.map(esc), i => { ctl.set(i); $('#blank').textContent = opts[i]; upd(); });
    return ctl;
  },
  story(it, wrap, upd) {
    const q = it.q; wrap.insertAdjacentHTML('beforeend', `<div class="tag">${I.book} Compréhension</div><h2>${esc(q.q)}</h2>`);
    const ctl = mcqCtl(q.a, q.o[q.a]);
    optList(wrap, q.o.map(esc), i => { ctl.set(i); upd(); });
    return ctl;
  },
};
function bankLike(it, wrap, upd, mode) {
  const s = it.s, target = mode === 'es' ? s.fr : s.es;
  const src = mode === 'es' ? s.es[0] : s.fr[0];
  const answer = target[0], toks = tokens(answer);
  const bank = shuffle(toks.concat(distractTokens(answer, mode === 'es' ? 'fr' : 'es', Math.min(5, 2 + Math.ceil(toks.length / 3))))).map((t, i) => ({ t, i }));
  if (mode === 'listen') wrap.insertAdjacentHTML('beforeend', `<h2>Écris ce que tu entends</h2><div class="big-spk"><button class="spk" data-say="${esc(s.es[0])}" aria-label="Écouter">${I.speaker}</button><button class="spk slow" data-say="${esc(s.es[0])}" data-slow="1" aria-label="Écouter lentement">${I.turtle}</button></div>`);
  else wrap.insertAdjacentHTML('beforeend', `<h2>Traduis cette phrase</h2>${bubble(src, mode === 'es')}`);
  bindSay(wrap);
  if (mode !== 'fr') setTimeout(() => say(s.es[0]), 250);
  const line = document.createElement('div'); line.className = 'ansline'; wrap.appendChild(line);
  const bk = document.createElement('div'); bk.className = 'bank'; wrap.appendChild(bk);
  const chosen = [];
  function draw() {
    line.innerHTML = chosen.map((c, j) => `<button class="tile" data-j="${j}">${esc(c.t)}</button>`).join('');
    bk.innerHTML = bank.map((b, j) => `<button class="tile ${chosen.includes(b) ? 'used' : ''}" data-b="${j}" ${j < 9 ? `data-k="${j + 1}"` : ''}>${esc(b.t)}</button>`).join('');
    upd();
  }
  bk.onclick = e => { const b = e.target.closest('[data-b]'); if (!b || L.phase !== 'answer') return; const x = bank[+b.dataset.b]; if (chosen.includes(x)) return; chosen.push(x); sfx('tap'); if (mode !== 'es') say(x.t); draw(); };
  line.onclick = e => { const b = e.target.closest('[data-j]'); if (!b || L.phase !== 'answer') return; chosen.splice(+b.dataset.j, 1); draw(); };
  draw();
  return {
    ready: () => chosen.length > 0, check: () => {
      const typed = chosen.map(c => c.t).join(' ');
      const g = grade(typed, target.concat(altsFor(src)), { es: mode !== 'es', strict: true });
      return { ok: g.ok, sol: answer, es: s.es[0] };
    }
  };
}
function typeLike(it, wrap, upd, mode) {
  const s = it.s, target = mode === 'es' ? s.fr : s.es, src = mode === 'es' ? s.es[0] : s.fr[0];
  if (mode === 'listen') wrap.insertAdjacentHTML('beforeend', `<h2>Écris ce que tu entends</h2><div class="big-spk"><button class="spk" data-say="${esc(s.es[0])}" aria-label="Écouter">${I.speaker}</button><button class="spk slow" data-say="${esc(s.es[0])}" data-slow="1" aria-label="Écouter lentement">${I.turtle}</button></div>`);
  else wrap.insertAdjacentHTML('beforeend', `<h2>${mode === 'es' ? 'Traduis en français' : 'Traduis en espagnol'}</h2>${bubble(src, mode === 'es')}`);
  bindSay(wrap);
  if (mode !== 'fr') setTimeout(() => say(s.es[0]), 250);
  const ta = document.createElement('textarea'); ta.className = 'ans'; ta.id = 'ans'; ta.spellcheck = false; ta.autocapitalize = 'sentences';
  ta.placeholder = mode === 'es' ? 'Écris en français' : 'Escribe en español'; ta.oninput = upd; wrap.appendChild(ta);
  if (mode !== 'es') wrap.appendChild(accentKeys(ta));
  return {
    ready: () => ta.value.trim().length > 0, check: () => {
      const g = grade(ta.value, target.concat(altsFor(src)), { es: mode !== 'es' });
      return { ok: g.ok, accent: g.accent, typo: g.typo, sol: g.best, es: s.es[0], typed: ta.value.trim(), altKey: norm(src) };
    }
  };
}
function verbCard(it, table) {
  const t = C.TN[it.t];
  return `<div class="vcard"><div class="row" style="justify-content:space-between"><div><div class="inf">${esc(it.v)}</div><span class="mute">${esc(C.meaning(it.v))}</span></div><span class="tchip">${esc(t.fr)}</span></div>${table ? '' : `<div style="font-size:20px">${esc(C.PRON[it.p])}</div>`}</div>`;
}
const SUBJ_ES = [['yo'], ['tú'], ['él', 'ella', 'usted'], ['nosotros', 'nosotras'], ['vosotros', 'vosotras'], ['ellos', 'ellas', 'ustedes']];
function verbType(it, wrap, upd, mode) {
  const f = C.form(it.v, it.t, it.p);
  if (mode === 'ctx') {
    if (!it.tpl) { const tp = rnd(C.CTX[it.t] || ['{S} ___.']); it.tpl = tp.replace('{S}', rnd(SUBJ_ES[it.p])); }
    const parts = esc(it.tpl).split('___');
    wrap.insertAdjacentHTML('beforeend', `<h2>Complète la phrase</h2><div class="row"><span class="tchip">${esc(C.TN[it.t].fr)}</span><span class="mute">${esc(it.v)} · ${esc(C.meaning(it.v))}${/^(imp|impn)$/.test(it.t) ? ' · ' + esc(C.PRON[it.p]) : ''}</span></div><div class="cloze">${parts[0]}<input id="ans" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Forme du verbe">${parts[1] || ''}</div>`);
  } else if (mode === 'ai') {
    const parts = esc(it.es).split('___');
    wrap.insertAdjacentHTML('beforeend', `<div class="tag">${I.sparkle} Phrase inédite</div><h2>Complète avec ${esc(it.v)}</h2><p class="mute" style="margin:0">${esc(it.fr)}</p><div class="row"><span class="tchip">${esc(C.TN[it.t].fr)}</span></div><div class="cloze">${parts[0]}<input id="ans" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Forme du verbe">${parts[1] || ''}</div>`);
  } else if (mode === 'listen') {
    wrap.insertAdjacentHTML('beforeend', `<h2>Écris la forme que tu entends</h2><div class="big-spk"><button class="spk" data-say="${esc(f)}" aria-label="Écouter">${I.speaker}</button><button class="spk slow" data-say="${esc(f)}" data-slow="1" aria-label="Écouter lentement">${I.turtle}</button></div><input class="ans" id="ans" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Forme conjuguée">`);
    bindSay(wrap); setTimeout(() => say(f), 250);
  } else {
    wrap.insertAdjacentHTML('beforeend', `<h2>Conjugue</h2>${verbCard(it)}<input class="ans" id="ans" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${esc(C.PRON_S[it.p])} …">`);
  }
  const inp = $('#ans', wrap); inp.oninput = upd;
  wrap.appendChild(accentKeys(inp));
  if (mode !== 'listen') {
    const hb = document.createElement('button'); hb.className = 'link'; hb.type = 'button'; hb.textContent = 'Indice'; hb.style.alignSelf = 'flex-start';
    hb.onclick = () => { L.hint = true; const ex = C.explain(it.v, it.t, it.p).lines; hb.outerHTML = `<p class="mute" style="margin:0">${esc(ex[ex.length - 1] || '')}${f.length > 3 ? ' · commence par « ' + esc(f.split(' ').pop().slice(0, 2)) + ' »' : ''}</p>`; };
    wrap.appendChild(hb);
  }
  return {
    ready: () => inp.value.trim().length > 0, check: skip => {
      const g = grade(inp.value, [f], { es: true, strict: S.set.strict });
      const r = verbResult(it, skip ? false : g.ok, f, skip);
      if (g.accent && !g.ok) r.extra = 'Presque : seul l’accent manque, et en espagnol il change le sens (hablo ≠ habló).';
      r.typed = inp.value; if (mode === 'ctx') r.es = it.tpl.replace('___', f); if (mode === 'ai') { r.es = it.es.replace('___', f); }
      return r;
    }
  };
}
function verbResult(it, ok, f, skip) {
  if (!skip) vsUpdate(it.v, it.t, it.p, ok, L.hint);
  if (ok) { L.forms++; S.stats.verbs++; quest('verbs', 1); }
  return { ok, sol: f, es: f, verb: it.v, why: ok ? [] : C.explain(it.v, it.t, it.p).lines };
}

/* tableau complet d’un verbe */
function verbTable(v, focus) {
  const tags = C.irregularity(v);
  const rows = C.TENSES.map(t => {
    const fs = C.conj(v, t.id), nv = C.naive(v, t.id);
    if (fs.every(x => x == null)) return '';
    return `<details ${t.id === focus || (!focus && t.id === 'pres') ? 'open' : ''}><summary style="cursor:pointer;padding:8px 0;font-weight:900">${esc(t.fr)} <span class="mute">· ${esc(t.es)}</span></summary><table class="ctable">${fs.map((f, p) => f == null || (!S.set.vos && p === 4) ? '' : `<tr><td>${esc(C.PRON[p])}</td><td class="${f !== nv[p] ? 'irr' : ''}"><button class="link" style="text-transform:none;font-size:16px;color:inherit;padding:0;min-height:34px" data-say="${esc(f)}">${esc(f)}</button></td></tr>`).join('')}</table></details>`;
  }).join('');
  const b = modal(`<h2>${esc(v)}</h2><p style="margin:0">${esc(C.meaning(v))}</p><div class="chips">${tags.map(t => `<span class="ch2" style="min-height:0">${esc(t)}</span>`).join('')}</div>
  <p class="mute" style="margin:0">Participe : <b>${esc(C.pp(v))}</b> · Gérondif : <b>${esc(C.ger(v))}</b>. En orange : les formes qui s’écartent du modèle régulier.</p>${rows}
  <button class="btn wide" id="vtgo">S’entraîner sur ${esc(v)}</button>`);
  bindSay(b);
  b.querySelector('#vtgo').onclick = () => { closeModal(); if (L) return; startLesson({ title: v, kind: 'verbs', items: buildVerbLesson({ verbs: [v], tenses: ['pres', 'indef', 'imperf', 'fut', 'subj', 'perf'], n: 14 }) }); };
}

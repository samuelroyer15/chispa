/* Chispa — noyau : utilitaires, icônes, état, sauvegarde, gamification */
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const rnd = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = (a, n) => shuffle(a).slice(0, n);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const uniq = a => Array.from(new Set(a));
function dayKey(d = new Date()) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function dayNum(k) { const [y, m, d] = k.split('-').map(Number); return Math.round(new Date(y, m - 1, d).getTime() / 864e5); }
function keyFromNum(n) { const d = new Date(n * 864e5); return dayKey(new Date(d.getFullYear(), d.getMonth(), d.getDate() + (d.getHours() > 12 ? 1 : 0))); }
const today = () => dayKey();
const todayN = () => dayNum(dayKey());
function weekStart(d = new Date()) { const t = new Date(d.getFullYear(), d.getMonth(), d.getDate()); t.setDate(t.getDate() - (t.getDay() + 6) % 7); return t; }
const weekKey = () => dayKey(weekStart());
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function hash(s) { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }

/* comparaison de réponses */
const stripAcc = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '');
function norm(s) { return String(s).toLowerCase().replace(/[’`]/g, "'").replace(/[¿?¡!.,;:"«»()…—–-]/g, ' ').replace(/\s+/g, ' ').trim(); }
const SUBJ = /^(yo|tú|tu|él|el|ella|usted|nosotros|nosotras|vosotros|vosotras|ellos|ellas|ustedes) /;
function lev(a, b) {
  if (a === b) return 0; const m = a.length, n = b.length; if (!m || !n) return m || n;
  let p = Array.from({ length: n + 1 }, (_, i) => i);
  for (let i = 1; i <= m; i++) { const c = [i]; for (let j = 1; j <= n; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; }
  return p[n];
}
/* renvoie {ok, accent, typo, best} */
function grade(input, answers, { es = false, strict = false } = {}) {
  let a = norm(input); if (!a) return { ok: false, best: answers[0] };
  const cands = answers.map(norm);
  const variants = x => es ? [x, x.replace(SUBJ, '')] : [x];
  for (const c of cands) for (const v of variants(c)) for (const w of variants(a)) if (v === w) return { ok: true, best: answers[cands.indexOf(c)] };
  for (const c of cands) for (const v of variants(c)) for (const w of variants(a)) if (stripAcc(v) === stripAcc(w)) return { ok: !strict, accent: true, best: answers[cands.indexOf(c)] };
  if (!strict) for (const c of cands) for (const v of variants(c)) for (const w of variants(a)) {
    const d = lev(stripAcc(v), stripAcc(w)); if (v.length > 6 && d <= (v.length > 18 ? 2 : 1)) return { ok: true, typo: true, best: answers[cands.indexOf(c)] };
  }
  let best = answers[0], bd = 1e9; cands.forEach((c, i) => { const d = lev(c, a); if (d < bd) { bd = d; best = answers[i]; } });
  return { ok: false, best };
}

/* icônes */
const sv = (b, vb = '0 0 24 24') => `<svg viewBox="${vb}" aria-hidden="true">${b}</svg>`;
const I = {
  home: sv('<path fill="currentColor" d="M3 11 12 3l9 8v9a1.5 1.5 0 0 1-1.5 1.5H15v-6H9v6H4.5A1.5 1.5 0 0 1 3 20z"/>'),
  verbs: sv('<rect x="2" y="3" width="20" height="18" rx="5" fill="currentColor"/><text x="12" y="16.5" text-anchor="middle" font-size="10.5" font-weight="900" fill="#fff" font-family="Nunito,sans-serif">-ar</text>'),
  practice: sv('<g fill="currentColor"><rect x="1.5" y="8" width="4" height="8" rx="1.5"/><rect x="18.5" y="8" width="4" height="8" rx="1.5"/><rect x="5" y="5.5" width="4" height="13" rx="1.5"/><rect x="15" y="5.5" width="4" height="13" rx="1.5"/><rect x="8" y="10.5" width="8" height="3" rx="1"/></g>'),
  league: sv('<path fill="currentColor" d="M12 2 4 5v6c0 5 3.4 9.3 8 11 4.6-1.7 8-6 8-11V5z"/><path fill="#fff" opacity=".45" d="M12 6.5l1.5 3.2 3.4.4-2.5 2.3.7 3.4L12 14.1 8.9 15.8l.7-3.4-2.5-2.3 3.4-.4z"/>'),
  quests: sv('<path fill="currentColor" d="M3 10h18v9.5A1.5 1.5 0 0 1 19.5 21h-15A1.5 1.5 0 0 1 3 19.5z"/><path fill="currentColor" opacity=".75" d="M3 10V8a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4v2z"/><rect x="10" y="9" width="4" height="5" rx="1" fill="#fff" opacity=".8"/>'),
  shop: sv('<path fill="currentColor" d="M5 8h14l-1 12.5a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 6 20.5z"/><path d="M8.5 10V7a3.5 3.5 0 0 1 7 0v3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'),
  profile: sv('<circle cx="12" cy="8" r="4.5" fill="currentColor"/><path fill="currentColor" d="M3.5 21a8.5 8.5 0 0 1 17 0z"/>'),
  fire: sv('<path fill="currentColor" d="M12.5 1.5c.6 3.6 5.5 6.2 5.5 12.2a6 6 0 0 1-12 0c0-2.6 1.3-4.4 2.6-5.6-.1 2.2.9 3.6 2.2 3.9-1-3.6.2-7.3 1.7-10.5z"/><path fill="#fff" opacity=".55" d="M12 21a3 3 0 0 1-3-3c0-1.8 1.4-2.7 2.2-4 .6 1.3 3.8 2.3 3.8 4a3 3 0 0 1-3 3z"/>'),
  gem: sv('<path fill="currentColor" d="M6.5 3h11L22 9 12 21.5 2 9z"/><path fill="#fff" opacity=".4" d="M2 9h20L12 21.5zM6.5 3 9 9h6l2.5-6z"/>'),
  heart: sv('<path fill="currentColor" d="M12 21.2S2.8 15.6 2.8 9.2A4.9 4.9 0 0 1 12 6.6a4.9 4.9 0 0 1 9.2 2.6c0 6.4-9.2 12-9.2 12z"/><ellipse cx="7.5" cy="9" rx="2" ry="1.3" fill="#fff" opacity=".5" transform="rotate(-35 7.5 9)"/>'),
  x: sv('<path d="M5 5l14 14M19 5 5 19" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>'),
  speaker: sv('<path fill="currentColor" d="M3 9h4l5.5-4.5v15L7 15H3z"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>'),
  turtle: sv('<ellipse cx="11" cy="13" rx="7" ry="5" fill="currentColor"/><circle cx="19.5" cy="12" r="2.5" fill="currentColor"/><rect x="5" y="16" width="3" height="4" rx="1.4" fill="currentColor"/><rect x="13" y="16" width="3" height="4" rx="1.4" fill="currentColor"/><path d="M7 13h8M11 9v8" stroke="#fff" stroke-width="1.2" opacity=".6"/>'),
  check: sv('<path d="M4.5 12.5l5 5L20 7" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>'),
  star: sv('<path fill="currentColor" d="M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.6L12 17.1l-5.9 3.3 1.3-6.6L2.5 9.3l6.6-.8z"/>'),
  lock: sv('<rect x="4.5" y="10.5" width="15" height="11" rx="2.5" fill="currentColor"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" fill="none" stroke="currentColor" stroke-width="2.6"/>'),
  trophy: sv('<path fill="currentColor" d="M7 3h10v6a5 5 0 0 1-10 0z"/><path d="M7 5H4v2a3 3 0 0 0 3 3M17 5h3v2a3 3 0 0 1-3 3" fill="none" stroke="currentColor" stroke-width="2"/><rect x="10.5" y="13.5" width="3" height="4" fill="currentColor"/><rect x="7" y="17.5" width="10" height="3.5" rx="1" fill="currentColor"/>'),
  book: sv('<path fill="currentColor" d="M4 4.5A1.5 1.5 0 0 1 5.5 3H11v17H5.5A1.5 1.5 0 0 1 4 18.5zM13 3h5.5A1.5 1.5 0 0 1 20 4.5v14a1.5 1.5 0 0 1-1.5 1.5H13z"/>'),
  bolt: sv('<path fill="currentColor" d="M13.5 2 4 13.5h6.5L9.5 22 20 9.5h-6.5z"/>'),
  sparkle: sv('<path fill="currentColor" d="M12 2c.8 4.6 2.4 6.2 7 7-4.6.8-6.2 2.4-7 7-.8-4.6-2.4-6.2-7-7 4.6-.8 6.2-2.4 7-7z"/><path fill="currentColor" d="M19 14c.4 2.2 1 2.8 3 3.2-2 .4-2.6 1-3 3.2-.4-2.2-1-2.8-3-3.2 2-.4 2.6-1 3-3.2z"/>'),
  pen: sv('<path fill="currentColor" d="M15.5 3.5l5 5L9 20H4v-5z"/>'),
  snow: sv('<path d="M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>'),
  clock: sv('<circle cx="12" cy="12" r="9.5" fill="currentColor"/><path d="M12 6.5V12l3.5 2" stroke="#fff" stroke-width="2.2" fill="none" stroke-linecap="round"/>'),
  plus: sv('<path d="M12 4v16M4 12h16" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>'),
  trash: sv('<path fill="currentColor" d="M5 7h14l-1.2 13.5a1.5 1.5 0 0 1-1.5 1.5H7.7a1.5 1.5 0 0 1-1.5-1.5zM9 3h6l1 2h4v2H4V5h4z"/>'),
  back: sv('<path d="M15 4l-8 8 8 8" stroke="currentColor" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'),
  ear: sv('<path fill="currentColor" d="M12 2a7 7 0 0 0-7 7c0 2 .8 3.2 1.6 4.4.7 1 1.4 2 1.4 3.6a5 5 0 0 0 9.4 2.4l-1.8-.9A3 3 0 0 1 10 17c0-2.2-1-3.6-1.8-4.7C7.5 11.3 7 10.5 7 9a5 5 0 0 1 10 0h2a7 7 0 0 0-7-7z"/><circle cx="12" cy="9.5" r="2" fill="currentColor"/>'),
  brain: sv('<path fill="currentColor" d="M9 3a3 3 0 0 0-3 3 3 3 0 0 0-2.5 4.6A3.5 3.5 0 0 0 5 17a3 3 0 0 0 3 3.5c1 0 2-.5 2.5-1.3V4.4A3 3 0 0 0 9 3zm6 0a3 3 0 0 1 3 3 3 3 0 0 1 2.5 4.6A3.5 3.5 0 0 1 19 17a3 3 0 0 1-3 3.5c-1 0-2-.5-2.5-1.3V4.4A3 3 0 0 1 15 3z"/>'),
  target: sv('<circle cx="12" cy="12" r="10" fill="currentColor"/><circle cx="12" cy="12" r="6.5" fill="#fff" opacity=".55"/><circle cx="12" cy="12" r="3" fill="currentColor"/>'),
  table: sv('<rect x="3" y="3" width="18" height="18" rx="3" fill="currentColor"/><path d="M3 9h18M3 15h18M10 3v18" stroke="#fff" stroke-width="1.6" opacity=".7"/>'),
  chat: sv('<path fill="currentColor" d="M4 4h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-5 4v-4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z"/>'),
  copy: sv('<rect x="8" y="8" width="13" height="13" rx="2.5" fill="currentColor"/><path d="M5 16H4.5A1.5 1.5 0 0 1 3 14.5v-10A1.5 1.5 0 0 1 4.5 3h10A1.5 1.5 0 0 1 16 4.5V5" fill="none" stroke="currentColor" stroke-width="2"/>'),
  chest: sv('<path fill="#c97a2b" d="M6 30h52v24a4 4 0 0 1-4 4H10a4 4 0 0 1-4-4z"/><path fill="#e0953e" d="M6 30V22a10 10 0 0 1 10-10h32a10 10 0 0 1 10 10v8z"/><path fill="#ffc94a" d="M6 28h52v5H6zM28 26h8v12h-8z"/><rect x="30" y="30" width="4" height="5" rx="1" fill="#8a4f16"/><path fill="#a3611f" d="M14 12h4v46h-4zM46 12h4v46h-4z" opacity=".55"/>', '0 0 64 64'),
  chestOpen: sv('<path fill="#c97a2b" d="M6 32h52v22a4 4 0 0 1-4 4H10a4 4 0 0 1-4-4z"/><path fill="#7a4512" d="M9 32h46l-4-8H13z"/><path fill="#e0953e" d="M8 24 14 6h36l6 18z" opacity=".8"/><path fill="#ffc94a" d="M6 30h52v5H6z"/><path fill="#1e9bf0" d="M24 26l4-6h8l4 6-8 6z"/>', '0 0 64 64'),
  flag: sv('<rect width="36" height="26" rx="5" fill="#c60b1e"/><rect y="6.5" width="36" height="13" fill="#ffc400"/>', '0 0 36 26'),
};

/* mascotte originale : Chispa, petit piment */
function mascot(mood = 'happy', w = 110) {
  const eyes = mood === 'sad'
    ? '<path d="M38 55l14 5M84 55l-14 5" stroke="#3b1a10" stroke-width="3.5" stroke-linecap="round"/><ellipse cx="47" cy="68" rx="8" ry="9" fill="#fff"/><ellipse cx="75" cy="68" rx="8" ry="9" fill="#fff"/><circle cx="47" cy="71" r="4.5" fill="#2b1a14"/><circle cx="75" cy="71" r="4.5" fill="#2b1a14"/>'
    : mood === 'cheer'
      ? '<path d="M39 68q8-10 16 0M67 68q8-10 16 0" stroke="#2b1a14" stroke-width="5" fill="none" stroke-linecap="round"/>'
      : '<ellipse cx="47" cy="66" rx="9" ry="11" fill="#fff"/><ellipse cx="75" cy="66" rx="9" ry="11" fill="#fff"/><circle cx="49" cy="68" r="5.5" fill="#2b1a14"/><circle cx="77" cy="68" r="5.5" fill="#2b1a14"/><circle cx="51" cy="65.5" r="1.8" fill="#fff"/><circle cx="79" cy="65.5" r="1.8" fill="#fff"/>';
  const mouth = mood === 'sad' ? '<path d="M52 93q9-7 18 0" stroke="#3b1a10" stroke-width="4" fill="none" stroke-linecap="round"/>'
    : mood === 'cheer' ? '<path d="M46 84q15 22 30 0z" fill="#5a1708"/><path d="M52 92q9 6 18 0" fill="#ff8a8a"/>'
      : '<path d="M50 86q11 10 22 0" stroke="#3b1a10" stroke-width="4" fill="none" stroke-linecap="round"/>';
  const arms = mood === 'cheer' ? '<path d="M24 76Q8 64 10 46M98 76q16-12 14-30" stroke="#e0462a" stroke-width="7" fill="none" stroke-linecap="round"/>' : '<path d="M24 86q-10 6-12 16M98 86q10 6 12 16" stroke="#e0462a" stroke-width="7" fill="none" stroke-linecap="round"/>';
  return `<svg viewBox="0 0 122 150" width="${w}" aria-hidden="true"><ellipse cx="61" cy="143" rx="34" ry="6" fill="#000" opacity=".1"/>${arms}
  <path d="M61 30C30 26 18 54 22 86c4 30 26 50 39 52 14-2 36-22 40-52 4-32-9-60-40-56z" fill="#ff5a36"/>
  <path d="M61 30c21-2 36 18 40 40-6 34-22 58-40 68 18-16 26-44 22-70-2-18-10-32-22-38z" fill="#d9401f" opacity=".55"/>
  <ellipse cx="40" cy="48" rx="8" ry="13" fill="#fff" opacity=".35" transform="rotate(25 40 48)"/>
  <path d="M42 32q19-12 38 0-8 8-19 6-11 2-19-6z" fill="#2f9e44"/><path d="M61 30q-2-14 10-24" stroke="#2f9e44" stroke-width="7" fill="none" stroke-linecap="round"/>
  ${eyes}<ellipse cx="36" cy="82" rx="7" ry="4.5" fill="#ff9e9e" opacity=".8"/><ellipse cx="86" cy="82" rx="7" ry="4.5" fill="#ff9e9e" opacity=".8"/>${mouth}</svg>`;
}

/* ——— état ——— */
const HEART_MS = 4 * 3600e3;
const LEAGUES = [['Bronze', '#cd7f32'], ['Argent', '#9aa5b1'], ['Or', '#f5b301'], ['Saphir', '#1e6fd9'], ['Rubis', '#e0115f'], ['Émeraude', '#0fa968'], ['Améthyste', '#9b51e0'], ['Perle', '#d8b4a0'], ['Obsidienne', '#3b3f46'], ['Diamant', '#4fd1ff']];
function freshState() {
  return {
    v: 1, created: Date.now(), updated: 0, name: 'Moi',
    xp: 0, gems: 500, hearts: 5, heartsAt: Date.now(), streak: 0, best: 0, lastDay: null, freezes: 1, frozen: [], hist: {}, mins: {},
    goal: 20, set: { sound: true, hearts: true, vos: true, strict: true, listen: true, rate: 0.95, type: 1 },
    nodes: {}, chests: {}, vnodes: {}, words: {}, ex: {}, placed: null, miss: [], alts: {}, noListenUntil: 0,
    quests: null, qdone: {}, league: null, boost: 0, wager: null,
    stats: { lessons: 0, perfect: 0, verbs: 0, ok: 0, ko: 0, combo: 0, ach: {}, listen: 0, top3: 0 },
    vsel: { verbs: ['ser', 'estar', 'ir', 'tener', 'hacer', 'poder', 'decir', 'querer', 'hablar', 'comer', 'vivir', 'venir'], tenses: ['pres', 'indef', 'imperf'], len: 15, modes: ['type', 'mcq', 'ctx', 'table'] },
    cverbs: {},
  };
}
let S = freshState();
let VS = {};     // répétition espacée des verbes : VS[temps]['verbe.p'] = [boîte, échéance, ok, ko]
let CUST = [];   // leçons générées
const VS_U = {}; // horodatage par temps

function migrate(s) {
  const f = freshState();
  const o = Object.assign(f, s || {});
  o.set = Object.assign(freshState().set, o.set || {});
  o.stats = Object.assign(freshState().stats, o.stats || {});
  o.vsel = Object.assign(freshState().vsel, o.vsel || {});
  return o;
}

/* ——— sauvegarde : localStorage immédiat + base du compte ——— */
const DB = { db: null, base: '', ok: false, dirty: new Set(), busy: {}, again: {}, t: 0, state: 'local' };
function lsGet(k) { try { const v = localStorage.getItem('chispa:' + k); return v ? JSON.parse(v) : null; } catch (e) { return null; } }
function lsSet(k, v) { try { localStorage.setItem('chispa:' + k, JSON.stringify(v)); } catch (e) { } }
function loadLocal() {
  const p = lsGet('prog'); if (p) S = migrate(p);
  const v = lsGet('vs'); if (v) { VS = v.d || {}; Object.assign(VS_U, v.u || {}); }
  const c = lsGet('custom'); if (c) CUST = c;
  Conj.setCustom(S.cverbs);
  loadVoices();
}
function save(...keys) {
  if (!keys.length) keys = ['prog'];
  for (const k of keys) { DB.dirty.add(k); if (k === 'prog') S.updated = Date.now(); else if (k.startsWith('vs:')) VS_U[k.slice(3)] = Date.now(); }
  clearTimeout(DB.t); DB.t = setTimeout(flush, 900);
}
function flush() {
  clearTimeout(DB.t);
  lsSet('prog', S); lsSet('vs', { d: VS, u: VS_U }); lsSet('custom', CUST);
  if (!DB.ok) return;
  for (const k of Array.from(DB.dirty)) { DB.dirty.delete(k); writeDoc(k); }
}
function docOf(k) {
  if (k === 'prog') return [DB.base + '/prog', () => ({ u: S.updated, j: JSON.stringify(S) })];
  if (k.startsWith('vs:')) { const t = k.slice(3); return [DB.base + '/lists/vs/' + t, () => ({ u: VS_U[t] || 0, t, j: JSON.stringify(VS[t] || {}) })]; }
  if (k.startsWith('cu:')) { const id = k.slice(3); return [DB.base + '/lists/custom/' + id, () => { const c = CUST.find(x => x.id === id); return c ? { u: c.u || 0, j: JSON.stringify(c) } : null; }]; }
}
function writeDoc(k) {
  if (DB.busy[k]) { DB.again[k] = true; return; }
  const [path, get] = docOf(k); const data = get();
  DB.busy[k] = true; setSync('saving');
  const op = data ? DB.db.doc(path).set(data) : DB.db.doc(path).delete();
  Promise.resolve(op).then(() => setSync('ok'), () => setSync('err')).finally(() => {
    DB.busy[k] = false; if (DB.again[k]) { DB.again[k] = false; writeDoc(k); }
  });
}
function setSync(s) { DB.state = s; const el = $('#syncst'); if (el) el.textContent = syncLabel(); }
function syncLabel() { return { local: 'Sauvegarde sur cet appareil seulement', saving: 'Sauvegarde…', ok: 'Progression sauvegardée dans ton compte', err: 'Échec de la sauvegarde en ligne, nouvel essai à la prochaine action' }[DB.state] || ''; }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); });

async function dbInit() {
  try {
    const c = window.claude; if (!c || !c.use) return;
    const [db, user] = await Promise.all([c.use('db'), c.use('user')]);
    if (!db || !user) return;
    const id = await user.id(); if (!id) return;
    DB.db = db; DB.base = 'data/users/' + id;
    let to; const timeout = new Promise((_, rej) => { to = setTimeout(() => rej(new Error('timeout')), 10000); });
    const [p, vs, cu] = await Promise.race([Promise.all([db.doc(DB.base + '/prog').get(), db.collection(DB.base + '/lists/vs').get(), db.collection(DB.base + '/lists/custom').get()]), timeout]);
    clearTimeout(to);
    if (!p.exists && p.metadata && p.metadata.fromCache) return;
    let changed = false;
    if (p.exists) {
      const r = JSON.parse(p.data().j || '{}');
      if ((r.updated || 0) > (S.updated || 0)) { S = migrate(r); Conj.setCustom(S.cverbs); changed = true; } else if ((S.updated || 0) > (r.updated || 0)) DB.dirty.add('prog');
    } else if (S.updated) DB.dirty.add('prog');
    const seen = new Set();
    for (const d of vs.docs || []) {
      const x = d.data(); const t = x.t || d.id; seen.add(t);
      if ((x.u || 0) > (VS_U[t] || 0)) { VS[t] = JSON.parse(x.j || '{}'); VS_U[t] = x.u; changed = true; } else if ((VS_U[t] || 0) > (x.u || 0)) DB.dirty.add('vs:' + t);
    }
    for (const t in VS) if (!seen.has(t)) DB.dirty.add('vs:' + t);
    const rem = new Map();
    for (const d of cu.docs || []) { const x = d.data(); try { const c = JSON.parse(x.j); rem.set(c.id, c); } catch (e) { } }
    for (const c of CUST) if (!rem.has(c.id)) DB.dirty.add('cu:' + c.id); else if ((c.u || 0) < (rem.get(c.id).u || 0)) { Object.assign(c, rem.get(c.id)); changed = true; }
    for (const [cid, c] of rem) if (!CUST.find(x => x.id === cid)) { CUST.push(c); changed = true; }
    DB.ok = true; setSync('ok');
    if (DB.dirty.size) flush(); else lsSet('prog', S);
    if (changed) { dailyRollover(); render(); }
  } catch (e) { setSync('local'); }
}

/* ——— audio : voix espagnole + effets ——— */
let esVoice = null, ttsCap = null, AC = null;
let ES_VOICES = [];
function voiceScore(v) {
  const id = (v.name + ' ' + v.voiceURI).toLowerCase(); let s = 0;
  if (/^es[-_]es/i.test(v.lang)) s += 10; else if (/^es/i.test(v.lang)) s += 6;
  if (/premium/.test(id)) s += 9; else if (/enhanced|amélior|mejorad|neural|natural/.test(id)) s += 6;
  if (/google|mónica|monica|jorge|paulina|helena|elvira|alvaro|marisol|jimena|lucia|lucía/.test(id)) s += 2;
  if (/eloquence|compact|grandma|grandpa|abuel|rocko|shelley|flo|reed|sandy/.test(id)) s -= 8;
  return s;
}
function loadVoices() {
  if (!('speechSynthesis' in window)) return;
  ES_VOICES = speechSynthesis.getVoices().filter(v => /^es/i.test(v.lang)).sort((a, b) => voiceScore(b) - voiceScore(a));
  const want = typeof S !== 'undefined' && S.set && S.set.voice;
  esVoice = (want && ES_VOICES.find(v => v.voiceURI === want)) || ES_VOICES[0] || null;
}
if ('speechSynthesis' in window) { loadVoices(); speechSynthesis.onvoiceschanged = loadVoices; }
const canSpeak = () => !!(esVoice || ttsCap);
const listenOn = () => canSpeak() && S.set.listen && Date.now() > (S.noListenUntil || 0);
function say(text, slow) {
  text = String(text).replace(/_+/g, '…');
  const G = window.CHISPA_TTS;
  if (G && G.on()) { G.speak(text.replace(/…/g, ' '), (slow ? 0.7 : 1) * S.set.rate).catch(() => sayLocal(text, slow)); return; }
  sayLocal(text, slow);
}
function sayLocal(text, slow) {
  try { window.CHISPA_AUDIO && window.CHISPA_AUDIO('playback'); } catch (e) { }
  if (esVoice) {
    try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.voice = esVoice; u.lang = esVoice.lang; u.rate = (slow ? 0.6 : 1) * S.set.rate; speechSynthesis.speak(u); return; } catch (e) { }
  }
  if (ttsCap) ttsCap.speak(text, { language: 'es', rate: slow ? 0.7 : clamp(S.set.rate, 0.7, 1.5) }).catch(() => { });
}
function sfx(kind) {
  if (!S.set.sound) return;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    const notes = { ok: [[660, 0], [990, .09]], ko: [[200, 0], [150, .12]], done: [[523, 0], [659, .1], [784, .2], [1046, .32]], tap: [[520, 0]], gem: [[1200, 0], [1600, .07]] }[kind] || [];
    const t0 = AC.currentTime;
    for (const [f, d] of notes) {
      const o = AC.createOscillator(), g = AC.createGain();
      o.type = kind === 'ko' ? 'square' : 'sine'; o.frequency.value = f;
      const len = kind === 'tap' ? .05 : .16;
      g.gain.setValueAtTime(0.0001, t0 + d); g.gain.exponentialRampToValueAtTime(kind === 'ko' ? .06 : .18, t0 + d + .015); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d + len);
      o.connect(g).connect(AC.destination); o.start(t0 + d); o.stop(t0 + d + len + .02);
    }
  } catch (e) { }
}

/* ——— cœurs ——— */
function regenHearts() {
  if (S.hearts >= 5) { S.heartsAt = Date.now(); return; }
  const n = Math.floor((Date.now() - S.heartsAt) / HEART_MS);
  if (n > 0) { S.hearts = Math.min(5, S.hearts + n); S.heartsAt += n * HEART_MS; }
}
const heartsOn = () => false;
function nextHeartIn() { const ms = S.heartsAt + HEART_MS - Date.now(); const h = Math.floor(ms / 3600e3), m = Math.ceil(ms % 3600e3 / 60e3); return h ? `${h} h ${m} min` : `${m} min`; }

/* ——— série ——— */
function dailyRollover() {
  regenHearts();
  const t = todayN();
  if (S.lastDay) {
    const gap = t - dayNum(S.lastDay);
    if (gap > 1) {
      const missed = gap - 1;
      if (S.streak > 0 && S.freezes >= missed) {
        for (let i = 1; i <= missed; i++) S.frozen.push(keyFromNum(dayNum(S.lastDay) + i));
        S.freezes -= missed; S.lastDay = keyFromNum(t - 1);
      } else if (S.streak > 0) {
        S.streak = 0; if (S.wager) S.wager = null;
      }
    }
  }
  ensureQuests(); ensureLeague();
}
const pendingNotes = [];
function practicedToday() { return S.lastDay === today(); }
function extendStreak() {
  if (S.lastDay === today()) return false;
  S.streak += 1; S.lastDay = today(); S.best = Math.max(S.best, S.streak);
  if (S.wager && S.streak - S.wager.start >= 7) { S.gems += 100; pendingNotes.push('Pari de série gagné : +100 gemmes !'); S.wager = null; }
  return true;
}

/* ——— XP et objectif ——— */
const boostOn = () => Date.now() < (S.boost || 0);
function todayXP() { return S.hist[today()] || 0; }
function addXP(n) {
  if (boostOn()) n *= 2;
  const before = todayXP();
  S.xp += n; S.hist[today()] = before + n; S.league.xp += n;
  quest('xp', n);
  return n;
}

/* ——— quêtes ——— */
const QPOOL = [
  { id: 'lessons', t: n => `Terminer ${n} leçons`, n: [2, 3] },
  { id: 'verbs', t: n => `Conjuguer correctement ${n} formes`, n: [20, 30, 40] },
  { id: 'perfect', t: n => `Finir ${n} leçon${n > 1 ? 's' : ''} sans faute`, n: [1, 2] },
  { id: 'combo', t: n => `Enchaîner ${n} bonnes réponses`, n: [10, 15] },
  { id: 'acc', t: n => `Finir ${n} leçons avec au moins 90 % de réussite`, n: [2] },
  { id: 'listen', t: n => `Réussir ${n} exercices d’écoute`, n: [5, 8] },
  { id: 'time', t: n => `Apprendre pendant ${n} minutes`, n: [5, 10] },
  { id: 'review', t: n => `Corriger ${n} anciennes erreurs`, n: [3, 5] },
];
function ensureQuests() {
  const d = today(); if (S.quests && S.quests.day === d) return;
  const r = mulberry(hash(d + S.created));
  const pool = QPOOL.filter(q => q.id !== 'listen' || canSpeak()).slice();
  const list = [{ id: 'xp', n: S.goal, p: 0 }];
  while (list.length < 3) { const q = pool.splice(Math.floor(r() * pool.length), 1)[0]; list.push({ id: q.id, n: q.n[Math.floor(r() * q.n.length)], p: 0 }); }
  S.quests = { day: d, list, chest: false };
}
function questTitle(q) { return q.id === 'xp' ? `Gagner ${q.n} XP` : QPOOL.find(x => x.id === q.id).t(q.n); }
function quest(id, amount, max) {
  return; // quêtes retirées
  ensureQuests();
  for (const q of S.quests.list) if (q.id === id && q.p < q.n) {
    q.p = max ? Math.max(q.p, amount) : q.p + amount;
    if (q.p >= q.n) { q.p = q.n; S.gems += 10; S.stats.quests = (S.stats.quests || 0) + 1; pendingNotes.push(`Quête terminée : ${questTitle(q)} (+10 gemmes)`); }
  }
}

/* ——— ligues (adversaires simulés) ——— */
const BOTN = ['Lucía', 'Mateo', 'Inès', 'Hugo', 'Valentina', 'Noah', 'Camila', 'Léa', 'Diego', 'Jade', 'Sofía', 'Tom', 'Martina', 'Louis', 'Elena', 'Nathan', 'Paula', 'Chloé', 'Pablo', 'Manon', 'Javier', 'Emma', 'Álvaro', 'Zoé', 'Carmen', 'Raphaël', 'Daniela', 'Lina', 'Andrés', 'Rose'];
const AVC = ['#ff6b4a', '#12a594', '#2f80ed', '#9b51e0', '#f5a300', '#e0115f', '#0fa968', '#1e9bf0'];
function ensureLeague() {
  const wk = weekKey();
  if (!S.league) { S.league = { week: wk, tier: 0, xp: 0, seed: hash(wk + Math.random()), best: 0, res: null }; return; }
  if (S.league.week === wk) return;
  const board = leagueBoard(true); const rank = board.findIndex(b => b.me) + 1;
  const L = S.league; let res = { tier: L.tier, rank, move: 0 };
  if (L.xp > 0) {
    if (rank <= 5 && L.tier < LEAGUES.length - 1) { L.tier++; res.move = 1; S.gems += 50; }
    else if (rank > 16 && L.tier > 0) { L.tier--; res.move = -1; }
    if (rank <= 3) S.stats.top3++;
  }
  L.best = Math.max(L.best || 0, L.tier);
  Object.assign(L, { week: wk, xp: 0, seed: hash(wk + Math.random()), res });
}
function leagueBoard(final) {
  const L = S.league, r = mulberry(L.seed);
  const ws = weekStart(new Date(dayNum(L.week) * 864e5 + 43200e3));
  const el = final ? 7 : clamp((Date.now() - ws.getTime()) / 864e5, 0, 7);
  const names = BOTN.slice().sort((x, y) => hash(L.seed + x) - hash(L.seed + y)).slice(0, 19);
  const rows = names.map((n, i) => {
    const rate = (14 + L.tier * 9) * (0.25 + r() * 1.6); const lazy = r() < .2 ? 0.15 : 1; const start = r() * 2;
    const xp = Math.round(Math.max(0, el - start) * rate * lazy + (r() < .5 ? r() * 15 : 0) * Math.min(1, el));
    return { n, xp, c: AVC[i % AVC.length] };
  });
  rows.push({ n: S.name || 'Moi', xp: L.xp, me: true, c: 'var(--brand)' });
  return rows.sort((a, b) => b.xp - a.xp || (a.me ? -1 : 1));
}
function weekLeft() { const end = weekStart(); end.setDate(end.getDate() + 7); const ms = end - Date.now(); const d = Math.floor(ms / 864e5), h = Math.floor(ms % 864e5 / 3600e3); return d ? `${d} j ${h} h` : `${h} h`; }

/* ——— mots appris ——— */
function wordSeen(es, fr, ok) {
  const w = S.words[es] || (S.words[es] = { s: 0, d: today(), fr, n: 0 });
  w.n++; w.fr = fr; w.d = today(); w.s = clamp(w.s + (ok ? 1 : -1), 0, 5);
}
function wordStrength(w) { const age = todayN() - dayNum(w.d); return clamp(w.s - Math.floor(age / (2 + w.s * 2)), 0, 5); }

/* ——— répétition espacée des verbes ——— */
const IV = [0, 1, 2, 4, 8, 16, 40];
function vsKey(v, p) { return v + '.' + p; }
function vsGet(v, t, p) { return (VS[t] || {})[vsKey(v, p)]; }
function vsUpdate(v, t, p, ok, hinted) {
  const m = VS[t] || (VS[t] = {}); const k = vsKey(v, p);
  const e = m[k] || [0, todayN(), 0, 0];
  if (ok) { e[0] = hinted ? e[0] : Math.min(6, e[0] + 1); e[2]++; } else { e[0] = Math.max(0, e[0] - 2); e[3]++; }
  e[1] = todayN() + (ok ? IV[e[0]] : 0);
  m[k] = e; save('vs:' + t);
}
function vsDue() {
  const out = [], t0 = todayN();
  for (const t in VS) for (const k in VS[t]) { const e = VS[t][k]; if (e[1] <= t0 && (e[2] + e[3]) > 0) { const i = k.lastIndexOf('.'); out.push({ v: k.slice(0, i), t, p: +k.slice(i + 1), e }); } }
  return out.filter(x => Conj.info(x.v) || /[aeií]r(se)?$/.test(x.v)).filter(x => S.set.vos || x.p !== 4);
}
function vsStats() {
  let seen = 0, mastered = 0, ok = 0, ko = 0;
  for (const t in VS) for (const k in VS[t]) { const e = VS[t][k]; seen++; if (e[0] >= 4) mastered++; ok += e[2]; ko += e[3]; }
  return { seen, mastered, acc: ok + ko ? Math.round(ok / (ok + ko) * 100) : 0, due: vsDue().length };
}
function tenseMastery(t, verbs) {
  const m = VS[t] || {}; let sum = 0, n = 0;
  for (const k in m) { if (verbs && !verbs.includes(k.slice(0, k.lastIndexOf('.')))) continue; sum += m[k][0]; n++; }
  return n ? sum / n / 6 : null;
}

/* ——— succès ——— */
const ACH = [
  { id: 'streak', t: 'Flamme vive', d: n => `Atteindre une série de ${n} jours`, lv: [3, 7, 14, 30, 100], v: () => S.best },
  { id: 'xp', t: 'Érudit', d: n => `Gagner ${n} XP`, lv: [100, 500, 1500, 5000, 15000], v: () => S.xp },
  { id: 'verbs', t: 'Conjugueur', d: n => `Conjuguer ${n} formes correctement`, lv: [50, 200, 600, 1500, 4000], v: () => S.stats.verbs },
  { id: 'master', t: 'Maître des temps', d: n => `Maîtriser ${n} formes verbales`, lv: [20, 80, 250, 700, 1800], v: () => vsStats().mastered },
  { id: 'perfect', t: 'Sans faute', d: n => `Finir ${n} leçons sans erreur`, lv: [1, 5, 20, 50, 120], v: () => S.stats.perfect },
  { id: 'words', t: 'Polyglotte', d: n => `Apprendre ${n} mots`, lv: [25, 75, 150, 250, 400], v: () => Object.keys(S.words).length },
  { id: 'league', t: 'Grimpeur', d: n => `Atteindre la ligue ${LEAGUES[n][0]}`, lv: [1, 3, 5, 7, 9], v: () => Math.max(S.league ? S.league.best || 0 : 0, S.league ? S.league.tier : 0) },
];
function achLevel(a) { const v = a.v(); let l = 0; while (l < a.lv.length && v >= a.lv[l]) l++; return l; }
function checkAch() {
  return; // succès retirés
  for (const a of ACH) { const l = achLevel(a); const had = S.stats.ach[a.id] || 0; if (l > had) { S.stats.ach[a.id] = l; S.gems += 20 * l; pendingNotes.push(`Succès « ${a.t} » niveau ${l} : +${20 * l} gemmes`); } }
}

/* ——— interface : notifications et modales ——— */
let toastT = 0;
function toast(msg) { let t = $('.toast'); if (!t) { t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); } t.textContent = msg; clearTimeout(toastT); t.classList.remove('hide'); toastT = setTimeout(() => t.classList.add('hide'), 3200); }
function drainNotes() { if (pendingNotes.length) { const n = pendingNotes.splice(0); n.forEach((m, i) => setTimeout(() => toast(m), i * 3300)); } }
function modal(html, onclose) {
  const m = $('#modal'); m.innerHTML = `<div class="mbox" role="dialog" aria-modal="true"><button class="mx" aria-label="Fermer">${I.x}</button>${html}</div>`;
  m.classList.remove('hide'); m._close = onclose;
  m.querySelector('.mx').onclick = closeModal; m.onclick = e => { if (e.target === m) closeModal(); };
  return m.querySelector('.mbox');
}
function closeModal() { const m = $('#modal'); m.classList.add('hide'); m.innerHTML = ''; if (m._close) { const f = m._close; m._close = null; f(); } }
function confirmBox(title, text, yes, fn) {
  const b = modal(`<h2>${esc(title)}</h2><p>${esc(text)}</p><div class="row"><button class="btn bad" id="cy">${esc(yes)}</button><button class="btn ghost" id="cn">Annuler</button></div>`);
  b.querySelector('#cy').onclick = () => { closeModal(); fn(); }; b.querySelector('#cn').onclick = closeModal;
}
function confetti() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const c = $('#confetti'), x = c.getContext('2d'); c.classList.remove('hide');
  c.width = innerWidth; c.height = innerHeight;
  const cols = ['#ff5a36', '#ffb020', '#12a594', '#1e9bf0', '#9b51e0', '#ff4b5c'];
  const ps = Array.from({ length: 120 }, () => ({ x: Math.random() * c.width, y: -20 - Math.random() * c.height * .5, vx: (Math.random() - .5) * 4, vy: 2 + Math.random() * 4, r: Math.random() * 6.28, s: 6 + Math.random() * 6, c: rnd(cols) }));
  let f = 0;
  (function loop() {
    x.clearRect(0, 0, c.width, c.height);
    for (const p of ps) { p.x += p.vx; p.y += p.vy; p.vy += .05; p.r += .1; x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.c; x.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); x.restore(); }
    if (++f < 170) requestAnimationFrame(loop); else { x.clearRect(0, 0, c.width, c.height); c.classList.add('hide'); }
  })();
}

/* ——— niveau et placement, sur l'échelle du score Duolingo ———
   Repères Duolingo : 10 commander dans un café, 20 parler de soi, 30 voyager, 50 conversation. */
const U_MAP = [[0, 0], [1, 5], [2, 10], [3, 20], [6, 30], [9, 50]];        // unités terminées → score
const V_MAP = [[0, 0], [2, 10], [7, 20], [12, 30], [24, 50], [43, 70]];    // nœuds de verbes terminés → score
const MILESTONES = [[5, 'Les bases'], [10, 'Commander dans un café'], [20, 'Parler de toi'], [30, 'Communiquer en voyage'], [50, 'Participer à une conversation'], [70, 'Débattre et nuancer']];
function interp(map, x, inv) {
  const a = inv ? 1 : 0, b = inv ? 0 : 1;
  for (let i = 1; i < map.length; i++) if (x <= map[i][a]) { const [p, q] = [map[i - 1], map[i]]; return p[b] + (q[b] - p[b]) * (x - p[a]) / (q[a] - p[a] || 1); }
  return map[map.length - 1][b];
}
const vnodeIds = () => VPATH.flatMap((u, ui) => u.N.map((n, ni) => ui + '.' + ni));
function cefrOf(sc) { return sc < 10 ? 'Pré-A1' : sc < 30 ? 'A1' : sc < 50 ? 'A2' : sc < 70 ? 'B1' : 'B2'; }
function levelInfo() {
  const done = COURSE.filter((u, ui) => u.L.every((l, li) => (S.nodes['u' + ui + 'l' + li] || 0) >= 1)).length;
  const cur = COURSE[done]; const part = cur ? cur.L.filter((l, li) => (S.nodes['u' + done + 'l' + li] || 0) >= 1).length / cur.L.length : 0;
  const ids = vnodeIds(), vn = ids.filter(id => S.vnodes[id]).length;
  const vfirst = ids.findIndex(id => !S.vnodes[id]);
  const calc = Math.round((interp(U_MAP, done + part) * .6 + interp(V_MAP, vn) * .4) * 10) / 10;
  const score = Math.max(calc, S.placed && S.placed.kind === 'score' ? parseFloat(S.placed.v.replace(',', '.')) || 0 : 0);
  const next = MILESTONES.find(m => m[0] > score), prev = MILESTONES.filter(m => m[0] <= score).pop();
  return { done, score, cefr: cefrOf(score), unit: Math.min(done + 1, COURSE.length), vstep: vfirst < 0 ? VPATH.length : +ids[vfirst].split('.')[0] + 1, next, prev, pct: Math.min(100, score / 70 * 100) };
}
/* place sur le parcours à partir d'un score ; ne retire que ce qu'un placement précédent avait accordé */
function placeScore(sc) {
  const units = clamp(Math.floor(interp(U_MAP, sc, true) + 1e-9), 0, COURSE.length);
  const vn = clamp(Math.floor(interp(V_MAP, sc, true) + 1e-9), 0, vnodeIds().length);
  const want = new Set(), vwant = new Set(vnodeIds().slice(0, vn));
  for (let ui = 0; ui < units; ui++) { COURSE[ui].L.forEach((l, li) => want.add('u' + ui + 'l' + li)); want.add('u' + ui + 't'); }
  const g = S.granted || { n: [], v: [] };
  for (const id of g.n) if (!want.has(id) && S.nodes[id] === 1) delete S.nodes[id];
  for (const id of g.v) if (!vwant.has(id) && S.vnodes[id] === 1) delete S.vnodes[id];
  const ng = { n: [], v: [] };
  for (const id of want) { if (!S.nodes[id] || g.n.includes(id)) { S.nodes[id] = Math.max(1, S.nodes[id] || 0); ng.n.push(id); } }
  for (const id of vwant) { if (!S.vnodes[id] || g.v.includes(id)) { S.vnodes[id] = Math.max(1, S.vnodes[id] || 0); ng.v.push(id); } }
  S.granted = ng;
  return { units, vn };
}

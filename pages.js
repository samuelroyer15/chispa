/* Chispa — pages, navigation, IA, démarrage */
'use strict';
const TABS = [['apprendre', 'Apprendre', 'home'], ['verbes', 'Verbes', 'verbs'], ['appel', 'Appel', 'phone'], ['pratique', 'Pratique', 'practice'], ['profil', 'Profil', 'profile']];
const MOBILE_TABS = TABS.map(t => t[0]);
let route = 'apprendre', openPop = null;
const OFFS = [0, -48, -74, -48, 0, 48, 74, 48];
const UCOL = { coral: ['var(--coral)', 'var(--corald)'], sun: ['var(--sunc)', 'var(--sunc-d)'], teal: ['var(--teal)', 'var(--teald)'], blue: ['var(--blue)', 'var(--blued)'], plum: ['var(--plum)', 'var(--plumd)'] };
const TSHORT = { pres: 'Prés.', prog: 'Prog.', perf: 'P. comp.', indef: 'P. simple', imperf: 'Imparf.', fut: 'Futur', cond: 'Cond.', plus: 'P.-q.-p.', futp: 'F. ant.', condp: 'C. passé', subj: 'Subj.', subjp: 'Subj. p.', subji: 'Subj. imp.', imp: 'Impér.', impn: 'Imp. nég.' };

function go(r) { if (location.hash !== '#' + r) location.hash = r; else { route = r; render(); } }
window.addEventListener('hashchange', () => { const h = location.hash.slice(1); if (TABS.some(t => t[0] === h)) { route = h; openPop = null; render(); scrollTo(0, 0); } });

function render() {
  regenHearts();
  const nav = (list) => list.map(([id, label, ic]) => `<a class="nav ${route === id ? 'on' : ''}" href="#${id}" aria-label="${label}">${I[ic]}<span>${label}</span></a>`).join('');
  $('#side').innerHTML = `<div class="logo">${mascot('happy', 44)}<b>chispa</b></div>${nav(TABS)}`;
  $('#bottom').innerHTML = nav(TABS.filter(t => MOBILE_TABS.includes(t[0])));
  $('#topflag').innerHTML = `<button class="chip" id="tflag" aria-label="Cours : espagnol"><span style="width:36px">${I.flag}</span></button>`;
  const lv = levelInfo(), ex = S.ex[today()] || 0, scs = String(lv.score).replace('.', ',');
  $('#topstats').innerHTML = `<button class="chip" id="tlvl" aria-label="Mon niveau" style="color:var(--plum)">${I.target}<span>Score ${scs} · ${lv.cefr}</span></button>
   <span class="chip" style="color:var(--good)" title="Bonnes réponses aujourd’hui">${I.check}<span>${ex}</span></span>`;
  $('#tlvl').onclick = levelModal;
  $('#tflag').onclick = () => toast('Espagnol depuis le français · vosotros ' + (S.set.vos ? 'activé' : 'masqué'));
  const v = $('#view');
  ({ apprendre: pageLearn, verbes: pageVerbs, pratique: pagePractice, appel: pageCall, profil: pageProfile })[route](v);
  renderRail();
}

/* ——— panneau de droite ——— */
function levelCard() {
  const lv = levelInfo(), sc = String(lv.score).replace('.', ',');
  return `<div class="row" style="gap:14px"><div style="font:800 44px/1 'Baloo 2',sans-serif;color:var(--plum)">${sc}</div><div style="flex:1"><b>${lv.cefr}${lv.prev ? ' · ' + esc(lv.prev[1]) : ''}</b><p class="mute" style="margin:0">Unité ${lv.unit} sur ${COURSE.length} · verbes, étape ${lv.vstep} sur ${VPATH.length}</p></div></div>
  <div class="pbar" style="--b:var(--plum);margin-top:12px"><i style="width:${lv.pct}%"></i></div>
  <p class="mute" style="margin:8px 0 0;font-size:14px">${lv.next ? `Prochain palier : ${lv.next[0]} · ${esc(lv.next[1])}` : 'Tous les paliers atteints.'}${S.placed ? ` · placé depuis ton score Duolingo ${esc(S.placed.v)}` : ''}</p>`;
}
function renderRail() {
  const st = vsStats(), ex = S.ex[today()] || 0;
  $('#rail').innerHTML = `
  <div class="card"><div class="row" style="justify-content:space-between"><h3 style="margin:0">Mon niveau</h3><button class="link" id="rlvl">Ajuster</button></div><div style="margin-top:12px">${levelCard()}</div></div>
  <div class="card"><h3>Aujourd’hui</h3><p class="mute" style="margin:0">${ex ? `${ex} bonne${ex > 1 ? 's' : ''} réponse${ex > 1 ? 's' : ''}.` : 'Pas encore d’exercice aujourd’hui.'}</p></div>
  <div class="card"><h3>Verbes à réviser</h3><p class="mute" style="margin:0 0 12px">${st.due ? `${st.due} forme${st.due > 1 ? 's' : ''} arrivent à échéance aujourd’hui.` : 'Rien à réviser : la répétition espacée te préviendra.'}</p><button class="btn wide ${st.due ? '' : 'ghost'}" id="rdue">${st.due ? 'Réviser maintenant' : 'S’entraîner quand même'}</button></div>`;
  $('#rdue').onclick = () => startDue(); $('#rlvl').onclick = levelModal;
}
function monthCal(y, m) {
  const first = new Date(y, m, 1), days = new Date(y, m + 1, 0).getDate(), off = (first.getDay() + 6) % 7, t = today();
  let h = ['L', 'M', 'M', 'J', 'V', 'S', 'D'].map(d => `<span>${d}</span>`).join('') + '<i></i>'.repeat(off);
  for (let d = 1; d <= days; d++) { const k = dayKey(new Date(y, m, d)); h += `<i class="${S.ex[k] || S.hist[k] ? 'on' : ''} ${k === t ? 'today' : ''}">${d}</i>`; }
  return `<div class="cal">${h}</div>`;
}
function levelModal() {
  const b = modal(`<h2>Mon niveau</h2>${levelCard()}
  <p style="margin:0">Ce score suit la même échelle que le score Duolingo (10 : commander dans un café, 20 : parler de toi, 30 : voyager, 50 : tenir une conversation). Il monte au fil des unités et des étapes de verbes terminées.</p>
  <p style="margin:0"><b>Te replacer</b> : indique ton score Duolingo. Les unités et les étapes de verbes correspondantes sont validées et tu reprends là où tu en étais.</p>
  <div class="row"><input class="vsearch" style="flex:1 1 140px" id="duo" inputmode="decimal" placeholder="Score Duolingo, ex. 15,1" value="${S.placed ? esc(S.placed.v) : ''}" aria-label="Score Duolingo"><button class="btn sm" id="duogo">Me placer</button></div>
  <p class="mute" style="margin:0">Tu peux aussi passer un test : sur le parcours, touche « Passer ici » sur l’unité visée.</p>`);
  b.querySelector('#duogo').onclick = () => {
    const raw = $('#duo').value.trim(), n = parseFloat(raw.replace(',', '.'));
    if (!(n >= 0 && n <= 130)) return toast('Indique ton score Duolingo, par exemple 15,1');
    placeDuo(raw); closeModal(); render.scrolled = false; render();
  };
}
function placeDuo(raw) {
  const r = placeScore(parseFloat(String(raw).replace(',', '.')));
  S.placed = { kind: 'score', v: String(raw).replace('.', ',') }; save();
  toast(`Placé à l’unité ${Math.min(r.units + 1, COURSE.length)} du parcours et à l’étape ${levelInfo().vstep} des verbes.`);
}

/* ——— parcours principal ——— */
function seqIds() {
  const ids = [];
  COURSE.forEach((u, ui) => { u.L.forEach((l, li) => ids.push('u' + ui + 'l' + li)); ids.push('u' + ui + 't'); });
  return ids;
}
const nodeDone = id => id.endsWith('c') ? !!S.chests[id] : (S.nodes[id] || 0) >= 1;
function currentNode() { return seqIds().find(id => !nodeDone(id)) || null; }
function unlocked(id) { const seq = seqIds(), i = seq.indexOf(id); return seq.slice(0, i).every(nodeDone); }
function unitWords(u) { return u.L.flatMap(l => l.w); }
function unitSents(u) { return u.L.flatMap(l => l.s); }

function pageLearn(v) {
  const cur = currentNode();
  let h = '';
  COURSE.forEach((u, ui) => {
    const [c, cd] = UCOL[u.c]; const uLocked = !unlocked('u' + ui + 'l0');
    h += `<div class="unit ${uLocked ? 'locked' : ''}" style="--c:${c};--cd:${cd}"><div><small>Unité ${ui + 1}</small><h2>${esc(u.t)}</h2><p>${esc(u.d)}</p></div><button class="ub" data-guide="${ui}">${uLocked ? 'Passer ici' : 'Guide'}</button></div><div class="path">`;
    let k = 0;
    const node = (id, kind, label, li) => {
      const x = OFFS[k++ % OFFS.length], done = nodeDone(id), open = unlocked(id), isCur = id === cur;
      const lv = S.nodes[id] || 0;
      let inner = kind === 'chest' ? (done ? I.chestOpen : I.chest) : kind === 'test' ? I.trophy : done ? (lv >= 5 ? I.trophy : I.check) : open ? I.star : I.lock;
      const cls = kind === 'chest' ? 'node chest' : `node ${!open ? 'lock' : ''} ${lv >= 5 ? 'gold' : ''}`;
      let pop = '';
      if (openPop === id) pop = popHTML(id, kind, label, open, lv, c, cd);
      return `<div class="nodewrap" style="--x:${x}px;--c:${c};--cd:${cd}">${isCur && !openPop ? `<div class="start">${S.nodes[id] ? 'Continuer' : 'Commencer'}</div>` : ''}<button class="${cls}" data-node="${id}" data-kind="${kind}" data-ui="${ui}" data-li="${li ?? ''}" aria-label="${esc(label)}">${inner}</button>${kind === 'lesson' && lv ? `<span class="lvl">${lv >= 5 ? 'MAX' : lv + '/5'}</span>` : ''}${pop}</div>`;
    };
    u.L.forEach((l, li) => {
      h += node('u' + ui + 'l' + li, 'lesson', l.t, li);
    });
    h += node('u' + ui + 't', 'test', 'Révision de l’unité');
    h += `<div class="pathmascot" style="top:${120 + (ui % 2) * 60}px;${ui % 2 ? 'left' : 'right'}:max(0px,calc(50% - 230px))">${mascot(ui % 3 === 2 ? 'cheer' : 'happy', 100)}</div></div>`;
  });
  h += `<div class="unit" style="--c:var(--ink);--cd:#000"><div><small>Sur mesure</small><h2>Tes leçons</h2><p>Des leçons créées pour toi, sur les sujets de ton choix.</p></div><a class="ub" href="#pratique">Créer</a></div>`;
  h += CUST.length ? `<div class="list">${CUST.map(customTile).join('')}</div>` : `<p class="mute">Aucune leçon sur mesure pour l’instant. Va dans Pratique pour en générer une sur n’importe quel sujet.</p>`;
  v.innerHTML = h;
  v.onclick = e => {
    const g = e.target.closest('[data-guide]');
    if (g) { const ui = +g.dataset.guide; return unlocked('u' + ui + 'l0') ? unitGuide(ui) : jumpTest(ui); }
    const st = e.target.closest('[data-start]'); if (st) return startNode(st.dataset.start);
    const cu = e.target.closest('[data-cust]'); if (cu) return playCustom(cu.dataset.cust);
    const cd = e.target.closest('[data-cdel]'); if (cd) return delCustom(cd.dataset.cdel);
    const n = e.target.closest('[data-node]');
    if (n) { openPop = openPop === n.dataset.node ? null : n.dataset.node; pageLearn(v); const p = $('.pop', v); if (p) p.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); return; }
    if (openPop && !e.target.closest('.pop')) { openPop = null; pageLearn(v); }
  };
  if (!openPop) { const s = $('.start', v); if (s && !render.scrolled) { render.scrolled = true; setTimeout(() => s.scrollIntoView({ block: 'center' }), 50); } }
}
function popHTML(id, kind, label, open, lv, c, cd) {
  if (!open) return `<div class="pop lock" style="--x:0px"><h3>${esc(label)}</h3><p>Termine tous les niveaux précédents pour débloquer.</p><button class="btn" disabled>Verrouillé</button></div>`;
  if (kind === 'chest') return `<div class="pop"><h3>Coffre</h3><p>${S.chests[id] ? 'Déjà ouvert.' : 'Une récompense t’attend.'}</p>${S.chests[id] ? '' : `<button class="btn" data-start="${id}">Ouvrir</button>`}</div>`;
  if (kind === 'test') return `<div class="pop"><h3>${esc(label)}</h3><p>Un mélange plus exigeant de toute l’unité. 80 % de réussite pour valider.</p><button class="btn" data-start="${id}">${nodeDone(id) ? 'Refaire' : 'Commencer'}</button></div>`;
  return `<div class="pop"><h3>${esc(label)}</h3><p>${lv >= 5 ? 'Niveau maximum atteint : révision en mode difficile.' : `Niveau ${lv + 1} sur 5`}</p><button class="btn" data-start="${id}">${lv ? 'Continuer' : 'Commencer'}</button></div>`;
}
function startNode(id) {
  const m = id.match(/^u(\d+)(l(\d+)|c|t)$/); const ui = +m[1], u = COURSE[ui];
  openPop = null;
  if (m[2] === 't') {
    const items = buildContentLesson(unitWords(u), unitSents(u), 3, 16);
    return startLesson({ title: 'Révision', kind: 'test', xp: 20, items, onFinish: ({ acc }) => { if (acc >= 80) { S.nodes[id] = Math.max(1, (S.nodes[id] || 0) + 1); return 'Unité validée !'; } return 'Il faut 80 % pour valider l’unité. Réessaie !'; } });
  }
  const li = +m[3], l = u.L[li], lv = S.nodes[id] || 0;
  const items = buildContentLesson(l.w, l.s, lv, lv === 0 ? 13 : 14);
  startLesson({ title: l.t, kind: 'lesson', items, onFinish: () => { S.nodes[id] = Math.min(5, lv + 1); return lv + 1 >= 5 ? 'Niveau maximum : leçon légendaire !' : `Niveau ${lv + 1} sur 5 terminé`; } });
}
function jumpTest(ui) {
  const b = modal(`<h2>Passer à l’unité ${ui + 1} ?</h2><p>Réussis un test sur les unités précédentes (80 % de bonnes réponses) pour débloquer directement cette unité.</p><button class="btn wide" id="jt">Commencer le test</button>`);
  b.querySelector('#jt').onclick = () => {
    closeModal();
    const us = COURSE.slice(0, ui);
    const items = buildContentLesson(us.flatMap(unitWords), us.flatMap(unitSents), 3, 18);
    startLesson({ title: 'Test', kind: 'test', xp: 20, items, onFinish: ({ acc }) => {
      if (acc < 80) return 'Pas tout à fait : il faut 80 %. Tu peux réessayer quand tu veux.';
      for (const id of seqIds()) { if (+id.match(/^u(\d+)/)[1] >= ui) break; S.nodes[id] = Math.max(1, S.nodes[id] || 0); }
      return `Unité ${ui + 1} débloquée !`;
    } });
  };
}
function unitGuide(ui) {
  const u = COURSE[ui];
  const b = modal(`<h2>Guide · ${esc(u.t)}</h2>${u.L.map(l => `<h3 style="margin-top:8px">${esc(l.t)}</h3><table class="ctable">${l.w.map(W).map(w => `<tr><td><button class="link" style="text-transform:none;font-size:16px;padding:0;min-height:34px" data-say="${esc(w.es)}">${esc(w.es)}</button></td><td>${esc(w.fr)}</td></tr>`).join('')}</table>
  <div class="list" style="margin-top:8px">${l.s.map(Sn).map(s => `<div><button class="link" style="text-transform:none;font-size:16px;padding:0;min-height:34px;text-align:left" data-say="${esc(s.es[0])}">${esc(s.es[0])}</button><div class="mute">${esc(s.fr[0])}</div></div>`).join('')}</div>`).join('')}`);
  bindSay(b);
}

/* ——— leçons sur mesure (IA) ——— */
function customTile(c) {
  return `<div class="tile2" style="--c:var(--plum)"><div class="ic">${I.sparkle}</div><div style="flex:1"><h3>${esc(c.t)}</h3><p>${esc(c.topic)} · ${esc(c.lvl || '')} · niveau ${c.n || 0}/5</p></div><button class="btn sm" data-cust="${esc(c.id)}">Jouer</button><button class="link" data-cdel="${esc(c.id)}" aria-label="Supprimer">${'<span style="width:22px;display:block;color:var(--mute)">' + I.trash + '</span>'}</button></div>`;
}
function playCustom(id) {
  const c = CUST.find(x => x.id === id); if (!c) return;
  const lv = c.n || 0;
  startLesson({ title: c.t, kind: 'lesson', items: buildContentLesson(c.w, c.s, lv, 14), onFinish: () => { c.n = Math.min(5, lv + 1); c.u = Date.now(); save('cu:' + c.id); return 'Leçon sur mesure terminée'; } });
}
function delCustom(id) {
  const c = CUST.find(x => x.id === id); if (!c) return;
  confirmBox('Supprimer cette leçon ?', `« ${c.t} » sera supprimée définitivement.`, 'Supprimer', () => { CUST = CUST.filter(x => x.id !== id); resetPools(); save('cu:' + id); render(); });
}
async function getSample() { try { const c = window.claude; if (!c || !c.use) return null; return await c.use('sample'); } catch (e) { return null; } }
const clean = s => String(s || '').replace(/[|=~]/g, ' ').replace(/\s+/g, ' ').trim();
function aiError(e) {
  const code = e && e.code;
  toast(code === 'not_granted' ? 'La génération par IA est désactivée pour cette page.' : code === 'rate_limited' ? 'Limite atteinte, réessaie dans quelques minutes.' : 'La génération a échoué. Réessaie.');
}
async function makeCustom(topic, lvl, btn) {
  const sample = await getSample();
  if (!sample) { toast('La génération par IA n’est pas disponible ici.'); return; }
  btn.disabled = true; const old = btn.textContent; btn.textContent = 'Création en cours…';
  try {
    const known = Object.keys(S.words).slice(-200).join(', ');
    const prompt = `Tu crées une leçon d’espagnol (espagnol d’Espagne) pour un francophone adulte.
Sujet demandé : « ${topic} ». Niveau : ${lvl}.
Choisis du vocabulaire vraiment utile et varié sur ce sujet, en évitant si possible ces mots déjà appris : ${known || 'aucun'}.
Réponds uniquement avec ce JSON :
{"title":"titre court en français (2 à 4 mots)","words":[{"es":"mot ou expression (avec el/la pour les noms)","fr":"traduction française courte","emoji":"un emoji représentatif, ou chaîne vide"}],"sentences":[{"es":"phrase espagnole naturelle","fr":"traduction française naturelle","fr_alt":["autre traduction française acceptable"]}]}
Exactement 8 mots et 6 phrases de 4 à 10 mots qui réutilisent ces mots, avec ponctuation espagnole correcte (¿ ? ¡ !).`;
    const j = await sample.json(prompt, { modelTier: 'default' });
    const w = (j.words || []).filter(x => x && x.es && x.fr).slice(0, 10).map(x => `${clean(x.es)}|${clean(x.fr)}|${String(x.emoji || '').replace(/[|=~\s]/g, '').slice(0, 8)}`);
    const s = (j.sentences || []).filter(x => x && x.es && x.fr).slice(0, 8).map(x => `${clean(x.es)}=${[x.fr].concat(x.fr_alt || []).map(clean).filter(Boolean).join('~')}`);
    if (w.length < 4 || s.length < 3) throw new Error('bad');
    const c = { id: 'c' + Date.now().toString(36), u: Date.now(), topic, lvl, t: clean(j.title) || topic, w, s, n: 0 };
    CUST.unshift(c); resetPools(); save('cu:' + c.id); flush();
    toast('Leçon créée : ' + c.t); render(); playCustom(c.id);
  } catch (e) { aiError(e); } finally { btn.disabled = false; btn.textContent = old; }
}
async function aiVerbSession(btn) {
  const sample = await getSample();
  if (!sample) { toast('La génération par IA n’est pas disponible ici.'); return; }
  const due = vsDue();
  const cands = due.length >= 8 ? weightedPick(due.map(d => ({ ...d, w: 1 })), 10) : weightedPick(verbCandidates(S.vsel.verbs, S.vsel.tenses.filter(t => !/^imp/.test(t))), 10);
  if (!cands.length) { toast('Choisis d’abord des verbes et des temps.'); return; }
  btn.disabled = true; const old = btn.textContent; btn.textContent = 'Écriture des phrases…';
  try {
    const req = cands.map((x, i) => ({ i, verbe: x.v, temps: C.TN[x.t].es, personne: C.PRON[x.p], forme: C.form(x.v, x.t, x.p) }));
    const prompt = `Pour chaque élément ci-dessous, écris UNE phrase espagnole naturelle et variée (6 à 14 mots ; thèmes : vie quotidienne, travail, voyages, relations, actualité), qui contient exactement la forme conjuguée donnée et rend évidents le temps et la personne (sujet explicite ou contexte, marqueur temporel adapté au temps). Remplace cette forme par ___ (trois tirets bas, une seule fois). Donne aussi la traduction française complète de la phrase.
${JSON.stringify(req)}
Réponds uniquement avec ce JSON : {"items":[{"i":0,"es":"… ___ …","fr":"…"}]}`;
    const j = await sample.json(prompt, { modelTier: 'default' });
    const items = [];
    for (const r of j.items || []) {
      const c = cands[r.i]; if (!c || typeof r.es !== 'string' || r.es.split('___').length !== 2) continue;
      items.push({ type: 'vai', v: c.v, t: c.t, p: c.p, es: r.es.trim(), fr: String(r.fr || '').trim() });
    }
    if (items.length < 4) throw new Error('bad');
    startLesson({ title: 'Phrases inédites', kind: 'verbs', items });
  } catch (e) { aiError(e); } finally { btn.disabled = false; btn.textContent = old; }
}
async function aiStory(btn) {
  const sample = await getSample();
  if (!sample) { toast('La génération par IA n’est pas disponible ici.'); return; }
  btn.disabled = true; const old = btn.textContent; btn.textContent = 'Écriture de l’histoire…';
  try {
    const weak = vsDue().slice(0, 8).map(d => d.v);
    const verbs = uniq(weak.concat(S.vsel.verbs)).slice(0, 10).join(', ');
    const tenses = S.vsel.tenses.map(t => C.TN[t].es).join(', ');
    const words = Object.keys(S.words).slice(-40).join(', ');
    const prompt = `Écris une courte histoire en espagnol d’Espagne (8 à 10 phrases, niveau A2-B1) pour un francophone, avec une petite intrigue et une chute. Utilise surtout ces verbes : ${verbs}, et ces temps : ${tenses}. Réutilise si possible ces mots : ${words || 'au choix'}.
Puis 4 questions de compréhension en français, chacune avec 3 réponses possibles en français, une seule correcte.
Réponds uniquement avec ce JSON : {"title":"titre espagnol","sentences":[{"es":"…","fr":"…"}],"questions":[{"q":"…","options":["…","…","…"],"answer":0}]}`;
    const j = await sample.json(prompt, { modelTier: 'default' });
    if (!Array.isArray(j.sentences) || j.sentences.length < 4) throw new Error('bad');
    showStory(j);
  } catch (e) { aiError(e); } finally { btn.disabled = false; btn.textContent = old; }
}
function showStory(j) {
  const sents = j.sentences.filter(s => s && s.es);
  const b = modal(`<h2>${esc(j.title || 'Historia')}</h2><div class="row"><button class="btn blue sm" id="stall">${'<span style="width:22px">' + I.speaker + '</span>'} Écouter tout</button><span class="mute">Touche une phrase pour voir sa traduction.</span></div>
  <div class="story"><p>${sents.map((s, i) => `<span class="sn" data-i="${i}">${hintSpan(s.es)}</span> `).join('')}</p></div><div id="sttr"></div>
  <button class="btn wide" id="stq">Répondre aux questions</button>`);
  b.querySelector('#stall').onclick = () => say(sents.map(s => s.es).join(' '));
  b.querySelector('.story').onclick = e => { if (e.target.closest('.hw')) return; const s = e.target.closest('.sn'); if (!s) return; const x = sents[+s.dataset.i]; say(x.es); $('#sttr').innerHTML = `<p class="warn" style="margin:0">${esc(x.fr || '')}</p>`; };
  b.querySelector('#stq').onclick = () => {
    const qs = (j.questions || []).filter(q => q && q.q && Array.isArray(q.options) && q.options[q.answer] != null);
    closeModal();
    if (!qs.length) return toast('Pas de questions pour cette histoire.');
    startLesson({ title: 'Lecture', kind: 'practice', hearts: false, items: qs.map(q => ({ type: 'story', q: { q: q.q, o: q.options.map(String), a: +q.answer } })) });
  };
}

/* ——— page Verbes ——— */
function pageVerbs(v) {
  const st = vsStats();
  const firstOpen = (() => { for (let ui = 0; ui < VPATH.length; ui++) for (let ni = 0; ni < VPATH[ui].N.length; ni++) if (!S.vnodes[ui + '.' + ni]) return ui + '.' + ni; return null; })();
  let h = `<div class="hero" style="--c:var(--plum);--cd:var(--plumd);margin-top:8px"><div><h1>Verbes et temps</h1><p>Ton moteur de conjugaison : ${C.allVerbs().length} verbes, 15 temps, et des révisions qui reviennent au bon moment.</p></div><div style="flex:none">${mascot('cheer', 96)}</div></div>
  <div class="kpis"><div class="kpi c-gem">${I.table}<div><b>${st.seen}</b><span>formes vues</span></div></div><div class="kpi" style="color:var(--good)">${I.check}<div><b>${st.mastered}</b><span>maîtrisées</span></div></div><div class="kpi" style="color:var(--brand)">${I.clock}<div><b>${st.due}</b><span>à réviser</span></div></div><div class="kpi" style="color:var(--sunc)">${I.target}<div><b>${st.acc} %</b><span>précision</span></div></div></div>
  <h2 class="sec">S’entraîner</h2><div class="list">
   <button class="tile2" style="--c:var(--brand)" id="vdue"><div class="ic">${I.clock}</div><div><h3>Révisions du jour</h3><p>Les formes que tu es sur le point d’oublier.</p></div><span class="n">${st.due}</span></button>
   <button class="tile2" style="--c:var(--plum)" id="vfree"><div class="ic">${I.pen}</div><div><h3>Entraînement sur mesure</h3><p>${esc(S.vsel.tenses.map(t => C.TN[t].fr).join(', '))} · ${S.vsel.verbs.length} verbes</p></div></button>
   <button class="tile2" style="--c:var(--bad)" id="vweak"><div class="ic">${I.target}</div><div><h3>Points faibles</h3><p>Les formes où tu te trompes le plus souvent.</p></div></button>
   <button class="tile2" style="--c:var(--teal)" id="vai"><div class="ic">${I.sparkle}</div><div><h3>Phrases inédites</h3><p>Des phrases neuves à chaque fois, écrites par l’IA autour de tes verbes.</p></div></button>
   <button class="tile2" style="--c:var(--blue)" id="vcon"><div class="ic">${I.brain}</div><div><h3>Indefinido ou imperfecto ?</h3><p>Le piège classique, en contexte.</p></div></button>
  </div>`;
  h += `<h2 class="sec">Le parcours des temps</h2>`;
  VPATH.forEach((u, ui) => {
    const [c, cd] = UCOL[u.c];
    h += `<div class="unit" style="--c:${c};--cd:${cd};margin-top:18px"><div><small>Étape ${ui + 1}</small><h2>${esc(u.t)}</h2><p>${esc(u.d)}</p></div>${u.N[0].tn ? `<button class="ub" data-tguide="${u.N[0].tn[0]}">Guide</button>` : ''}</div><div class="path">`;
    u.N.forEach((n, ni) => {
      const id = ui + '.' + ni, lv = S.vnodes[id] || 0, x = OFFS[ni % OFFS.length];
      const m = n.tn ? tenseMastery(n.tn[0], n.v) : null;
      h += `<div class="nodewrap" style="--x:${x}px;--c:${c};--cd:${cd}">${id === firstOpen ? '<div class="start">Suggéré</div>' : ''}<button class="node ${lv >= 5 ? 'gold' : ''}" data-vn="${id}" aria-label="${esc(n.t)}">${lv ? I.check : n.kind ? I.brain : I.star}</button><span class="lvl" title="Maîtrise">${lv ? (lv >= 5 ? 'MAX' : lv + '/5') : m != null ? Math.round(m * 100) + ' %' : 'nouveau'}</span></div>`;
      h += `<div style="transform:translateX(${x}px);margin-top:-6px;font-weight:800;text-align:center;max-width:220px">${esc(n.t)}</div>`;
    });
    h += '</div>';
  });
  const shown = uniq(S.vsel.verbs.concat(Object.keys(VS).flatMap(t => Object.keys(VS[t]).map(k => k.slice(0, k.lastIndexOf('.')))))).slice(0, 40);
  const ts = C.TENSES.map(t => t.id);
  h += `<h2 class="sec">Carte de maîtrise</h2><p class="mute" style="margin-top:-6px">Plus la case est foncée, mieux tu connais ce verbe à ce temps. Touche une case pour t’entraîner dessus.</p>
  <div class="scroll"><table class="heat"><thead><tr><th></th>${ts.map(t => `<th title="${esc(C.TN[t].fr)}">${TSHORT[t]}</th>`).join('')}</tr></thead><tbody>${shown.map(vb => `<tr><th class="v">${esc(vb)}</th>${ts.map(t => { const ps = personsFor(t).map(p => vsGet(vb, t, p)).filter(Boolean); const m = ps.length ? ps.reduce((a, e) => a + e[0], 0) / ps.length / 6 : -1; return `<td data-hv="${esc(vb)}" data-ht="${t}" title="${esc(vb)} · ${esc(C.TN[t].fr)}${m >= 0 ? ' · ' + Math.round(m * 100) + ' %' : ''}" style="${m >= 0 ? `background:color-mix(in srgb,var(--teal) ${Math.round(15 + m * 85)}%,var(--off))` : ''}"></td>`; }).join('')}</tr>`).join('')}</tbody></table></div>`;
  h += `<h2 class="sec">Guide des temps</h2><div class="tgrid">${C.TENSES.map(t => `<button class="tile2" data-tguide="${t.id}" style="--c:var(--plum)"><div><h3>${esc(t.fr)}</h3><p>${esc(t.es)}</p></div></button>`).join('')}</div>
  <h2 class="sec">Conjugueur</h2><input class="vsearch" id="vsearch" placeholder="Cherche un verbe : tener, ir, pedir…" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Chercher un verbe"><div class="chips" id="vres" style="margin-top:12px"></div>
  <div class="card" style="margin-top:18px"><h3>Ajouter ton propre verbe</h3><p class="mute" style="margin:0 0 10px">Pour les verbes réguliers ou à diphtongue absents de la liste.</p><div class="row"><input class="vsearch" style="flex:1 1 160px" id="cvinf" placeholder="infinitif, ex. caminar" autocapitalize="off"><input class="vsearch" style="flex:1 1 160px" id="cvfr" placeholder="sens en français"><select class="sel" id="cvst" aria-label="Type"><option value="">régulier</option><option value="ie">e → ie</option><option value="ue">o → ue</option><option value="i">e → i</option></select><button class="btn sm" id="cvadd">Ajouter</button></div></div>`;
  v.innerHTML = h;
  const res = $('#vres');
  const drawRes = q => { q = stripAcc(q.trim().toLowerCase()); const list = C.allVerbs().filter(x => !q || stripAcc(x).includes(q) || stripAcc(C.meaning(x)).includes(q)).slice(0, q ? 40 : 24); res.innerHTML = list.map(x => `<button class="ch2" data-vt="${esc(x)}">${esc(x)} <span class="mute">${esc(C.meaning(x))}</span></button>`).join('') || '<p class="mute">Aucun verbe trouvé.</p>'; };
  drawRes(''); $('#vsearch').oninput = e => drawRes(e.target.value);
  $('#vdue').onclick = () => startDue(); $('#vfree').onclick = freeConfig; $('#vweak').onclick = startWeak;
  $('#vai').onclick = e => aiVerbSession(e.currentTarget);
  $('#vcon').onclick = () => startLesson({ title: 'Contraste', kind: 'verbs', items: contrastItems(10) });
  $('#cvadd').onclick = () => {
    const inf = $('#cvinf').value.trim().toLowerCase(), fr = $('#cvfr').value.trim();
    if (!/^[a-záéíóúñü]+(ar|er|ir|ír)(se)?$/.test(inf)) return toast('Donne un infinitif espagnol (-ar, -er, -ir).');
    if (C.info(inf) && !S.cverbs[inf]) return toast('Ce verbe existe déjà.');
    S.cverbs[inf] = { fr: fr || '—', l: 2, ...($('#cvst').value ? { st: $('#cvst').value } : {}) }; C.setCustom(S.cverbs); HINT = null;
    if (!S.vsel.verbs.includes(inf)) S.vsel.verbs.push(inf); save(); toast(inf + ' ajouté à tes verbes.'); render(); verbTable(inf);
  };
  v.onclick = e => {
    const t = e.target.closest('[data-vt]'); if (t) return verbTable(t.dataset.vt);
    const g = e.target.closest('[data-tguide]'); if (g) return tenseGuide(g.dataset.tguide);
    const hv = e.target.closest('[data-hv]'); if (hv) return startLesson({ title: hv.dataset.hv, kind: 'verbs', items: buildVerbLesson({ verbs: [hv.dataset.hv], tenses: [hv.dataset.ht], n: 8 }) });
    const n = e.target.closest('[data-vn]'); if (n) return startVNode(n.dataset.vn);
  };
}
function startVNode(id) {
  const [ui, ni] = id.split('.').map(Number); const n = VPATH[ui].N[ni]; const lv = S.vnodes[id] || 0;
  const items = n.kind === 'contrast' ? contrastItems(10) : buildVerbLesson({ verbs: n.v, tenses: n.tn, persons: n.p, n: 12, level: lv, modes: lv >= 2 ? ['type', 'ctx', 'table', 'which', 'listen', 'mcq'] : ['type', 'mcq', 'ctx', 'table'] });
  startLesson({ title: n.t, kind: 'verbs', items, onFinish: () => { S.vnodes[id] = Math.min(5, lv + 1); return `${n.t} : niveau ${Math.min(5, lv + 1)} sur 5`; } });
}
function startDue() {
  const due = vsDue();
  if (!due.length) { toast('Aucune révision due : voici un entraînement sur tes verbes.'); return startFree(); }
  const c = due.sort((a, b) => a.e[0] - b.e[0] || a.e[1] - b.e[1]).slice(0, 15).map(d => ({ ...d, w: 1 }));
  startLesson({ title: 'Révisions', kind: 'verbs', items: buildVerbLesson({ cands: shuffle(c), n: 15, level: 2 }) });
}
function startWeak() {
  const all = [];
  for (const t in VS) for (const k in VS[t]) { const e = VS[t][k]; if (e[3] > 0) { const i = k.lastIndexOf('.'); all.push({ v: k.slice(0, i), t, p: +k.slice(i + 1), e, w: 1, r: e[3] / (e[2] + e[3]) }); } }
  if (all.length < 3) { toast('Pas encore assez d’erreurs enregistrées : continue à t’entraîner !'); return; }
  const c = all.sort((a, b) => b.r - a.r || a.e[0] - b.e[0]).slice(0, 12);
  startLesson({ title: 'Points faibles', kind: 'verbs', items: buildVerbLesson({ cands: shuffle(c), n: 12, level: 1 }) });
}
function startFree() {
  const s = S.vsel;
  let items = buildVerbLesson({ verbs: s.verbs, tenses: s.tenses, n: s.len, modes: s.modes });
  if (s.tenses.includes('indef') && s.tenses.includes('imperf') && s.modes.includes('ctx')) items = shuffle(items.slice(0, s.len - 2).concat(contrastItems(2)));
  startLesson({ title: 'Entraînement', kind: 'verbs', items });
}
const GROUPS = {
  'Les 20 essentiels': () => C.allVerbs().filter(v => C.level(v) === 1).slice(0, 20),
  'Irréguliers': () => C.allVerbs().filter(v => C.isIrregular(v) && !C.isRefl(v)),
  'Réguliers': () => C.allVerbs().filter(v => !C.isIrregular(v) && !C.isRefl(v)),
  'Pronominaux': () => C.allVerbs().filter(v => C.isRefl(v)),
  'Tous': () => C.allVerbs(),
};
function freeConfig() {
  const s = JSON.parse(JSON.stringify(S.vsel));
  const MODES = [['type', 'Écrire la forme'], ['mcq', 'Choix multiple'], ['ctx', 'Phrases à trous'], ['table', 'Tableaux complets'], ['which', 'Identifier le temps'], ['listen', 'Dictée']];
  const b = modal(`<h2>Entraînement sur mesure</h2>
  <h3>Temps</h3><div class="chips" id="fct">${C.TENSES.map(t => `<button class="ch2 ${s.tenses.includes(t.id) ? 'on' : ''}" data-t="${t.id}">${esc(t.fr)}</button>`).join('')}</div>
  <h3>Verbes <span class="mute" id="fcn"></span></h3><div class="chips">${Object.keys(GROUPS).map(g => `<button class="ch2" data-g="${esc(g)}">${esc(g)}</button>`).join('')}<button class="ch2" data-g="">Aucun</button></div>
  <input class="vsearch" id="fcq" placeholder="Filtrer les verbes" autocapitalize="off" aria-label="Filtrer les verbes"><div class="chips" id="fcv" style="max-height:220px;overflow:auto"></div>
  <h3>Exercices</h3><div class="chips" id="fcm">${MODES.map(([m, l]) => `<button class="ch2 ${s.modes.includes(m) ? 'on' : ''}" data-m="${m}">${l}</button>`).join('')}</div>
  <div class="row"><h3 style="margin:0">Longueur</h3><select class="sel" id="fcl" aria-label="Nombre d’exercices">${[10, 15, 20, 30, 40].map(n => `<option ${n === s.len ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
  <button class="btn wide" id="fcgo">C’est parti</button>`);
  const drawV = () => { const q = stripAcc($('#fcq').value.toLowerCase()); $('#fcv').innerHTML = C.allVerbs().filter(v => !q || stripAcc(v).includes(q)).map(v => `<button class="ch2 ${s.verbs.includes(v) ? 'on' : ''}" data-v="${esc(v)}">${esc(v)}</button>`).join(''); $('#fcn').textContent = `(${s.verbs.length})`; };
  drawV(); $('#fcq').oninput = drawV;
  const tog = (arr, x) => { const i = arr.indexOf(x); if (i >= 0) arr.splice(i, 1); else arr.push(x); };
  b.onclick = e => {
    const t = e.target.closest('[data-t]'); if (t) { tog(s.tenses, t.dataset.t); t.classList.toggle('on'); }
    const vv = e.target.closest('[data-v]'); if (vv) { tog(s.verbs, vv.dataset.v); vv.classList.toggle('on'); $('#fcn').textContent = `(${s.verbs.length})`; }
    const g = e.target.closest('[data-g]'); if (g) { s.verbs = g.dataset.g ? uniq(s.verbs.concat(GROUPS[g.dataset.g]())) : []; drawV(); }
    const m = e.target.closest('[data-m]'); if (m) { tog(s.modes, m.dataset.m); m.classList.toggle('on'); }
  };
  b.querySelector('#fcgo').onclick = () => {
    s.len = +$('#fcl').value;
    if (!s.tenses.length || !s.verbs.length || !s.modes.length) return toast('Choisis au moins un temps, un verbe et un type d’exercice.');
    S.vsel = s; save(); closeModal(); startFree();
  };
}
function tenseGuide(t) {
  const g = C.GUIDE[t], tn = C.TN[t];
  const models = ['hablar', 'comer', 'vivir'];
  const tbl = `<div class="scroll"><table class="ctable"><tr><td></td>${models.map(m => `<td><b>${m}</b></td>`).join('')}</tr>${[0, 1, 2, 3, 4, 5].filter(p => (S.set.vos || p !== 4) && !(/^imp/.test(t) && p === 0)).map(p => `<tr><td>${esc(C.PRON_S[p])}</td>${models.map(m => `<td>${esc(C.form(m, t, p))}</td>`).join('')}</tr>`).join('')}</table></div>`;
  const b = modal(`<h2>${esc(tn.fr)}</h2><p class="mute" style="margin:0">${esc(tn.es)}</p><p style="margin:0">${esc(g.use)}</p>
  <div><b>Mots déclencheurs</b><div class="chips" style="margin-top:6px">${g.marks.map(m => `<span class="ch2" style="min-height:0">${esc(m)}</span>`).join('')}</div></div>
  <div><b>Modèles réguliers</b>${tbl}</div>
  <div class="list"><b>Exemples</b>${g.ex.map(([es, fr]) => `<div><button class="link" style="text-transform:none;font-size:17px;padding:0;min-height:34px;text-align:left" data-say="${esc(es)}">${esc(es)}</button><div class="mute">${esc(fr)}</div></div>`).join('')}</div>
  <button class="btn wide" id="tgo">S’entraîner sur ce temps</button>`);
  bindSay(b);
  b.querySelector('#tgo').onclick = () => { closeModal(); startLesson({ title: tn.fr, kind: 'verbs', items: buildVerbLesson({ verbs: S.vsel.verbs.length ? S.vsel.verbs : GROUPS['Les 20 essentiels'](), tenses: [t], n: 12 }) }); };
}

/* ——— page Pratique ——— */
function learnedSentences() {
  const out = [];
  COURSE.forEach((u, ui) => u.L.forEach((l, li) => { if (S.nodes['u' + ui + 'l' + li]) out.push(...l.s.map(Sn)); }));
  CUST.forEach(c => { if (c.n) out.push(...c.s.map(Sn)); });
  return out;
}
function startPractice(kind) {
  const ws = Object.entries(S.words).map(([es, w]) => ({ es, fr: w.fr, em: (pools().PW.find(x => x.es === es) || {}).em || '', st: wordStrength(w) }));
  const sents = learnedSentences();
  if (kind === 'review') {
    const items = S.miss.slice(0, 14).map(m => m.w ? { type: rnd(['wtype', 'wmcq']), w: m.w, src: m.key } : m.s ? { type: rnd(['bank_fr', 'type_es', 'bank_es']), s: m.s, src: m.key } : { type: rnd(['vtype', 'vctx']), v: m.v, t: m.t, p: m.p, src: m.key });
    return startLesson({ title: 'Mes erreurs', kind: 'review', hearts: false, items });
  }
  if (kind === 'words') {
    const weak = ws.sort((a, b) => a.st - b.st).slice(0, 12);
    if (weak.length < 4) return toast('Apprends d’abord quelques mots dans le parcours.');
    const items = weak.map(w => ({ type: rnd(['wtype', 'wmcq', 'wmcq_r']), w })); items.splice(3, 0, { type: 'match', ws: weak.slice(0, 5) });
    return startLesson({ title: 'Mots', kind: 'practice', hearts: false, items });
  }
  if (kind === 'listen') {
    if (!canSpeak()) return toast('Aucune voix espagnole disponible sur cet appareil.');
    const src = sents.length >= 4 ? sents : pools().PS.slice(0, 20);
    return startLesson({ title: 'Écoute', kind: 'practice', hearts: false, items: pick(src, 10).map(s => ({ type: rnd(['lbank', 'ltype']), s })) });
  }
  // mélange personnalisé (et « gagner une vie »)
  const items = [];
  S.miss.slice(0, 4).forEach(m => items.push(m.w ? { type: 'wtype', w: m.w, src: m.key } : m.s ? { type: 'bank_fr', s: m.s, src: m.key } : { type: 'vtype', v: m.v, t: m.t, p: m.p, src: m.key }));
  ws.sort((a, b) => a.st - b.st).slice(0, 3).forEach(w => items.push({ type: rnd(['wmcq', 'wtype']), w }));
  const due = vsDue().slice(0, 4).map(d => ({ ...d, w: 1 }));
  if (due.length) items.push(...buildVerbLesson({ cands: due, n: 4 }));
  const pool = sents.length ? sents : pools().PS.slice(0, 15);
  while (items.length < 12) items.push({ type: rnd(['bank_es', 'bank_fr', 'cloze', 'type_es']), s: rnd(pool) });
  startLesson({ title: 'Entraînement', kind: kind === 'heal' ? 'heal' : 'review', hearts: false, items: shuffle(items) });
}
function pagePractice(v) {
  const nW = Object.keys(S.words).length;
  const ws = Object.entries(S.words).map(([es, w]) => ({ es, fr: w.fr, st: wordStrength(w) })).sort((a, b) => a.st - b.st);
  v.innerHTML = `<div class="hero" style="--c:var(--teal);--cd:var(--teald);margin-top:8px"><div><h1>Pratique</h1><p>Révise ce qui compte pour toi, et sors des sentiers battus avec des leçons générées sur tes sujets.</p></div><div style="flex:none">${mascot('happy', 90)}</div></div>
  <h2 class="sec">Réviser</h2><div class="list">
   <button class="tile2" style="--c:var(--brand)" data-p="mix"><div class="ic">${I.bolt}</div><div><h3>Révision personnalisée</h3><p>Erreurs récentes, mots fragiles et verbes à échéance.</p></div></button>
   <button class="tile2" style="--c:var(--bad)" data-p="review" ${S.miss.length ? '' : 'disabled'}><div class="ic">${I.target}</div><div><h3>Mes erreurs</h3><p>Chaque erreur corrigée disparaît de la liste.</p></div><span class="n">${S.miss.length}</span></button>
   <button class="tile2" style="--c:var(--sunc)" data-p="words"><div class="ic">${I.book}</div><div><h3>Mots fragiles</h3><p>Les mots que tu oublies petit à petit.</p></div><span class="n">${nW}</span></button>
   <button class="tile2" style="--c:var(--blue)" data-p="listen" ${canSpeak() ? '' : 'disabled'}><div class="ic">${I.ear}</div><div><h3>Écoute</h3><p>${canSpeak() ? 'Dictées sur les phrases que tu as apprises.' : 'Aucune voix espagnole trouvée sur cet appareil.'}</p></div></button>
  </div>
  <h2 class="sec">Leçon sur mesure</h2>
  <div class="card"><p style="margin:0 0 12px">Dis sur quoi tu veux apprendre : ton métier, un voyage, une série, un hobby. Une leçon complète est créée avec du vocabulaire neuf, puis ajoutée à ton parcours.</p>
   <div class="row"><input class="vsearch" style="flex:1 1 240px" id="ctop" placeholder="ex. réunions de travail en télétravail, randonnée, cuisine mexicaine" aria-label="Sujet de la leçon"><select class="sel" id="clvl" aria-label="Niveau"><option>A1 débutant</option><option selected>A2 élémentaire</option><option>B1 intermédiaire</option><option>B2 avancé</option></select></div>
   <div class="chips" style="margin:10px 0">${['Mon travail', 'Voyage en Amérique latine', 'Faire les courses', 'Parler de ses émotions', 'Expressions familières', 'Sport et santé', 'Tech et informatique'].map(t => `<button class="ch2" data-topic="${esc(t)}">${esc(t)}</button>`).join('')}</div>
   <button class="btn wide" id="cgo">Créer ma leçon</button></div>
  ${CUST.length ? `<div class="list" style="margin-top:12px">${CUST.map(customTile).join('')}</div>` : ''}
  <h2 class="sec">Lecture</h2>
  <div class="card"><p style="margin:0 0 12px">Une courte histoire inédite écrite autour de tes verbes et de tes temps du moment, avec traduction phrase par phrase et questions de compréhension.</p><button class="btn blue wide" id="sgo">Écrire une histoire</button></div>
  <h2 class="sec">Mes mots <span class="mute" style="font-size:18px">${nW}</span></h2>
  ${nW ? `<div class="card"><table class="ctable">${ws.slice(0, 60).map(w => `<tr><td><button class="link" style="text-transform:none;font-size:16px;padding:0;min-height:34px;color:var(--ink)" data-say="${esc(w.es)}">${esc(w.es)}</button></td><td>${esc(w.fr)}</td><td style="width:90px"><div class="pbar" style="height:10px;--b:${w.st >= 4 ? 'var(--good)' : w.st >= 2 ? 'var(--sun)' : 'var(--bad)'}"><i style="width:${Math.max(8, w.st / 5 * 100)}%"></i></div></td></tr>`).join('')}</table>${nW > 60 ? `<p class="mute">Les 60 mots les plus fragiles sont affichés.</p>` : ''}</div>` : '<p class="mute">Les mots apparaîtront ici au fil des leçons.</p>'}`;
  bindSay(v);
  v.onclick = e => {
    const p = e.target.closest('[data-p]'); if (p && !p.disabled) return startPractice(p.dataset.p);
    const t = e.target.closest('[data-topic]'); if (t) { $('#ctop').value = t.dataset.topic; return; }
    const cu = e.target.closest('[data-cust]'); if (cu) return playCustom(cu.dataset.cust);
    const cd = e.target.closest('[data-cdel]'); if (cd) return delCustom(cd.dataset.cdel);
  };
  $('#cgo').onclick = e => { const t = $('#ctop').value.trim(); if (!t) { $('#ctop').focus(); return toast('Écris un sujet ou choisis une suggestion.'); } makeCustom(t, $('#clvl').value, e.currentTarget); };
  $('#sgo').onclick = e => aiStory(e.currentTarget);
}

/* ——— profil ——— */
function pageProfile(v) {
  const st = vsStats(); const d = new Date(), lv = levelInfo();
  const days = Array.from({ length: 7 }, (_, i) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate() - 6 + i); return { k: dayKey(x), l: x.toLocaleDateString('fr-FR', { weekday: 'short' }).slice(0, 3) }; });
  const mx = Math.max(10, ...days.map(x => S.ex[x.k] || 0));
  const active = Object.keys(S.ex).filter(k => S.ex[k] > 0).length;
  const sw = (k, l, p) => `<div class="set"><div><b>${l}</b><p>${p}</p></div><button class="sw ${S.set[k] ? 'on' : ''}" data-sw="${k}" role="switch" aria-checked="${!!S.set[k]}" aria-label="${esc(l)}"></button></div>`;
  v.innerHTML = `<div class="row" style="margin-top:10px;gap:16px"><div style="flex:none">${mascot('happy', 90)}</div><div style="flex:1"><input id="pname" value="${esc(S.name)}" aria-label="Ton prénom" style="font:800 34px/1.1 'Baloo 2',sans-serif;border:0;background:none;width:100%;padding:0"><p class="mute" style="margin:0">Apprend depuis le ${new Date(S.created).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}</p><p class="mute" style="margin:0" id="syncst">${syncLabel()}</p></div></div>
  <h2 class="sec">Mon niveau</h2><div class="card">${levelCard()}<button class="btn ghost sm" id="plvl" style="margin-top:14px">Ajuster mon niveau</button></div>
  <h2 class="sec">Statistiques</h2><div class="kpis">
   <div class="kpi c-gem">${I.check}<div><b>${S.stats.lessons}</b><span>leçons terminées</span></div></div>
   <div class="kpi" style="color:var(--good)">${I.book}<div><b>${Object.keys(S.words).length}</b><span>mots appris</span></div></div>
   <div class="kpi" style="color:var(--plum)">${I.table}<div><b>${st.mastered}</b><span>formes maîtrisées</span></div></div>
   <div class="kpi" style="color:var(--sunc)">${I.target}<div><b>${st.acc} %</b><span>précision sur les verbes</span></div></div>
   <div class="kpi" style="color:var(--brand)">${I.clock}<div><b>${active}</b><span>jours de pratique</span></div></div></div>
  <h2 class="sec">7 derniers jours</h2><div class="card"><p class="mute" style="margin:0 0 8px">Bonnes réponses par jour</p><div class="bars">${days.map(x => `<div><b>${S.ex[x.k] || ''}</b><i style="height:${(S.ex[x.k] || 0) / mx * 100}%;${x.k === today() ? '' : 'opacity:.7'}"></i>${esc(x.l)}</div>`).join('')}</div></div>
  <h2 class="sec">${esc(d.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }))}</h2><div class="card">${monthCal(d.getFullYear(), d.getMonth())}</div>
  <h2 class="sec">Réglages</h2><div class="card">
   ${sw('sound', 'Effets sonores', 'Petits sons pour les bonnes et mauvaises réponses.')}
   ${sw('listen', 'Exercices d’écoute', canSpeak() ? 'Dictées et phrases lues à voix haute.' : 'Aucune voix espagnole trouvée sur cet appareil.')}
   ${sw('vos', 'Vosotros', 'Désactive-le pour l’espagnol d’Amérique latine (ustedes uniquement).')}
   ${sw('strict', 'Accents stricts pour les verbes', 'hablo et habló sont deux formes différentes : un accent manquant compte comme une erreur.')}
   <div class="set"><div><b>Vitesse de la voix</b><p>Pour les phrases lues.</p></div><select class="sel" id="prate" aria-label="Vitesse de la voix">${[[0.75, 'Lente'], [0.95, 'Normale'], [1.1, 'Rapide']].map(([r, l]) => `<option value="${r}" ${S.set.rate === r ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
  </div>
  <h2 class="sec">Données</h2><div class="card list"><p style="margin:0" class="mute">Copie ta progression pour la garder de côté, ou colle une sauvegarde pour la restaurer.</p>
   <div class="row"><button class="btn ghost sm" id="pexp">Copier ma sauvegarde</button><button class="btn ghost sm" id="pimp">Restaurer une sauvegarde</button><button class="btn bad sm" id="preset">Tout réinitialiser</button></div></div>`;
  $('#plvl').onclick = levelModal;
  $('#pname').onchange = e => { S.name = e.target.value.trim().slice(0, 24) || 'Moi'; save(); };
  $('#prate').onchange = e => { S.set.rate = +e.target.value; save(); say('Hola, ¿qué tal?'); };
  v.onclick = e => { const s = e.target.closest('[data-sw]'); if (s) { S.set[s.dataset.sw] = !S.set[s.dataset.sw]; save(); render(); } };
  $('#pexp').onclick = async () => { const data = JSON.stringify({ S, VS, CUST }); try { await navigator.clipboard.writeText(data); toast('Sauvegarde copiée.'); } catch (e) { modal(`<h2>Ta sauvegarde</h2><p class="mute">Sélectionne et copie ce texte.</p><textarea class="ans" style="min-height:200px" readonly>${esc(data)}</textarea>`); } };
  $('#pimp').onclick = () => {
    const b = modal(`<h2>Restaurer</h2><p class="mute">Colle ici une sauvegarde copiée depuis Chispa. Elle remplacera ta progression actuelle.</p><textarea class="ans" id="impt" style="min-height:180px"></textarea><button class="btn wide" id="impgo">Restaurer</button>`);
    b.querySelector('#impgo').onclick = () => {
      try { const d = JSON.parse($('#impt').value); if (!d.S) throw 0; S = migrate(d.S); S.updated = Date.now(); VS = d.VS || {}; CUST = d.CUST || []; C.setCustom(S.cverbs); resetPools(); save('prog', ...Object.keys(VS).map(t => 'vs:' + t), ...CUST.map(c => 'cu:' + c.id)); closeModal(); dailyRollover(); render(); toast('Progression restaurée.'); }
      catch (e) { toast('Ce texte n’est pas une sauvegarde valide.'); }
    };
  };
  $('#preset').onclick = () => confirmBox('Tout réinitialiser ?', 'Ta série, ton XP, tes verbes et tes leçons sur mesure seront effacés.', 'Effacer', () => {
    const oldT = Object.keys(VS), oldC = CUST.map(c => c.id);
    S = freshState(); S.updated = Date.now(); VS = {}; CUST = []; resetPools(); C.setCustom({});
    save('prog', ...oldT.map(t => 'vs:' + t), ...oldC.map(id => 'cu:' + id)); dailyRollover(); render();
  });
}

/* ——— démarrage ——— */
function boot(data) {
  loadLocal();
  if (data && data.S) { S = migrate(data.S); VS = data.VS || VS; CUST = data.CUST || CUST; C.setCustom(S.cverbs); }
  dailyRollover();
  if (!S.placed || S.placed.kind !== 'score') {
    if (S.placed && !S.granted) { const n = [], v = []; for (let ui = 0; ui < 5; ui++) { COURSE[ui].L.forEach((l, li) => { if (S.nodes['u' + ui + 'l' + li] === 1) n.push('u' + ui + 'l' + li); }); if (S.nodes['u' + ui + 't'] === 1) n.push('u' + ui + 't'); } for (let ui = 0; ui < 2; ui++) VPATH[ui].N.forEach((x, ni) => { if (S.vnodes[ui + '.' + ni] === 1) v.push(ui + '.' + ni); }); S.granted = { n, v }; }
    placeDuo('15,1');
  }
  const h = location.hash.slice(1); if (TABS.some(t => t[0] === h)) route = h;
  render(); drainNotes();
  try { window.claude && window.claude.hot && window.claude.hot.snapshot && window.claude.hot.snapshot(() => ({ S, VS, CUST })); } catch (e) { }
  setTimeout(() => {
    dbInit();
    if (window.claude && window.claude.use) window.claude.use('tts').then(t => { ttsCap = t; }).catch(() => { });
  }, 0);
  setInterval(() => { const d = today(); if (boot.day !== d) { boot.day = d; dailyRollover(); if (!L) render(); } }, 60e3); boot.day = today();
}
{
  const h = window.claude && window.claude.hot;
  if (h && h.ready) h.ready(boot); else boot(h && h.data || {});
}

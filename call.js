/* Chispa — appel vocal avec Chispa (avatar animé, 3 à 4 minutes) */
'use strict';
I.phone = sv('<path fill="currentColor" d="M6.6 2.5h2.8l1.4 4.6-2 1.6a12 12 0 0 0 6.5 6.5l1.6-2 4.6 1.4v2.8A2.6 2.6 0 0 1 18.9 20 16.9 16.9 0 0 1 4 5.1a2.6 2.6 0 0 1 2.6-2.6z"/>');
I.hang = sv('<g transform="rotate(135 12 12)"><path fill="currentColor" d="M6.6 2.5h2.8l1.4 4.6-2 1.6a12 12 0 0 0 6.5 6.5l1.6-2 4.6 1.4v2.8A2.6 2.6 0 0 1 18.9 20 16.9 16.9 0 0 1 4 5.1a2.6 2.6 0 0 1 2.6-2.6z"/></g>');
I.mic = sv('<rect x="8.5" y="2.5" width="7" height="12" rx="3.5" fill="currentColor"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3.5" stroke="currentColor" stroke-width="2.2" fill="none" stroke-linecap="round"/>');
I.send = sv('<path fill="currentColor" d="M3 20.5 21.5 12 3 3.5l2.5 7L15 12l-9.5 1.5z"/>');
I.replay = sv('<path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4.5h4.5" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>');

const CALL_MODES = [
  { id: 'mix', t: 'Surprise', d: 'Chispa choisit : verbes, vocabulaire ou discussion.' },
  { id: 'verbs', t: 'Temps de verbes', d: 'Des questions qui t’obligent à conjuguer, au niveau où tu en es.' },
  { id: 'vocab', t: 'Vocabulaire', d: 'Les mots de ton unité en cours et ceux que tu oublies.' },
  { id: 'chat', t: 'Discussion libre', d: 'Une conversation normale, sur un sujet du quotidien.' },
];
const TOPICS = ['ton week-end', 'ta journée de travail', 'la nourriture et les restaurants', 'tes vacances idéales', 'ta famille', 'tes loisirs', 'ta ville', 'un film ou une série', 'tes projets', 'le sport', 'la météo et les saisons', 'tes amis'];
const QUICK = ['¿Puedes repetir?', 'No entiendo.', 'Más despacio, por favor.', '¿Cómo se dice… en español?'];
let SAMPLE = null, DICT = null, CALL = null;
const callPrefs = () => (S.callp = S.callp || { mode: 'mix', dur: 4, topic: '' });

function callCaps() {
  const c = window.claude; if (!c || !c.use) return Promise.resolve();
  return Promise.all([c.use('sample').then(x => { SAMPLE = x; }).catch(() => { }), c.use('dictation').then(x => { DICT = x; }).catch(() => { })]);
}

/* ——— page d’accueil de l’appel ——— */
function pageCall(v) {
  const pr = callPrefs();
  const last = (S.calls || []).slice(-4).reverse();
  v.innerHTML = `<div class="hero" style="--c:#16313a;--cd:#0b1b20;margin-top:8px"><div><h1>Appel avec Chispa</h1><p>Une vraie conversation à voix haute, de 3 ou 4 minutes, adaptée à ton niveau (score ${String(levelInfo().score).replace('.', ',')}). À la fin, Chispa te fait un bilan.</p></div><div style="flex:none">${mascot('happy', 96)}</div></div>
  <h2 class="sec">Que veux-tu pratiquer ?</h2><div class="list" id="cmodes">${CALL_MODES.map(m => `<button class="tile2" data-cm="${m.id}" aria-pressed="${pr.mode === m.id}" style="--c:${({ mix: 'var(--brand)', verbs: 'var(--plum)', vocab: 'var(--teal)', chat: 'var(--blue)' })[m.id]};${pr.mode === m.id ? 'border-color:var(--c);background:var(--bg2)' : ''}"><div class="ic">${m.id === 'verbs' ? I.verbs : m.id === 'vocab' ? I.book : m.id === 'chat' ? I.chat : I.sparkle}</div><div><h3>${m.t}</h3><p>${m.d}</p></div></button>`).join('')}</div>
  ${pr.mode === 'chat' ? `<div class="card" style="margin-top:12px"><b>Sujet</b> <span class="mute">(facultatif)</span><input class="vsearch" id="ctopic" style="margin-top:8px" placeholder="ex. mon travail, un voyage au Mexique…" value="${esc(pr.topic)}" aria-label="Sujet de la discussion"></div>` : ''}
  <h2 class="sec">Durée</h2><div class="chips">${[3, 4].map(n => `<button class="ch2 ${pr.dur === n ? 'on' : ''}" data-cd="${n}">${n} minutes</button>`).join('')}</div>
  <button class="btn wide" id="cstart" style="margin-top:22px;min-height:60px;font-size:18px"><span style="width:26px">${I.phone}</span> Appeler Chispa</button>
  <div class="card" style="margin-top:16px" id="chow"></div>
  <div class="card" style="margin-top:12px" id="cvoice"></div>
  ${last.length ? `<h2 class="sec">Derniers appels</h2><div class="card">${last.map(c => `<div class="set"><div><b>${esc(CALL_MODES.find(m => m.id === c.m)?.t || '')}</b><p>${esc(new Date(c.t).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }))} · ${Math.round(c.s / 60)} min · ${c.n} réplique${c.n > 1 ? 's' : ''}</p></div><span class="mute">${c.c} correction${c.c > 1 ? 's' : ''}</span></div>`).join('')}</div>` : ''}`;
  const SELF = window.CHISPA_SELF;
  const how = () => {
    const el = $('#chow'); if (!el) return;
    if (SELF && !SELF.getKey()) {
      el.innerHTML = `<b>Clé d’IA</b><p style="margin:4px 0 8px" class="mute">Pour que Chispa te réponde, colle ici ta clé de l’API Anthropic (elle commence par « sk-ant- »). Elle reste sur ce téléphone.</p><div style="display:flex;gap:8px"><input class="vsearch" id="ckey" type="password" autocomplete="off" placeholder="sk-ant-…" aria-label="Clé d’IA" style="flex:1"><button class="btn sm" id="ckeyok">OK</button></div>`;
      $('#ckeyok').onclick = () => { const k = $('#ckey').value.trim(); if (!/^sk-ant-/.test(k)) return toast('Cette clé ne ressemble pas à une clé Anthropic (sk-ant-…).'); SELF.setKey(k); toast('Clé enregistrée'); callCaps().then(how); };
      return;
    }
    el.innerHTML = !SAMPLE && window.claude ? '<p style="margin:0" class="mute">Préparation de l’appel…</p>'
      : !window.claude ? '<p style="margin:0">L’appel a besoin de la version claude.ai de Chispa.</p>'
        : DICT ? `<b>Comment parler</b><p style="margin:4px 0 0" class="mute">Touche le gros micro et parle en espagnol : ta phrase part toute seule quand tu t’arrêtes. Tu peux aussi écrire.${SELF ? ' La première fois, autorise le micro et la reconnaissance vocale.' : ''}</p>${SELF ? '<button class="link" id="ckeydel" style="margin-top:8px">Changer de clé d’IA</button>' : ''}`
          : `<b>Comment parler sur ce téléphone</b><p style="margin:4px 0 0" class="mute">Touche le champ de réponse, puis le <b>micro du clavier</b> pour dicter ta phrase, et envoie. Pour que la dictée comprenne l’espagnol, ajoute le clavier espagnol (Réglages › Général › Clavier › Claviers) et passe dessus pendant l’appel.</p>`;
    const kd = $('#ckeydel'); if (kd) kd.onclick = () => confirmBox('Changer de clé d’IA ?', 'La clé actuelle sera supprimée de ce téléphone.', 'Supprimer', () => { SELF.setKey(''); SAMPLE = null; how(); });
  };
  how(); callCaps().then(how); voicePick();
  v.onclick = e => {
    const m = e.target.closest('[data-cm]'); if (m) { pr.mode = m.dataset.cm; save(); return pageCall(v); }
    const d = e.target.closest('[data-cd]'); if (d) { pr.dur = +d.dataset.cd; save(); return pageCall(v); }
  };
  const tp = $('#ctopic'); if (tp) tp.onchange = () => { pr.topic = tp.value.trim().slice(0, 80); save(); };
  $('#cstart').onclick = () => { if (tp) pr.topic = tp.value.trim().slice(0, 80); startCall(); };
}

/* ——— choix de la voix ——— */
function voicePick() {
  const el = $('#cvoice'); if (!el) return;
  const G = window.CHISPA_TTS;
  if (G && !G.getKey()) {
    el.innerHTML = `<b>Voix naturelle de Google</b><p class="mute" style="margin:4px 0 8px">Colle ta clé Google Cloud (elle commence par « AIza »). Gratuit jusqu’à 1 million de caractères par mois.</p><div style="display:flex;gap:8px"><input class="vsearch" id="cgkey" type="password" autocomplete="off" placeholder="AIza…" aria-label="Clé Google" style="flex:1"><button class="btn sm" id="cgok">OK</button></div><div id="cvlocal" style="margin-top:14px"></div>`;
    $('#cgok').onclick = () => { const k = $('#cgkey').value.trim(); if (!/^AIza/.test(k)) return toast('Une clé Google commence par « AIza ».'); G.setKey(k); G.setOn(true); voicePick(); };
    return localVoices($('#cvlocal'));
  }
  if (G) {
    const on = G.on();
    el.innerHTML = `<b>Voix de Chispa</b><div class="chips" style="margin-top:8px"><button class="ch2 ${on ? 'on' : ''}" data-gv="1">Voix Google</button><button class="ch2 ${on ? '' : 'on'}" data-gv="0">Voix de l’iPhone</button></div><div id="cvg" style="margin-top:10px"></div>`;
    el.querySelectorAll('[data-gv]').forEach(b => b.onclick = () => { G.setOn(b.dataset.gv === '1'); voicePick(); });
    const box = $('#cvg');
    if (!on) return localVoices(box);
    box.innerHTML = '<p class="mute" style="margin:0">Chargement des voix…</p>';
    G.voices().then(vs => {
      if (!$('#cvg')) return;
      const nice = n => n.replace('es-ES-', '').replace(/Chirp3-HD-/, 'HD · ').replace(/Neural2-/, 'Neural · ').replace(/Wavenet-/, 'WaveNet · ');
      const cur = G.getVoice();
      if (!vs.some(v => v.name === cur) && vs.length) G.setVoice((vs.find(v => /Neural2/.test(v.name)) || vs[0]).name);
      box.innerHTML = `<div style="display:flex;gap:8px"><select class="vsearch" id="cgsel" style="flex:1" aria-label="Voix Google">${vs.map(v => `<option value="${esc(v.name)}" ${v.name === G.getVoice() ? 'selected' : ''}>${esc(nice(v.name))} (${v.g === 'FEMALE' ? 'femme' : v.g === 'MALE' ? 'homme' : '—'})</option>`).join('')}</select><button class="btn sm" id="cgtest">Écouter</button></div>
      <p class="mute" style="margin:8px 0 0">Les voix « HD » sont les plus naturelles, mais leur part gratuite est plus petite. Les voix « Neural » restent gratuites pour des centaines d’appels par mois.</p><div id="cgusage"></div><button class="link" id="cgdel" style="margin-top:6px">Changer de clé Google</button>`;
      gUsage();
      $('#cgsel').onchange = e => G.setVoice(e.target.value);
      $('#cgtest').onclick = () => { const b = $('#cgtest'); b.disabled = true; G.speak('¡Hola! Soy Chispa. ¿Qué tal estás hoy?', .95).catch(e => toast(gErr(e))).finally(() => { b.disabled = false; gUsage(); }); };
      $('#cgdel').onclick = () => confirmBox('Changer de clé Google ?', 'La clé actuelle sera supprimée de ce téléphone.', 'Supprimer', () => { G.setKey(''); voicePick(); });
    }).catch(e => {
      if (!$('#cvg')) return;
      box.innerHTML = `<p style="margin:0;color:var(--bad)">${esc(gErr(e))}</p><button class="link" id="cgdel" style="margin-top:6px">Changer de clé Google</button>`;
      $('#cgdel').onclick = () => { G.setKey(''); voicePick(); };
    });
    return;
  }
  localVoices(el, true);
}
function gUsage() {
  const el = $('#cgusage'), G = window.CHISPA_TTS; if (!el || !G || !G.usage) return;
  const u = G.usage(), fmt = n => n.toLocaleString('fr-FR');
  const mois = new Date().toLocaleDateString('fr-FR', { month: 'long' });
  const row = (lab, n) => { const pct = Math.min(100, n / 1e6 * 100); return `<div style="margin-top:8px"><div style="display:flex;justify-content:space-between;font-size:15px"><span>${lab}</span><b>${fmt(n)} / 1 000 000</b></div><div style="height:8px;border-radius:9px;background:var(--line);overflow:hidden;margin-top:4px"><i style="display:block;height:100%;width:${pct.toFixed(1)}%;background:${pct > 80 ? 'var(--bad)' : 'var(--teal)'}"></i></div></div>`; };
  el.innerHTML = `<div style="margin-top:12px;padding-top:10px;border-top:2px solid var(--line)"><b style="font-size:15px">Consommation en ${mois}</b>${row('Voix HD', u.hd)}${row('Voix Neural', u.std)}
  <p class="mute" style="margin:6px 0 0;font-size:14px">≈ ${fmt(Math.round((u.hd + u.std) / 1500))} appel${(u.hd + u.std) >= 3000 ? 's' : ''} de 4 min. Un appel ≈ 1 500 caractères. Compté sur ce téléphone seulement ; repart à zéro chaque mois.</p></div>`;
}
function gErr(e) {
  const c = e && e.code || '';
  return c === 'bad_key' ? 'Clé Google refusée : vérifie que tu l’as copiée en entier.'
    : c === 'forbidden' ? 'Google refuse : active « Cloud Text-to-Speech API » dans ton projet, et vérifie que la facturation est configurée.'
      : c === 'play' ? 'Le son n’a pas démarré : touche « Écouter » à nouveau.'
        : 'La voix Google ne répond pas' + (e && e.message ? ' (' + e.message.slice(0, 90) + ')' : '') + '.';
}
function localVoices(el, title) {
  if (!el) return;
  if (!('speechSynthesis' in window)) { el.innerHTML = ''; return; }
  if (!ES_VOICES.length) { loadVoices(); if (!ES_VOICES.length) { el.innerHTML = '<p class="mute" style="margin:0">Aucune voix espagnole trouvée sur cet appareil.</p>'; setTimeout(() => { if (document.contains(el)) localVoices(el, title); }, 800); return; } }
  const q = v => /premium/i.test(v.voiceURI + v.name) ? ' · premium' : /enhanced|amélior|mejorad/i.test(v.voiceURI + v.name) ? ' · améliorée' : '';
  const iOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const good = ES_VOICES.some(v => q(v));
  el.innerHTML = `${title ? '<b>Voix de Chispa</b>' : '<b style="font-size:15px">Voix de l’iPhone</b>'}<div style="display:flex;gap:8px;margin-top:8px"><select class="vsearch" id="cvsel" style="flex:1" aria-label="Voix de l’appareil">${ES_VOICES.map(v => { const same = ES_VOICES.filter(x => x.name === v.name && x.lang === v.lang); const nb = same.length > 1 ? ' · ' + (same.indexOf(v) + 1) : ''; return `<option value="${esc(v.voiceURI)}" ${esVoice && v.voiceURI === esVoice.voiceURI ? 'selected' : ''}>${esc(v.name)} (${esc(v.lang)})${nb}${q(v)}</option>`; }).join('')}</select><button class="btn sm" id="cvtest">Écouter</button></div>
  ${good || window.CHISPA_TTS ? '' : `<p class="mute" style="margin:8px 0 0">Pour une voix plus naturelle, télécharge une voix espagnole « premium » ou « améliorée »${iOS ? ' : Réglages › Accessibilité › Lire et énoncer › Voix › Espagnol. Si deux voix portent le même nom, essaie les deux avec « Écouter ».' : ' dans les réglages de voix de ton appareil.'}</p>`}`;
  $('#cvsel').onchange = e => { S.set.voice = e.target.value; save(); flush(); loadVoices(); };
  $('#cvtest').onclick = () => { try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance('¡Hola! Soy Chispa. ¿Qué tal estás hoy?'); u.voice = esVoice; u.lang = esVoice.lang; u.rate = .95; speechSynthesis.speak(u); } catch (e) { } };
}

/* ——— avatar animé ——— */
function avatarSVG() {
  return `<svg viewBox="0 0 122 150" class="cav" aria-hidden="true"><ellipse cx="61" cy="143" rx="34" ry="6" fill="#000" opacity=".25"/>
  <g id="cvbody">
   <path id="cvarmL" d="M24 86q-10 6-12 16" stroke="#e0462a" stroke-width="7" fill="none" stroke-linecap="round"/><path id="cvarmR" d="M98 86q10 6 12 16" stroke="#e0462a" stroke-width="7" fill="none" stroke-linecap="round"/>
   <path d="M61 30C30 26 18 54 22 86c4 30 26 50 39 52 14-2 36-22 40-52 4-32-9-60-40-56z" fill="#ff5a36"/>
   <path d="M61 30c21-2 36 18 40 40-6 34-22 58-40 68 18-16 26-44 22-70-2-18-10-32-22-38z" fill="#d9401f" opacity=".55"/>
   <ellipse cx="40" cy="48" rx="8" ry="13" fill="#fff" opacity=".35" transform="rotate(25 40 48)"/>
   <path d="M42 32q19-12 38 0-8 8-19 6-11 2-19-6z" fill="#2f9e44"/><path id="cvstem" d="M61 30q-2-14 10-24" stroke="#2f9e44" stroke-width="7" fill="none" stroke-linecap="round"/>
   <g id="cveyes"><ellipse cx="47" cy="66" rx="9" ry="11" fill="#fff"/><ellipse cx="75" cy="66" rx="9" ry="11" fill="#fff"/>
    <g id="cvpup"><circle cx="49" cy="68" r="5.5" fill="#2b1a14"/><circle cx="77" cy="68" r="5.5" fill="#2b1a14"/><circle cx="51" cy="65.5" r="1.8" fill="#fff"/><circle cx="79" cy="65.5" r="1.8" fill="#fff"/></g>
    <rect id="cvlid" x="36" y="54" width="50" height="0" fill="#ff5a36"/></g>
   <path id="cvbrow" d="M39 52q8-4 15 0M68 52q8-4 15 0" stroke="#7a2412" stroke-width="2.6" fill="none" stroke-linecap="round" opacity="0"/>
   <ellipse cx="36" cy="82" rx="7" ry="4.5" fill="#ff9e9e" opacity=".8"/><ellipse cx="86" cy="82" rx="7" ry="4.5" fill="#ff9e9e" opacity=".8"/>
   <path id="cvsmile" d="M50 86q11 10 22 0" stroke="#3b1a10" stroke-width="4" fill="none" stroke-linecap="round"/>
   <g id="cvmouth" opacity="0"><ellipse id="cvmo" cx="61" cy="89" rx="10" ry="4" fill="#5a1708"/><ellipse id="cvtg" cx="61" cy="92" rx="6" ry="2" fill="#ff8a8a"/></g>
  </g></svg>`;
}
const AV = { talk: false, phase: 'idle', open: 0, target: 0, blinkAt: 0, raf: 0, t0: 0 };
function avatarLoop(t) {
  if (!CALL) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const s = t / 1000;
  if (AV.talk) { AV.target = .25 + .75 * Math.abs(Math.sin(s * 11) * Math.sin(s * 4.3 + 1)) ; } else AV.target = 0;
  AV.open += (AV.target - AV.open) * .35;
  const mo = $('#cvmo'), tg = $('#cvtg'), mouth = $('#cvmouth'), smile = $('#cvsmile');
  if (mo) {
    const talking = AV.talk || AV.open > .05;
    mouth.setAttribute('opacity', talking ? 1 : 0); smile.setAttribute('opacity', talking ? 0 : 1);
    mo.setAttribute('ry', (2 + AV.open * 8).toFixed(2)); mo.setAttribute('rx', (11 - AV.open * 2).toFixed(2));
    tg.setAttribute('cy', (90 + AV.open * 5).toFixed(2)); tg.setAttribute('opacity', AV.open > .3 ? 1 : 0);
  }
  // clignement
  const lid = $('#cvlid');
  if (lid) {
    if (t > AV.blinkAt) AV.blinkAt = t + 2600 + Math.random() * 2600;
    const k = AV.blinkAt - t; const h = k < 140 ? Math.sin(k / 140 * Math.PI) * 24 : 0;
    lid.setAttribute('height', h.toFixed(1));
  }
  // regard et posture selon la phase
  const pup = $('#cvpup'), body = $('#cvbody'), brow = $('#cvbrow');
  if (pup && !reduce) {
    const look = AV.phase === 'thinking' ? 'translate(3 -3)' : AV.phase === 'listening' ? `translate(${(Math.sin(s * .7) * 1).toFixed(2)} 0)` : 'translate(0 0)';
    pup.setAttribute('transform', look);
    const bob = AV.talk ? Math.sin(s * 7) * 1.6 : AV.phase === 'listening' ? Math.sin(s * 2) * .8 : Math.sin(s * 1.5) * .6;
    const tilt = AV.phase === 'listening' ? 4 : AV.phase === 'thinking' ? -3 : 0;
    body.setAttribute('transform', `translate(0 ${bob.toFixed(2)}) rotate(${tilt} 61 90)`);
    brow.setAttribute('opacity', AV.phase === 'thinking' ? 1 : 0);
    const arm = AV.talk ? Math.sin(s * 5) * 6 : 0;
    $('#cvarmR').setAttribute('d', `M98 86q10 ${6 - arm} 12 ${16 - arm * 2}`);
  }
  AV.raf = requestAnimationFrame(avatarLoop);
}
function setPhase(p) {
  if (!CALL) return; AV.phase = p; CALL.phase = p;
  const o = $('#call'); if (!o) return;
  o.dataset.phase = p;
  $('#cstatus').textContent = { thinking: 'Chispa réfléchit…', speaking: 'Chispa parle', listening: DICT ? 'À toi : touche le micro' : 'À toi de répondre', ended: 'Appel terminé' }[p] || '';
  const busy = p !== 'listening';
  $$('#call .cq, #csend, #cmic').forEach(b => { b.disabled = busy && !(b.id === 'cmic' && CALL.rec); });
  const inp = $('#cinput'); if (inp) inp.disabled = busy;
}

/* ——— voix de Chispa ——— */
function speakP(text) {
  return new Promise(res => {
    let done = false; const fin = () => { if (done) return; done = true; AV.talk = false; clearTimeout(tm); res(); };
    AV.talk = true;
    let tm = setTimeout(fin, 2500 + text.length * 110);
    const G = window.CHISPA_TTS, rate = .95 * S.set.rate * (CALL && CALL.slow ? .75 : 1);
    if (G && G.on()) {
      clearTimeout(tm); tm = setTimeout(fin, 15000 + text.length * 150); // le temps de télécharger la voix
      G.speak(text, rate).then(fin, () => { if (!done) local(); });
      return;
    }
    local();
    function local() {
    try { window.CHISPA_AUDIO && window.CHISPA_AUDIO('playback'); } catch (e) { }
    if (esVoice) {
      try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.voice = esVoice; u.lang = esVoice.lang; u.rate = .92 * S.set.rate * (CALL && CALL.slow ? .75 : 1); u.onend = fin; u.onerror = fin; speechSynthesis.speak(u); return; } catch (e) { }
    }
    if (ttsCap) { ttsCap.speak(text, { language: 'es', rate: CALL && CALL.slow ? .75 : .92 }).then(fin, fin); return; }
    clearTimeout(tm); setTimeout(fin, 900 + text.length * 55);
    }
  });
}
function stopVoice() { try { window.CHISPA_TTS && window.CHISPA_TTS.stop(); } catch (e) { } try { speechSynthesis.cancel(); } catch (e) { } try { ttsCap && ttsCap.stop(); } catch (e) { } AV.talk = false; }

/* ——— objectifs de l’appel selon le mode et le niveau ——— */
function callPlan(mode) {
  const lv = levelInfo();
  if (mode === 'mix') mode = rnd(['verbs', 'vocab', 'chat']);
  const doneT = uniq(VPATH.flatMap((u, ui) => u.N.filter((n, ni) => S.vnodes[ui + '.' + ni] && n.tn).flatMap(n => n.tn)));
  const ids = vnodeIds(); const nextId = ids.find(id => !S.vnodes[id]);
  const nextN = nextId ? VPATH[+nextId.split('.')[0]].N[+nextId.split('.')[1]] : null;
  const tenses = uniq(doneT.concat(nextN && nextN.tn ? nextN.tn : [])).filter(t => !/^imp/.test(t));
  const knownT = tenses.length ? tenses : ['pres'];
  let goal = '';
  if (mode === 'verbs') {
    const due = vsDue().filter(d => knownT.includes(d.t)).slice(0, 6).map(d => `${d.v} (${C.TN[d.t].es}, ${C.PRON_S[d.p]})`);
    const verbs = uniq((nextN && nextN.v || []).concat(S.vsel.verbs)).slice(0, 10);
    goal = `Fais pratiquer les temps : ${knownT.map(t => C.TN[t].es).join(', ')}. Pose des questions qui obligent l’apprenant à conjuguer lui-même (par ex. « ¿Qué haces normalmente los sábados? »), en variant les personnes. Verbes à privilégier : ${verbs.join(', ')}.${due.length ? ` Formes à revoir en priorité : ${due.join(' ; ')}.` : ''} Quand il conjugue, remplis le champ "verbe".`;
  } else if (mode === 'vocab') {
    const u = COURSE[Math.min(lv.unit - 1, COURSE.length - 1)];
    const unitW = u.L.flatMap(l => l.w).map(W);
    const weak = Object.entries(S.words).map(([es, w]) => ({ es, fr: w.fr, st: wordStrength(w) })).sort((a, b) => a.st - b.st).slice(0, 6);
    const words = uniq(weak.map(w => `${w.es} (${w.fr})`).concat(pick(unitW, 8).map(w => `${w.es} (${w.fr})`))).slice(0, 12);
    goal = `Fais pratiquer ce vocabulaire en contexte (thème de l’unité en cours : « ${u.t} ») : ${words.join(', ')}. Amène l’apprenant à employer ces mots : petites mises en situation, « ¿Cómo se dice … en español? », questions sur sa vie.`;
  } else {
    const topic = callPrefs().topic || rnd(TOPICS);
    goal = `Conversation naturelle et chaleureuse sur ce sujet : ${topic}. Intéresse-toi vraiment à ses réponses, rebondis dessus.`;
  }
  return { mode, goal, tenses: knownT, level: `${lv.cefr} (score Duolingo d’environ ${String(lv.score).replace('.', ',')})` };
}
function callPrompt(final) {
  const c = CALL, remain = Math.max(0, Math.round((c.end - Date.now()) / 1000));
  const hist = c.hist.slice(-14).map(h => `${h.r === 'c' ? 'Chispa' : 'Apprenant'} : ${h.es}`).join('\n') || '(début de l’appel)';
  return `Tu es Chispa, un petit piment espagnol jovial, partenaire de conversation au téléphone d’un francophone qui apprend l’espagnol d’Espagne. Niveau de l’apprenant : ${c.plan.level}.
Objectif de l’appel : ${c.plan.goal}
Règles :
- Parle uniquement en espagnol, adapté à son niveau : 1 ou 2 phrases courtes (25 mots maximum en tout), vocabulaire simple, temps qu’il connaît (${c.plan.tenses.map(t => C.TN[t].es).join(', ')}). Termine en général par une question pour relancer.
- Ses messages viennent d’une dictée vocale : ignore majuscules, ponctuation, accents écrits et probables erreurs de reconnaissance. Ne corrige que de vraies fautes de langue (conjugaison, genre, mot faux, ordre des mots).
- S’il fait une vraie faute, reformule naturellement la bonne version dans ta réponse et remplis "correction" (sinon null). Une seule correction par réplique, la plus utile.
- S’il parle français, dit qu’il ne comprend pas ou demande de répéter, simplifie et aide-le (tu peux donner un mot en français entre parenthèses).
- Ton chaleureux, encourageant, naturel, comme un ami au téléphone. Pas d’émojis.
${final ? '- L’appel se termine MAINTENANT : réponds brièvement à son dernier message si besoin, puis dis au revoir chaleureusement. Remplis aussi "bilan".' : `- Temps restant : ${remain} secondes.${remain < 50 ? ' Commence à conclure doucement.' : ''}`}
${c.hist.length ? '' : '- C’est le début : salue-le et lance la conversation selon l’objectif.\n'}
Conversation jusqu’ici :
${hist}

Réponds uniquement avec ce JSON :
{"say":"ta réplique en espagnol","fr":"sa traduction en français","correction":null ou {"dit":"ce qu’il a dit (extrait)","correct":"la bonne version","pourquoi":"explication très courte en français"},"verbe":null ou {"infinitif":"verbe qu’il a conjugué","temps":"un de : ${c.plan.tenses.join(', ')}","personne":0 à 5 (yo=0, tú=1, él=2, nosotros=3, vosotros=4, ellos=5),"juste":true ou false}${final ? ',"bilan":{"bravo":["1 ou 2 points forts, en français"],"a_revoir":["1 à 3 points à retravailler, en français"]}' : ''}}`;
}

/* ——— déroulement de l’appel ——— */
function startCall() {
  if (!window.claude) return toast('L’appel a besoin de la version claude.ai de Chispa.');
  if (!SAMPLE) { toast('Connexion à Chispa… réessaie dans un instant.'); callCaps(); return; }
  // débloque la voix sur iPhone : la première lecture doit partir du toucher
  try { if (esVoice) { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; u.voice = esVoice; speechSynthesis.speak(u); } } catch (e) { }
  const pr = callPrefs();
  CALL = { u0: (() => { const G = window.CHISPA_TTS; if (!G || !G.usage || !G.on()) return null; const u = G.usage(); return u.hd + u.std; })(), plan: callPlan(pr.mode), mode: pr.mode, t0: Date.now(), end: Date.now() + pr.dur * 60e3, hist: [], corr: [], verbs: 0, n: 0, phase: 'thinking', rec: false, ending: false, slow: false, buf: '', lastFr: '' };
  const o = document.createElement('div'); o.id = 'call'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-label', 'Appel avec Chispa');
  o.innerHTML = `<div class="cbar"><div><b>Chispa</b><span id="cstatus"></span></div><div class="ctime" id="ctime">${pr.dur}:00</div><div class="cself"><span>${esc((S.name || 'M')[0].toUpperCase())}</span><small>Toi</small></div></div>
  <div class="cstage"><div class="cring"></div>${avatarSVG()}<div class="cdots"><i></i><i></i><i></i></div></div>
  <div class="ccap"><div id="csay" aria-live="polite"></div><div id="cfr" class="hide"></div><div id="cme"></div><div id="ccorr"></div></div>
  <div class="cquick">${QUICK.map(q => `<button class="cq" data-q="${esc(q)}">${esc(q)}</button>`).join('')}</div>
  <div class="cctl">
   <button class="cbtn" id="chelp" aria-label="Traduction en français"><b>FR</b></button>
   <button class="cbtn" id="crep" aria-label="Répéter plus lentement">${I.replay}</button>
   ${DICT ? `<button class="cbtn big" id="cmic" aria-label="Parler">${I.mic}</button>` : ''}
   <button class="cbtn red" id="chang" aria-label="Raccrocher">${I.hang}</button>
  </div>
  <form class="cinrow" id="cform"><input id="cinput" autocomplete="off" autocapitalize="sentences" placeholder="${DICT ? 'Ou écris ta réponse…' : 'Réponds en espagnol (micro du clavier)'}" aria-label="Ta réponse"><button class="cbtn sm" id="csend" aria-label="Envoyer">${I.send}</button></form>`;
  document.body.appendChild(o); document.body.style.overflow = 'hidden';
  AV.raf = requestAnimationFrame(avatarLoop);
  $('#chang').onclick = () => hangUp();
  $('#chelp').onclick = () => { $('#cfr').classList.toggle('hide'); };
  $('#crep').onclick = () => { const last = CALL.hist.filter(h => h.r === 'c').pop(); if (!last || CALL.phase === 'thinking') return; CALL.slow = true; const p = CALL.phase; setPhase('speaking'); speakP(last.es).then(() => { CALL.slow = false; if (CALL && CALL.phase === 'speaking') setPhase(p === 'speaking' ? 'listening' : p); }); };
  o.querySelector('.cquick').onclick = e => { const b = e.target.closest('[data-q]'); if (!b || b.disabled) return; if (b.dataset.q.includes('…')) { const i = $('#cinput'); i.value = '¿Cómo se dice '; i.focus(); return; } userSays(b.dataset.q); };
  $('#cform').onsubmit = e => { e.preventDefault(); const i = $('#cinput'); const t = i.value.trim(); if (!t || CALL.phase !== 'listening') return; i.value = ''; userSays(t); };
  if (DICT) {
    $('#cmic').onclick = () => toggleMic();
    DICT.onPartial(({ text }) => { if (CALL && CALL.rec) $('#cme').textContent = (CALL.buf + ' ' + text).trim(); });
    DICT.onFinal(({ text }) => { if (CALL && (CALL.rec || CALL.stopping)) { CALL.buf = (CALL.buf + ' ' + text).trim(); $('#cme').textContent = CALL.buf; } });
    DICT.onState(({ state }) => { if (!CALL) return; const m = $('#cmic'); if (m) m.classList.toggle('on', state === 'listening'); if (state === 'idle' && CALL.rec && !CALL.stopping) { if (CALL.buf) toggleMic(); else { CALL.rec = false; $('#cme').textContent = 'Je n’ai rien entendu : touche le micro et réessaie.'; } } });
  }
  CALL.timer = setInterval(tick, 500); tick();
  aiTurn(false);
}
function tick() {
  if (!CALL) return;
  const ms = Math.max(0, CALL.end - Date.now()), s = Math.ceil(ms / 1000);
  const el = $('#ctime'); if (el) { el.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; el.classList.toggle('low', s <= 30); }
  if (ms <= 0 && !CALL.ending) { CALL.ending = true; if (CALL.phase === 'listening' && !CALL.rec) aiTurn(true); }
}
function toggleMic() {
  if (!CALL || !DICT) return;
  if (!CALL.rec) {
    if (CALL.phase !== 'listening') return;
    CALL.rec = true; CALL.buf = ''; $('#cme').textContent = '…';
    DICT.start().catch(e => { CALL.rec = false; $('#cmic').classList.remove('on'); toast(e && e.code === 'not_granted' ? 'Micro refusé : écris ta réponse à la place.' : 'Le micro n’a pas démarré, réessaie.'); });
    return;
  }
  CALL.rec = false; CALL.stopping = true;
  Promise.resolve(DICT.stop()).catch(() => { }).finally(() => { if (CALL) CALL.stopping = false; const t = (CALL && CALL.buf || '').trim(); if (!CALL) return; if (t) userSays(t); else { $('#cme').textContent = ''; if (CALL.ending) aiTurn(true); } });
}
function userSays(text) {
  if (!CALL || CALL.phase !== 'listening') return;
  CALL.hist.push({ r: 'u', es: text }); CALL.n++;
  S.ex[today()] = (S.ex[today()] || 0) + 1;
  $('#cme').textContent = text; $('#ccorr').innerHTML = '';
  const remain = CALL.end - Date.now();
  aiTurn(CALL.ending || remain < 12e3);
}
async function aiTurn(final) {
  if (!CALL) return;
  if (final) CALL.ending = true;
  setPhase('thinking');
  let j;
  try { j = await SAMPLE.json(callPrompt(final), { modelTier: 'quick' }); }
  catch (e) {
    if (!CALL) return;
    const code = e && e.code;
    $('#csay').textContent = code === 'rate_limited' ? 'Trop d’appels en peu de temps : réessaie dans quelques minutes.' : code === 'not_granted' ? 'Les réponses de Chispa sont désactivées pour cette page.' : code === 'bad_key' ? 'Ta clé d’IA est refusée : vérifie-la dans l’onglet Appel.' : code === 'no_credit' ? 'Le crédit de ta clé d’IA est épuisé (console.anthropic.com › Billing).' : 'La connexion a coupé. Renvoie ta réponse.' + (window.CHISPA_SELF && e && e.message ? ` (${e.message})` : '');
    if (final || ['not_granted', 'rate_limited', 'bad_key', 'no_credit'].includes(code)) return endCall(null);
    const last = CALL.hist[CALL.hist.length - 1]; if (last && last.r === 'u') { CALL.hist.pop(); CALL.n--; }
    return setPhase('listening');
  }
  if (!CALL) return;
  const say = String(j && j.say || '').trim() || '¿Perdona?';
  CALL.hist.push({ r: 'c', es: say, fr: String(j.fr || '') });
  $('#csay').textContent = say; $('#cfr').textContent = String(j.fr || ''); $('#cfr').classList.add('hide');
  const co = j.correction;
  if (co && co.correct) {
    CALL.corr.push({ dit: String(co.dit || ''), correct: String(co.correct), pourquoi: String(co.pourquoi || '') });
    $('#ccorr').innerHTML = `<span class="ccx">${esc(co.dit || '')}</span> → <b>${esc(co.correct)}</b>${co.pourquoi ? `<small>${esc(co.pourquoi)}</small>` : ''}`;
  }
  const vb = j.verbe;
  if (vb && C.info(String(vb.infinitif || '')) && C.TN[vb.temps] && vb.personne >= 0 && vb.personne <= 5) {
    vsUpdate(String(vb.infinitif), vb.temps, +vb.personne, !!vb.juste); CALL.verbs++;
    if (vb.juste) { S.stats.verbs++; }
  }
  setPhase('speaking');
  await speakP(say);
  if (!CALL) return;
  if (final) return endCall(j.bilan || null);
  setPhase('listening');
  if (CALL.ending) aiTurn(true);
}
function hangUp() {
  if (!CALL) return;
  if (CALL.n === 0) return closeCall();
  stopVoice(); if (CALL.rec) { CALL.rec = false; try { DICT.stop(); } catch (e) { } }
  endCall(null, true);
}
function endCall(bilan, early) {
  if (!CALL) return;
  clearInterval(CALL.timer); stopVoice(); setPhase('ended');
  const secs = Math.round((Math.min(Date.now(), CALL.end) - CALL.t0) / 1000);
  S.calls = (S.calls || []).concat([{ t: Date.now(), m: CALL.plan.mode, s: secs, n: CALL.n, c: CALL.corr.length }]).slice(-30);
  S.mins[today()] = (S.mins[today()] || 0) + secs / 60;
  if (CALL.n > 0) S.lastDay = today();
  save(); flush();
  const b = bilan || {};
  const list = (a, cls) => Array.isArray(a) && a.length ? `<ul class="${cls}">${a.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : '';
  const o = $('#call'); if (!o) return;
  o.innerHTML = `<div class="cend"><div style="display:grid;place-items:center">${mascot('cheer', 130)}</div>
  <h1>${early ? 'Appel terminé' : '¡Hasta pronto!'}</h1>
  <p class="cmeta">${Math.floor(secs / 60)} min ${String(secs % 60).padStart(2, '0')} s · ${CALL.n} réplique${CALL.n > 1 ? 's' : ''}${(() => { const t = (() => { const G = window.CHISPA_TTS; if (!G || !G.usage || !G.on()) return null; const u = G.usage(); return u.hd + u.std; })(); return t != null && CALL.u0 != null ? ` · voix Google : ${(t - CALL.u0).toLocaleString('fr-FR')} caractères` : ''; })()} · ${CALL.plan.mode === 'verbs' ? 'temps de verbes' : CALL.plan.mode === 'vocab' ? 'vocabulaire' : 'discussion libre'}</p>
  ${b.bravo ? `<div class="cbox"><h3>Points forts</h3>${list(b.bravo, '')}</div>` : ''}
  ${b.a_revoir ? `<div class="cbox"><h3>À retravailler</h3>${list(b.a_revoir, '')}</div>` : ''}
  <div class="cbox"><h3>Corrections${CALL.corr.length ? ` (${CALL.corr.length})` : ''}</h3>${CALL.corr.length ? CALL.corr.map(c => `<p><span class="ccx">${esc(c.dit)}</span> → <b>${esc(c.correct)}</b>${c.pourquoi ? `<br><small>${esc(c.pourquoi)}</small>` : ''}</p>`).join('') : '<p>Aucune faute relevée. ¡Muy bien!</p>'}</div>
  <details class="cbox"><summary><b>Transcription</b></summary>${CALL.hist.map(h => `<p><b>${h.r === 'c' ? 'Chispa' : 'Toi'} :</b> ${esc(h.es)}${h.fr ? `<br><small>${esc(h.fr)}</small>` : ''}</p>`).join('')}</details>
  <button class="btn wide" id="cdone">Terminer</button></div>`;
  $('#cdone').onclick = closeCall;
}
function closeCall() {
  if (!CALL) return;
  clearInterval(CALL.timer); stopVoice(); cancelAnimationFrame(AV.raf);
  if (CALL.rec && DICT) { try { DICT.stop(); } catch (e) { } }
  CALL = null; const o = $('#call'); if (o) o.remove(); document.body.style.overflow = ''; render();
}

/* ——— styles de l’appel ——— */
document.head.insertAdjacentHTML('beforeend', `<style>
#call{position:fixed;inset:0;z-index:90;display:flex;flex-direction:column;color:#fff;background:radial-gradient(120% 80% at 50% 30%,#24515c 0%,#14262c 55%,#0b1417 100%);padding:max(12px,env(safe-area-inset-top,0px)) 16px max(14px,env(safe-area-inset-bottom,0px));overflow:auto}
#call .cbar{display:flex;align-items:center;gap:12px;max-width:640px;width:100%;margin:0 auto}
#call .cbar>div:first-child{flex:1;display:flex;flex-direction:column}#call .cbar b{font:800 24px/1.1 'Baloo 2',sans-serif}
#cstatus{font-size:14px;opacity:.8;font-weight:700}
.ctime{font:800 22px/1 Nunito,sans-serif;background:rgba(255,255,255,.12);padding:8px 12px;border-radius:12px;font-variant-numeric:tabular-nums}.ctime.low{background:#e5383b}
.cself{width:64px;height:84px;border-radius:14px;background:linear-gradient(160deg,#3a4a55,#1d272d);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;border:2px solid rgba(255,255,255,.15)}
.cself span{width:36px;height:36px;border-radius:50%;background:#ff5a36;display:grid;place-items:center;font-weight:900}.cself small{font-size:12px;opacity:.8}
.cstage{position:relative;flex:1;min-height:220px;display:grid;place-items:center;margin:4px 0}
.cav{width:min(62vw,300px);max-height:42vh;position:relative;z-index:1}
.cring{position:absolute;width:min(70vw,330px);aspect-ratio:1;border-radius:50%;background:radial-gradient(circle,rgba(255,176,32,.28),rgba(255,176,32,0) 65%);transition:transform .3s,opacity .3s;opacity:.4}
#call[data-phase=speaking] .cring{opacity:1;animation:cpulse 1.1s ease-in-out infinite}
#call[data-phase=listening] .cring{opacity:.9;background:radial-gradient(circle,rgba(30,155,240,.3),rgba(30,155,240,0) 65%)}
@keyframes cpulse{50%{transform:scale(1.07)}}
.cdots{position:absolute;top:8%;right:calc(50% - min(36vw,170px));display:none;gap:5px;background:#fff;border-radius:16px;padding:9px 12px;z-index:2}
.cdots i{width:8px;height:8px;border-radius:50%;background:#14262c;animation:cdot 1s infinite}.cdots i:nth-child(2){animation-delay:.15s}.cdots i:nth-child(3){animation-delay:.3s}
#call[data-phase=thinking] .cdots{display:flex}
@keyframes cdot{50%{opacity:.25;transform:translateY(-3px)}}
.ccap{max-width:640px;width:100%;margin:0 auto;text-align:center;display:flex;flex-direction:column;gap:6px;min-height:96px}
#csay{font:700 clamp(20px,4.6vw,26px)/1.3 Nunito,sans-serif}
#cfr{color:#ffd36b;font-size:16px}
#cme{color:#9fd8ff;font-size:16px;min-height:22px}
#ccorr{font-size:15px;background:rgba(255,255,255,.1);border-radius:12px;padding:0 10px}#ccorr:not(:empty){padding:8px 10px}
#ccorr small{display:block;opacity:.85}.ccx{text-decoration:line-through;opacity:.75}
.cquick{display:flex;gap:8px;overflow-x:auto;max-width:640px;width:100%;margin:8px auto 0;padding-bottom:2px}
.cq{flex:none;border:2px solid rgba(255,255,255,.25);color:#fff;border-radius:99px;padding:6px 12px;min-height:40px;font-weight:800;font-size:14px}
.cq:disabled{opacity:.4}
.cctl{display:flex;justify-content:center;align-items:center;gap:18px;margin:14px 0 10px}
.cbtn{width:58px;height:58px;border-radius:50%;background:rgba(255,255,255,.16);color:#fff;display:grid;place-items:center;flex:none}
.cbtn svg{width:26px;height:26px}.cbtn b{font-size:16px}
.cbtn.big{width:78px;height:78px;background:#1e9bf0}.cbtn.big svg{width:34px;height:34px}
.cbtn.big.on{background:#e5383b;animation:cpulse 1s infinite}
.cbtn.red{background:#e5383b}.cbtn:disabled{opacity:.4}
.cbtn.sm{width:50px;height:50px;background:#1e9bf0}
.cinrow{display:flex;gap:8px;max-width:640px;width:100%;margin:0 auto}
#cinput{flex:1;border:0;border-radius:99px;padding:13px 18px;background:rgba(255,255,255,.14);color:#fff;font-size:16px;font-weight:700}
#cinput::placeholder{color:rgba(255,255,255,.6)}#cinput:disabled{opacity:.5}
.cend{max-width:560px;width:100%;margin:auto;display:flex;flex-direction:column;gap:14px;padding:10px 0}
.cend h1{text-align:center;font-size:40px;color:#ffd36b}.cmeta{text-align:center;opacity:.85;margin:0}
.cbox{background:rgba(255,255,255,.08);border-radius:16px;padding:14px 16px}.cbox h3{font-size:20px;margin-bottom:6px}.cbox p{margin:6px 0}.cbox ul{margin:0;padding-left:20px}.cbox small{opacity:.8}
.cbox summary{cursor:pointer;min-height:32px}
@media(prefers-reduced-motion:reduce){#call .cring,.cdots i,.cbtn.big.on{animation:none!important}}
</style>`);

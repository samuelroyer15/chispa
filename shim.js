/* Chispa — version hébergée (hors claude.ai) : IA avec ta clé, micro de Safari */
'use strict';
(function () {
  const KEY = 'chispa.apikey';
  const getKey = () => { try { return localStorage.getItem(KEY) || ''; } catch (e) { return ''; } };
  const err = (code, msg) => Object.assign(new Error(msg || code), { code });

  const sample = {
    async json(prompt, opts) {
      const key = getKey(); if (!key) throw err('not_granted', 'Aucune clé');
      const quick = opts && opts.modelTier === 'quick';
      const models = quick ? ['claude-haiku-5-5', 'claude-sonnet-5-5'] : ['claude-sonnet-5-5', 'claude-opus-5-5'];
      let r;
      for (const model of models) {
        try {
          r = await fetch('https://api.anthropic.com/v1/messages', {
            method: 'POST',
            headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' },
            body: JSON.stringify({
              model, max_tokens: quick ? 700 : 3000,
              system: 'Réponds uniquement avec un objet JSON valide, sans aucun texte avant ou après, sans bloc de code.',
              messages: [{ role: 'user', content: prompt }],
            }),
          });
        } catch (e) { throw err('network', 'Pas de connexion à l’IA'); }
        if (r.status !== 404) break; // modèle introuvable : on essaie le suivant
      }
      if (r.status === 401 || r.status === 403) throw err('bad_key', 'Clé refusée');
      if (r.status === 429) throw err('rate_limited', 'Trop de demandes');
      if (r.status === 400) { const t = await r.text(); if (/credit|billing/i.test(t)) throw err('no_credit', 'Crédit épuisé'); throw err('bad_request', t.slice(0, 200)); }
      if (r.status === 529 || r.status === 503) throw err('server', 'L’IA est surchargée, réessaie');
      if (!r.ok) throw err('server', 'Erreur ' + r.status + ' : ' + (await r.text()).slice(0, 120));
      const j = await r.json();
      const txt = (j.content || []).filter(b => b.type === 'text').map(b => b.text).join('');
      const a = txt.indexOf('{'), b = txt.lastIndexOf('}');
      if (a < 0 || b < a) throw err('bad_json', 'Réponse illisible');
      return JSON.parse(txt.slice(a, b + 1));
    },
  };

  const setSession = t => { try { if (navigator.audioSession && navigator.audioSession.type !== t) navigator.audioSession.type = t; } catch (e) { } };
  window.CHISPA_AUDIO = setSession;
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  function makeDictation() {
    if (!SR) return null;
    const cb = { p: [], f: [], s: [] }; const emit = (k, v) => cb[k].forEach(f => { try { f(v); } catch (e) { } });
    let rec = null, stopRes = null, finish = null;
    return {
      start() {
        return new Promise((res, rej) => {
          try { if (rec) rec.abort(); } catch (e) { }
          const r = rec = new SR(); r.lang = 'es-ES'; r.interimResults = true; r.continuous = true; r.maxAlternatives = 1;
          let started = false, done = false, full = '', silence = 0;
          const maxT = setTimeout(() => softStop(), 25000);
          // fin unique : envoie la phrase entendue (Safari ne la marque pas toujours « finale »)
          finish = () => {
            if (done) return; done = true; try { r.abort(); } catch (e) { } setSession('playback'); clearTimeout(silence); clearTimeout(maxT);
            if (rec === r) rec = null;
            if (full.trim()) emit('f', { text: full.trim() });
            emit('s', { state: 'idle' });
            if (stopRes) { const x = stopRes; stopRes = null; x(); }
          };
          const softStop = () => { try { r.stop(); } catch (e) { } setTimeout(() => { try { r.abort(); } catch (e) { } finish && finish(); }, 1200); };
          r.onstart = () => { started = true; emit('s', { state: 'listening' }); res(); };
          r.onresult = e => {
            let t = ''; for (let i = 0; i < e.results.length; i++) t += e.results[i][0].transcript + ' ';
            full = t.replace(/\s+/g, ' ').trim();
            if (full) emit('p', { text: full });
            clearTimeout(silence); silence = setTimeout(softStop, 500); // 0,5 s de silence : on envoie
          };
          r.onerror = e => {
            const denied = e.error === 'not-allowed' || e.error === 'service-not-allowed';
            if (!started) { done = true; clearTimeout(maxT); if (rec === r) rec = null; rej(err(denied ? 'not_granted' : e.error)); emit('s', { state: 'idle', reason: e.error }); return; }
            if (e.error !== 'no-speech' && e.error !== 'aborted') emit('s', { state: 'listening', reason: e.error });
          };
          r.onend = () => { if (started) finish(); };
          setSession('play-and-record');
          r.start();
        });
      },
      stop() {
        if (!rec) return Promise.resolve();
        return new Promise(x => { stopRes = x; const r = rec; try { r.stop(); } catch (e) { } setTimeout(() => { try { r.abort(); } catch (e) { } finish && finish(); }, 1200); });
      },
      onPartial(f) { cb.p.push(f); }, onFinal(f) { cb.f.push(f); }, onState(f) { cb.s.push(f); },
    };
  }
  const dictation = makeDictation();

  /* ——— voix naturelles de Google (Cloud Text-to-Speech, avec ta clé) ——— */
  const GK = 'chispa.gkey', GV = 'chispa.gvoice';
  const ls = (k, v) => { try { if (v === undefined) return localStorage.getItem(k) || ''; if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch (e) { return ''; } };
  const player = new Audio(); player.preload = 'auto';
  // iOS : le lecteur doit être « débloqué » par un premier toucher
  let unlocked = false;
  const silent = (() => { const n = 800, b = new ArrayBuffer(44 + n * 2), d = new DataView(b); const w = (o, s) => [...s].forEach((c, i) => d.setUint8(o + i, c.charCodeAt(0)));
    w(0, 'RIFF'); d.setUint32(4, 36 + n * 2, true); w(8, 'WAVEfmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true); d.setUint32(24, 8000, true); d.setUint32(28, 16000, true); d.setUint16(32, 2, true); d.setUint16(34, 16, true); w(36, 'data'); d.setUint32(40, n * 2, true);
    return URL.createObjectURL(new Blob([b], { type: 'audio/wav' })); })();
  const unlock = () => { if (unlocked) return; unlocked = true; try { player.src = silent; const pr = player.play(); if (pr) pr.catch(() => { unlocked = false; }); } catch (e) { unlocked = false; } };
  ['touchend', 'click', 'keydown'].forEach(ev => addEventListener(ev, unlock, { capture: true, passive: true }));
  const cache = new Map();
  // compteur de caractères envoyés à Google, par mois (ce que Google facture)
  const UK = 'chispa.gusage';
  const month = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); };
  function usage() { let u; try { u = JSON.parse(localStorage.getItem(UK) || 'null'); } catch (e) { } if (!u || u.m !== month()) u = { m: month(), hd: 0, std: 0 }; return u; }
  function count(text, voice) { const u = usage(); u[/Chirp|Studio/i.test(voice) ? 'hd' : 'std'] += text.length; try { localStorage.setItem(UK, JSON.stringify(u)); } catch (e) { } }
  let current = null;
  async function synth(text, rate, voice) {
    const key = ls(GK); if (!key) throw err('no_key');
    voice = voice || ls(GV) || 'es-ES-Neural2-A';
    const ck = voice + '|' + rate + '|' + text; if (cache.has(ck)) return cache.get(ck);
    const r = await fetch('https://texttospeech.googleapis.com/v1/text:synthesize?key=' + encodeURIComponent(key), {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ input: { text }, voice: { languageCode: voice.slice(0, 5), name: voice }, audioConfig: { audioEncoding: 'MP3', speakingRate: rate } }),
    });
    if (!r.ok) { const t = await r.text(); throw err(r.status === 400 && /API key/i.test(t) ? 'bad_key' : r.status === 403 ? 'forbidden' : 'tts_' + r.status, t.slice(0, 160)); }
    const j = await r.json();
    count(text, voice);
    const bin = atob(j.audioContent), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    const url = URL.createObjectURL(new Blob([u8], { type: 'audio/mpeg' }));
    if (cache.size > 120) { const [k0, u0] = cache.entries().next().value; URL.revokeObjectURL(u0); cache.delete(k0); }
    cache.set(ck, url); return url;
  }
  const gtts = {
    on: () => !!ls(GK) && ls('chispa.gtts') !== 'off',
    getKey: () => ls(GK), setKey: k => ls(GK, (k || '').trim()),
    getVoice: () => ls(GV) || 'es-ES-Neural2-A', setVoice: v => ls(GV, v),
    setOn: b => ls('chispa.gtts', b ? '' : 'off'),
    async voices() {
      const r = await fetch('https://texttospeech.googleapis.com/v1/voices?languageCode=es-ES&key=' + encodeURIComponent(ls(GK)));
      if (!r.ok) { const t = await r.text(); throw err(r.status === 400 ? 'bad_key' : r.status === 403 ? 'forbidden' : 'tts_' + r.status, t.slice(0, 200)); }
      const j = await r.json();
      return (j.voices || []).filter(v => /Neural2|Wavenet|Chirp/i.test(v.name) && v.languageCodes.includes('es-ES')).map(v => ({ name: v.name, g: v.ssmlGender }));
    },
    // joue la phrase ; la promesse se termine quand la voix a fini
    async speak(text, rate, voice) {
      const url = await synth(String(text), Math.max(.5, Math.min(1.6, rate || 1)), voice);
      gtts.stop(); setSession('playback');
      const once = () => new Promise((res, rej) => {
        const done = () => { player.onended = player.onerror = null; if (current === done) current = null; res(); };
        current = done;
        player.onended = done; player.onerror = () => { player.onended = player.onerror = null; current = null; rej(err('play')); };
        player.volume = 1; player.muted = false;
        player.src = url; const pr = player.play(); if (pr) pr.catch(e => { player.onended = player.onerror = null; current = null; rej(err('play', e && e.message)); });
      });
      try { await once(); }
      catch (e) { await new Promise(r => setTimeout(r, 350)); setSession('playback'); await once(); } // iOS : 2e essai après le micro
    },
    usage,
    stop() { try { player.pause(); } catch (e) { } if (current) { const c = current; current = null; c(); } },
  };
  window.CHISPA_TTS = gtts;

  window.CHISPA_SELF = { getKey, setKey(k) { try { if (k) localStorage.setItem(KEY, k.trim()); else localStorage.removeItem(KEY); } catch (e) { } }, mic: !!SR };
  window.claude = { use: async cap => cap === 'sample' ? (getKey() ? sample : null) : cap === 'dictation' ? dictation : null };

  if ('serviceWorker' in navigator && location.protocol === 'https:') addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => { }));
})();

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
            if (done) return; done = true; clearTimeout(silence); clearTimeout(maxT);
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
            clearTimeout(silence); silence = setTimeout(softStop, 1500); // 1,5 s de silence : on envoie
          };
          r.onerror = e => {
            const denied = e.error === 'not-allowed' || e.error === 'service-not-allowed';
            if (!started) { done = true; clearTimeout(maxT); if (rec === r) rec = null; rej(err(denied ? 'not_granted' : e.error)); emit('s', { state: 'idle', reason: e.error }); return; }
            if (e.error !== 'no-speech' && e.error !== 'aborted') emit('s', { state: 'listening', reason: e.error });
          };
          r.onend = () => { if (started) finish(); };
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

  window.CHISPA_SELF = { getKey, setKey(k) { try { if (k) localStorage.setItem(KEY, k.trim()); else localStorage.removeItem(KEY); } catch (e) { } }, mic: !!SR };
  window.claude = { use: async cap => cap === 'sample' ? (getKey() ? sample : null) : cap === 'dictation' ? dictation : null };

  if ('serviceWorker' in navigator && location.protocol === 'https:') addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => { }));
})();

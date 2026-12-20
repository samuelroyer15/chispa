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
      let r;
      try {
        r = await fetch('https://api.anthropic.com/v1/messages', {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' },
          body: JSON.stringify({
            model: quick ? 'claude-haiku-5-5' : 'claude-sonnet-5-5', max_tokens: quick ? 700 : 3000,
            system: 'Réponds uniquement avec un objet JSON valide, sans aucun texte avant ou après, sans bloc de code.',
            messages: [{ role: 'user', content: prompt }],
          }),
        });
      } catch (e) { throw err('network', 'Pas de connexion'); }
      if (r.status === 401 || r.status === 403) throw err('bad_key', 'Clé refusée');
      if (r.status === 429) throw err('rate_limited', 'Trop de demandes');
      if (r.status === 400) { const t = await r.text(); if (/credit|billing/i.test(t)) throw err('no_credit', 'Crédit épuisé'); throw err('bad_request', t.slice(0, 200)); }
      if (!r.ok) throw err('server', 'Erreur ' + r.status);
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
    let rec = null, stopRes = null;
    return {
      start() {
        return new Promise((res, rej) => {
          try { if (rec) rec.abort(); } catch (e) { }
          rec = new SR(); rec.lang = 'es-ES'; rec.interimResults = true; rec.continuous = false; rec.maxAlternatives = 1;
          let started = false;
          rec.onstart = () => { started = true; emit('s', { state: 'listening' }); res(); };
          rec.onresult = e => {
            let fin = '', tmp = '';
            for (let i = e.resultIndex; i < e.results.length; i++) { const t = e.results[i][0].transcript; if (e.results[i].isFinal) fin += t; else tmp += t; }
            if (tmp) emit('p', { text: tmp.trim() });
            if (fin) emit('f', { text: fin.trim() });
          };
          rec.onerror = e => {
            const denied = e.error === 'not-allowed' || e.error === 'service-not-allowed';
            if (!started) rej(err(denied ? 'not_granted' : e.error));
            emit('s', { state: 'idle', reason: e.error });
          };
          rec.onend = () => { rec = null; emit('s', { state: 'idle' }); if (stopRes) { const r = stopRes; stopRes = null; r(); } };
          rec.start();
        });
      },
      stop() { if (!rec) return Promise.resolve(); return new Promise(r => { stopRes = r; try { rec.stop(); } catch (e) { r(); } setTimeout(() => { if (stopRes === r) { stopRes = null; r(); } }, 1500); }); },
      onPartial(f) { cb.p.push(f); }, onFinal(f) { cb.f.push(f); }, onState(f) { cb.s.push(f); },
    };
  }
  const dictation = makeDictation();

  window.CHISPA_SELF = { getKey, setKey(k) { try { if (k) localStorage.setItem(KEY, k.trim()); else localStorage.removeItem(KEY); } catch (e) { } }, mic: !!SR };
  window.claude = { use: async cap => cap === 'sample' ? (getKey() ? sample : null) : cap === 'dictation' ? dictation : null };

  if ('serviceWorker' in navigator && location.protocol === 'https:') addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => { }));
})();

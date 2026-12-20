/* Chispa — moteur de conjugaison espagnole */
(function (G) {
  const PRON = ['yo', 'tú', 'él/ella/usted', 'nosotros', 'vosotros', 'ellos/ellas/ustedes'];
  const PRON_S = ['yo', 'tú', 'él', 'nosotros', 'vosotros', 'ellos'];
  const PRON_VAR = [['yo'], ['tú'], ['él', 'ella', 'usted'], ['nosotros', 'nosotras'], ['vosotros', 'vosotras'], ['ellos', 'ellas', 'ustedes']];

  const TENSES = [
    { id: 'pres', es: 'Presente', fr: 'Présent', g: 'Indicatif' },
    { id: 'prog', es: 'Presente progresivo', fr: 'Présent progressif', g: 'Indicatif' },
    { id: 'perf', es: 'Pretérito perfecto', fr: 'Passé composé', g: 'Indicatif' },
    { id: 'indef', es: 'Pretérito indefinido', fr: 'Passé simple', g: 'Indicatif' },
    { id: 'imperf', es: 'Pretérito imperfecto', fr: 'Imparfait', g: 'Indicatif' },
    { id: 'fut', es: 'Futuro simple', fr: 'Futur', g: 'Indicatif' },
    { id: 'cond', es: 'Condicional', fr: 'Conditionnel', g: 'Indicatif' },
    { id: 'plus', es: 'Pluscuamperfecto', fr: 'Plus-que-parfait', g: 'Indicatif' },
    { id: 'futp', es: 'Futuro perfecto', fr: 'Futur antérieur', g: 'Indicatif' },
    { id: 'condp', es: 'Condicional perfecto', fr: 'Conditionnel passé', g: 'Indicatif' },
    { id: 'subj', es: 'Subjuntivo presente', fr: 'Subjonctif présent', g: 'Subjonctif' },
    { id: 'subjp', es: 'Subjuntivo perfecto', fr: 'Subjonctif passé', g: 'Subjonctif' },
    { id: 'subji', es: 'Subjuntivo imperfecto', fr: 'Subjonctif imparfait', g: 'Subjonctif' },
    { id: 'imp', es: 'Imperativo', fr: 'Impératif', g: 'Impératif' },
    { id: 'impn', es: 'Imperativo negativo', fr: 'Impératif négatif', g: 'Impératif' },
  ];
  const TN = Object.fromEntries(TENSES.map(t => [t.id, t]));

  const FUI = ['fui', 'fuiste', 'fue', 'fuimos', 'fuisteis', 'fueron'];
  // fr: sens · l: niveau (1 très fréquent, 2 courant, 3 avancé)
  const VERBS = {
    ser: { fr: 'être', l: 1, over: { pres: ['soy', 'eres', 'es', 'somos', 'sois', 'son'], indef: FUI, imperf: ['era', 'eras', 'era', 'éramos', 'erais', 'eran'], subj: ['sea', 'seas', 'sea', 'seamos', 'seáis', 'sean'] }, impt: 'sé' },
    estar: { fr: 'être (état, lieu)', l: 1, over: { pres: ['estoy', 'estás', 'está', 'estamos', 'estáis', 'están'], subj: ['esté', 'estés', 'esté', 'estemos', 'estéis', 'estén'] }, pret: 'estuv' },
    ir: { fr: 'aller', l: 1, over: { pres: ['voy', 'vas', 'va', 'vamos', 'vais', 'van'], indef: FUI, imperf: ['iba', 'ibas', 'iba', 'íbamos', 'ibais', 'iban'], subj: ['vaya', 'vayas', 'vaya', 'vayamos', 'vayáis', 'vayan'] }, impt: 've', ger: 'yendo', impNos: 'vamos' },
    tener: { fr: 'avoir (posséder)', l: 1, st: 'ie', yo: 'tengo', pret: 'tuv', fut: 'tendr', impt: 'ten' },
    hacer: { fr: 'faire', l: 1, yo: 'hago', pret: 'hic', fut: 'har', pp: 'hecho', impt: 'haz' },
    poder: { fr: 'pouvoir', l: 1, st: 'ue', pret: 'pud', fut: 'podr', ger: 'pudiendo' },
    decir: { fr: 'dire', l: 1, st: 'i', yo: 'digo', pret: 'dij', fut: 'dir', pp: 'dicho', impt: 'di', ger: 'diciendo' },
    querer: { fr: 'vouloir, aimer', l: 1, st: 'ie', pret: 'quis', fut: 'querr' },
    saber: { fr: 'savoir', l: 1, yo: 'sé', subjStem: 'sep', pret: 'sup', fut: 'sabr' },
    ver: { fr: 'voir', l: 1, over: { pres: ['veo', 'ves', 've', 'vemos', 'veis', 'ven'], indef: ['vi', 'viste', 'vio', 'vimos', 'visteis', 'vieron'], imperf: ['veía', 'veías', 'veía', 'veíamos', 'veíais', 'veían'] }, pp: 'visto' },
    dar: { fr: 'donner', l: 1, over: { pres: ['doy', 'das', 'da', 'damos', 'dais', 'dan'], indef: ['di', 'diste', 'dio', 'dimos', 'disteis', 'dieron'], subj: ['dé', 'des', 'dé', 'demos', 'deis', 'den'] } },
    venir: { fr: 'venir', l: 1, st: 'ie', yo: 'vengo', pret: 'vin', fut: 'vendr', impt: 'ven', ger: 'viniendo' },
    poner: { fr: 'mettre', l: 1, yo: 'pongo', pret: 'pus', fut: 'pondr', pp: 'puesto', impt: 'pon' },
    salir: { fr: 'sortir, partir', l: 1, yo: 'salgo', fut: 'saldr', impt: 'sal' },
    hablar: { fr: 'parler', l: 1 },
    comer: { fr: 'manger', l: 1 },
    vivir: { fr: 'vivre, habiter', l: 1 },
    trabajar: { fr: 'travailler', l: 1 },
    llegar: { fr: 'arriver', l: 1 },
    pasar: { fr: 'passer', l: 1 },
    deber: { fr: 'devoir', l: 1 },
    llevar: { fr: 'porter, emmener', l: 1 },
    dejar: { fr: 'laisser', l: 1 },
    llamar: { fr: 'appeler', l: 1 },
    tomar: { fr: 'prendre', l: 1 },
    pensar: { fr: 'penser', l: 1, st: 'ie' },
    volver: { fr: 'revenir, rentrer', l: 1, st: 'ue', pp: 'vuelto' },
    conocer: { fr: 'connaître', l: 1 },
    creer: { fr: 'croire', l: 1 },
    encontrar: { fr: 'trouver', l: 1, st: 'ue' },
    seguir: { fr: 'suivre, continuer', l: 1, st: 'i' },
    sentir: { fr: 'ressentir', l: 1, st: 'ie' },
    escribir: { fr: 'écrire', l: 1, pp: 'escrito' },
    leer: { fr: 'lire', l: 1 },
    beber: { fr: 'boire', l: 1 },
    estudiar: { fr: 'étudier', l: 1 },
    necesitar: { fr: 'avoir besoin de', l: 1 },
    comprar: { fr: 'acheter', l: 1 },
    esperar: { fr: 'attendre, espérer', l: 1 },
    buscar: { fr: 'chercher', l: 1 },
    entender: { fr: 'comprendre', l: 1, st: 'ie' },
    empezar: { fr: 'commencer', l: 1, st: 'ie' },
    jugar: { fr: 'jouer', l: 1, st: 'uue' },
    dormir: { fr: 'dormir', l: 1, st: 'ue' },
    pedir: { fr: 'demander, commander', l: 1, st: 'i' },
    abrir: { fr: 'ouvrir', l: 1, pp: 'abierto' },
    aprender: { fr: 'apprendre', l: 1 },
    mirar: { fr: 'regarder', l: 1 },
    escuchar: { fr: 'écouter', l: 1 },
    terminar: { fr: 'finir, terminer', l: 1 },
    ayudar: { fr: 'aider', l: 2 },
    viajar: { fr: 'voyager', l: 2 },
    cocinar: { fr: 'cuisiner', l: 2 },
    bailar: { fr: 'danser', l: 2 },
    cantar: { fr: 'chanter', l: 2 },
    correr: { fr: 'courir', l: 2 },
    vender: { fr: 'vendre', l: 2 },
    cambiar: { fr: 'changer', l: 2 },
    ganar: { fr: 'gagner', l: 2 },
    olvidar: { fr: 'oublier', l: 2 },
    preguntar: { fr: 'demander (question)', l: 2 },
    responder: { fr: 'répondre', l: 2 },
    decidir: { fr: 'décider', l: 2 },
    recibir: { fr: 'recevoir', l: 2 },
    subir: { fr: 'monter', l: 2 },
    pagar: { fr: 'payer', l: 2 },
    cerrar: { fr: 'fermer', l: 2, st: 'ie' },
    perder: { fr: 'perdre', l: 2, st: 'ie' },
    preferir: { fr: 'préférer', l: 2, st: 'ie' },
    recordar: { fr: 'se rappeler', l: 2, st: 'ue' },
    costar: { fr: 'coûter', l: 2, st: 'ue' },
    contar: { fr: 'compter, raconter', l: 2, st: 'ue' },
    mostrar: { fr: 'montrer', l: 2, st: 'ue' },
    almorzar: { fr: 'déjeuner', l: 2, st: 'ue' },
    mover: { fr: 'bouger', l: 2, st: 'ue' },
    servir: { fr: 'servir', l: 2, st: 'i' },
    repetir: { fr: 'répéter', l: 2, st: 'i' },
    elegir: { fr: 'choisir', l: 2, st: 'i' },
    oír: { fr: 'entendre', l: 2, over: { pres: ['oigo', 'oyes', 'oye', 'oímos', 'oís', 'oyen'] } },
    traer: { fr: 'apporter', l: 2, yo: 'traigo', pret: 'traj' },
    caer: { fr: 'tomber', l: 2, yo: 'caigo' },
    conducir: { fr: 'conduire', l: 2, pret: 'conduj' },
    traducir: { fr: 'traduire', l: 2, pret: 'traduj' },
    producir: { fr: 'produire', l: 3, pret: 'produj' },
    parecer: { fr: 'sembler', l: 2 },
    ofrecer: { fr: 'offrir', l: 2 },
    nacer: { fr: 'naître', l: 2 },
    crecer: { fr: 'grandir', l: 3 },
    coger: { fr: 'prendre, attraper', l: 2 },
    escoger: { fr: 'choisir', l: 3 },
    construir: { fr: 'construire', l: 2 },
    incluir: { fr: 'inclure', l: 3 },
    destruir: { fr: 'détruire', l: 3 },
    morir: { fr: 'mourir', l: 2, st: 'ue', pp: 'muerto' },
    romper: { fr: 'casser', l: 2, pp: 'roto' },
    cubrir: { fr: 'couvrir', l: 3, pp: 'cubierto' },
    descubrir: { fr: 'découvrir', l: 2, pp: 'descubierto' },
    resolver: { fr: 'résoudre', l: 3, st: 'ue', pp: 'resuelto' },
    devolver: { fr: 'rendre (objet)', l: 2, st: 'ue', pp: 'devuelto' },
    andar: { fr: 'marcher', l: 2, pret: 'anduv' },
    mantener: { fr: 'maintenir', l: 3, base: 'tener', pre: 'man' },
    obtener: { fr: 'obtenir', l: 3, base: 'tener', pre: 'ob' },
    suponer: { fr: 'supposer', l: 3, base: 'poner', pre: 'su' },
    proponer: { fr: 'proposer', l: 3, base: 'poner', pre: 'pro' },
    llamarse: { fr: "s'appeler", l: 1 },
    levantarse: { fr: 'se lever', l: 1 },
    ducharse: { fr: 'se doucher', l: 2 },
    acostarse: { fr: 'se coucher', l: 2, st: 'ue' },
    despertarse: { fr: 'se réveiller', l: 2, st: 'ie' },
    vestirse: { fr: "s'habiller", l: 2, st: 'i' },
    sentirse: { fr: 'se sentir', l: 2 },
    irse: { fr: "s'en aller", l: 2 },
    divertirse: { fr: "s'amuser", l: 2, st: 'ie' },
    quedarse: { fr: 'rester', l: 2 },
  };

  const END = {
    pres: { ar: ['o', 'as', 'a', 'amos', 'áis', 'an'], er: ['o', 'es', 'e', 'emos', 'éis', 'en'], ir: ['o', 'es', 'e', 'imos', 'ís', 'en'] },
    indef: { ar: ['é', 'aste', 'ó', 'amos', 'asteis', 'aron'], er: ['í', 'iste', 'ió', 'imos', 'isteis', 'ieron'], ir: ['í', 'iste', 'ió', 'imos', 'isteis', 'ieron'] },
    imperf: { ar: ['aba', 'abas', 'aba', 'ábamos', 'abais', 'aban'], er: ['ía', 'ías', 'ía', 'íamos', 'íais', 'ían'], ir: ['ía', 'ías', 'ía', 'íamos', 'íais', 'ían'] },
    fut: ['é', 'ás', 'á', 'emos', 'éis', 'án'],
    cond: ['ía', 'ías', 'ía', 'íamos', 'íais', 'ían'],
    subj: { ar: ['e', 'es', 'e', 'emos', 'éis', 'en'], er: ['a', 'as', 'a', 'amos', 'áis', 'an'], ir: ['a', 'as', 'a', 'amos', 'áis', 'an'] },
    subji: ['ra', 'ras', 'ra', 'ramos', 'rais', 'ran'],
  };
  const AUX = {
    perf: ['he', 'has', 'ha', 'hemos', 'habéis', 'han'],
    plus: ['había', 'habías', 'había', 'habíamos', 'habíais', 'habían'],
    futp: ['habré', 'habrás', 'habrá', 'habremos', 'habréis', 'habrán'],
    condp: ['habría', 'habrías', 'habría', 'habríamos', 'habríais', 'habrían'],
    subjp: ['haya', 'hayas', 'haya', 'hayamos', 'hayáis', 'hayan'],
    prog: ['estoy', 'estás', 'está', 'estamos', 'estáis', 'están'],
  };
  const REFL = ['me', 'te', 'se', 'nos', 'os', 'se'];
  const STEM_P = [0, 1, 2, 5];

  let CUSTOM = {};
  function info(inf) { return VERBS[inf] || CUSTOM[inf] || VERBS[inf + 'se'] || CUSTOM[inf + 'se'] || null; }
  function isRefl(inf) { return /se$/.test(inf) && inf.length >= 4 && (info(inf.slice(0, -2)) || /[aeií]r$/.test(inf.slice(0, -2))); }
  function vtype(inf) { const e = inf.slice(-2); return e === 'ír' ? 'ir' : e; }
  function stemOf(inf) { return inf.slice(0, -2); }

  function lastIdx(s, ch) { return s.lastIndexOf(ch); }
  function change(stem, st) {
    if (st === 'uue') { const i = lastIdx(stem, 'u'); return stem.slice(0, i) + 'ue' + stem.slice(i + 1); }
    const from = st === 'ue' ? 'o' : 'e';
    const i = lastIdx(stem, from); if (i < 0) return stem;
    return stem.slice(0, i) + st + stem.slice(i + 1);
  }
  function raise(stem) {
    const ie = lastIdx(stem, 'e'), io = lastIdx(stem, 'o');
    const i = Math.max(ie, io); if (i < 0) return stem;
    return stem.slice(0, i) + (stem[i] === 'e' ? 'i' : 'u') + stem.slice(i + 1);
  }
  function spellAr(stem) { // devant e : c→qu, g→gu, z→c
    if (/c$/.test(stem)) return stem.slice(0, -1) + 'qu';
    if (/g$/.test(stem)) return stem.slice(0, -1) + 'gu';
    if (/z$/.test(stem)) return stem.slice(0, -1) + 'c';
    return stem;
  }
  function accentLast(s) {
    const m = { a: 'á', e: 'é', i: 'í', o: 'ó', u: 'ú' };
    for (let i = s.length - 1; i >= 0; i--) if (m[s[i]]) return s.slice(0, i) + m[s[i]] + s.slice(i + 1);
    return s;
  }
  const vowelStem = s => /[aeo]$/.test(s);
  const uirStem = (inf) => /[^gq]uir$/.test(inf);
  const irChanger = (inf, v) => vtype(inf) === 'ir' && v && v.st;

  function yoForm(inf, v) {
    if (v.yo) return v.yo;
    if (v.over && v.over.pres) return v.over.pres[0];
    const stem = stemOf(inf), t = vtype(inf);
    let s = v.st ? change(stem, v.st) : stem;
    if (uirStem(inf)) return s + 'yo';
    if (t !== 'ar') {
      if (/gu$/.test(s) && /guir$/.test(inf)) return s.slice(0, -1) + 'o';
      if (/g$/.test(s)) return s.slice(0, -1) + 'jo';
      if (/[aeiou]c$/.test(s)) return s.slice(0, -1) + 'zco';
    }
    return s + 'o';
  }

  function present(inf, v) {
    if (v.over && v.over.pres) return v.over.pres.slice();
    const stem = stemOf(inf), t = vtype(inf), e = END.pres[t];
    return e.map((en, p) => {
      if (p === 0) return yoForm(inf, v);
      let s = stem;
      if (v.st && STEM_P.includes(p)) s = change(stem, v.st);
      if (uirStem(inf) && STEM_P.includes(p)) return s + 'y' + en;
      return s + en;
    });
  }
  function preterite(inf, v) {
    if (v.over && v.over.indef) return v.over.indef.slice();
    if (v.pret) {
      const s = v.pret, j = /j$/.test(s);
      return ['e', 'iste', 'o', 'imos', 'isteis', j ? 'eron' : 'ieron'].map((en, p) => {
        if (p === 2 && /c$/.test(s)) return s.slice(0, -1) + 'zo';
        return s + en;
      });
    }
    const stem = stemOf(inf), t = vtype(inf);
    if (t === 'ar') return END.indef.ar.map((en, p) => (p === 0 ? spellAr(stem) : stem) + en);
    if (uirStem(inf)) return ['í', 'iste', 'yó', 'imos', 'isteis', 'yeron'].map(en => stem + en);
    if (vowelStem(stem)) return ['í', 'íste', 'yó', 'ímos', 'ísteis', 'yeron'].map(en => stem + en);
    return END.indef[t].map((en, p) => ((p === 2 || p === 5) && irChanger(inf, v) ? raise(stem) : stem) + en);
  }
  function imperfect(inf, v) {
    if (v.over && v.over.imperf) return v.over.imperf.slice();
    const stem = stemOf(inf); return END.imperf[vtype(inf)].map(en => stem + en);
  }
  function futStem(inf, v) { return v.fut || inf.replace('í', 'i'); }
  function future(inf, v) { const s = futStem(inf, v); return END.fut.map(e => s + e); }
  function conditional(inf, v) { const s = futStem(inf, v); return END.cond.map(e => s + e); }
  function subjunctive(inf, v) {
    if (v.over && v.over.subj) return v.over.subj.slice();
    const t = vtype(inf), e = END.subj[t];
    let s = v.subjStem || yoForm(inf, v).replace(/o$/, '');
    if (t === 'ar') s = spellAr(s);
    let sn = s;
    if (v.st && !v.yo && v.st !== 'i') {
      sn = t === 'ir' ? raise(stemOf(inf)) : stemOf(inf);
      if (t === 'ar') sn = spellAr(sn);
    }
    return e.map((en, p) => (p === 3 || p === 4 ? sn : s) + en);
  }
  function subjImperfect(inf, v) {
    const s = preterite(inf, v)[5].replace(/ron$/, '');
    return END.subji.map((en, p) => (p === 3 ? accentLast(s) : s) + en);
  }
  function participle(inf, v) {
    if (v.pp) return v.pp;
    const stem = stemOf(inf);
    if (vtype(inf) === 'ar') return stem + 'ado';
    return stem + (vowelStem(stem) ? 'ído' : 'ido');
  }
  function gerund(inf, v) {
    if (v.ger) return v.ger;
    const stem = stemOf(inf), t = vtype(inf);
    if (t === 'ar') return stem + 'ando';
    if (vowelStem(stem) || uirStem(inf)) return stem + 'yendo';
    if (irChanger(inf, v)) return raise(stem) + 'iendo';
    return stem + 'iendo';
  }
  function imperative(inf, v, neg) {
    const sj = subjunctive(inf, v);
    if (neg) return [null, ...[1, 2, 3, 4, 5].map(p => 'no ' + sj[p])];
    const tu = v.impt || present(inf, v)[2];
    const vos = inf === 'ir' ? 'id' : inf.replace(/r$/, 'd');
    return [null, tu, sj[2], v.impNos || sj[3], vos, sj[5]];
  }

  function rawConj(inf, t) {
    const v = info(inf) || {};
    if (v.base) {
      const b = rawConj(v.base, t);
      return b.map((f, p) => {
        if (f == null) return f;
        if (t === 'imp' && p === 1) return accentLast(v.pre + f);
        const parts = f.split(' '); parts[parts.length - 1] = v.pre + parts[parts.length - 1];
        return parts.join(' ');
      });
    }
    switch (t) {
      case 'pres': return present(inf, v);
      case 'indef': return preterite(inf, v);
      case 'imperf': return imperfect(inf, v);
      case 'fut': return future(inf, v);
      case 'cond': return conditional(inf, v);
      case 'subj': return subjunctive(inf, v);
      case 'subji': return subjImperfect(inf, v);
      case 'imp': return imperative(inf, v, false);
      case 'impn': return imperative(inf, v, true);
      case 'prog': { const g = gerund(inf, v); return AUX.prog.map(a => a + ' ' + g); }
      default: if (AUX[t]) { const pp = participle(inf, v); return AUX[t].map(a => a + ' ' + pp); }
    }
    return [];
  }
  function conj(inf, t) {
    if (isRefl(inf)) {
      if (t === 'imp' || t === 'impn') return [null, null, null, null, null, null];
      const base = inf.slice(0, -2);
      return rawConj(base, t).map((f, p) => f == null ? f : REFL[p] + ' ' + f);
    }
    return rawConj(inf, t);
  }
  function form(inf, t, p) { return conj(inf, t)[p]; }
  function pp(inf) { const b = isRefl(inf) ? inf.slice(0, -2) : inf; const v = info(b) || {}; return v.base ? v.pre + participle(v.base, info(v.base)) : participle(b, v); }
  function ger(inf) { const b = isRefl(inf) ? inf.slice(0, -2) : inf; const v = info(b) || {}; return v.base ? v.pre + gerund(v.base, info(v.base)) : gerund(b, v); }

  // Forme "régularisée" (erreur typique) pour repérer les irrégularités et créer des pièges.
  function naive(inf, t) {
    const refl = isRefl(inf), b = refl ? inf.slice(0, -2) : inf;
    const ty = vtype(b), stem = stemOf(b);
    let r;
    if (t === 'pres' || t === 'indef' || t === 'imperf' || t === 'subj') r = END[t][ty].map(e => stem + e);
    else if (t === 'fut' || t === 'cond') r = END[t].map(e => b.replace('í', 'i') + e);
    else if (t === 'subji') { const s = stem + (ty === 'ar' ? 'a' : 'ie'); r = END.subji.map((e, p) => (p === 3 ? accentLast(s) : s) + e); }
    else return conj(inf, t);
    return refl ? r.map((f, p) => REFL[p] + ' ' + f) : r;
  }

  function allVerbs() { return Object.keys(VERBS).concat(Object.keys(CUSTOM)); }
  function setCustom(c) { CUSTOM = c || {}; }
  function meaning(inf) { const v = info(inf); return v ? v.fr : ''; }
  function level(inf) { const v = info(inf); return v && v.l || 2; }

  function irregularity(inf) {
    const b = isRefl(inf) ? inf.slice(0, -2) : inf; const v = info(b) || {};
    const tags = [];
    if (v.over) tags.push('irrégulier');
    if (v.base) tags.push('comme ' + v.base);
    if (v.st) tags.push({ ie: 'e→ie', ue: 'o→ue', i: 'e→i', uue: 'u→ue' }[v.st]);
    if (v.yo || /[aeiou]cer$|[aeiou]cir$/.test(b) && !v.yo && b !== 'hacer') tags.push('yo irrégulier');
    if (v.pret) tags.push('passé fort');
    if (v.fut) tags.push('futur irr.');
    if (v.pp) tags.push('participe irr.');
    if (isRefl(inf)) tags.push('pronominal');
    if (!tags.length && /(car|gar|zar)$/.test(b)) tags.push('orthographe');
    return tags;
  }
  function isIrregular(inf) { return irregularity(inf).some(t => t !== 'pronominal' && t !== 'orthographe'); }

  const TYPE_FR = { ar: '-ar', er: '-er', ir: '-ir' };
  function endingsRow(inf, t) {
    const b = isRefl(inf) ? inf.slice(0, -2) : inf, ty = vtype(b);
    if (t === 'fut' || t === 'cond') return END[t].map(e => '-' + e).join(', ');
    if (t === 'subji') return '-ra, -ras, -ra, -´ramos, -rais, -ran';
    if (END[t] && END[t][ty]) return END[t][ty].map(e => '-' + e).join(', ');
    return '';
  }

  // Explication en français d'une forme (après une erreur ou à la demande)
  function explain(inf, t, p) {
    const refl = isRefl(inf), b = refl ? inf.slice(0, -2) : inf;
    const v = info(b) || {}, ty = vtype(b), out = [];
    const f = form(inf, t, p);
    if (v.base) out.push(`Se conjugue comme ${v.base} avec le préfixe ${v.pre}-.`);
    const vb = v.base ? info(v.base) : v, bb = v.base || b;
    if (refl) out.push('Verbe pronominal : me, te, se, nos, os, se se placent devant le verbe conjugué.');
    const regEnd = endingsRow(inf, t);
    switch (t) {
      case 'pres':
        if (vb.over && vb.over.pres) out.push(`${bb} est irrégulier au présent : forme à connaître par cœur.`);
        else {
          if (vb.st) out.push(`Changement de radical ${irregularity(bb).find(x => x.includes('→'))} aux personnes yo, tú, él et ellos (pas nosotros ni vosotros).`);
          if (vb.yo) out.push(`Première personne irrégulière : ${vb.yo}.`);
          else if (/[aeiou]c[ei]r$/.test(bb)) out.push('Les verbes en voyelle + -cer/-cir prennent -zc- à la première personne (conozco).');
          else if (/g[ei]r$/.test(bb)) out.push('g devient j devant o pour garder le son : cojo, elijo.');
          else if (/guir$/.test(bb)) out.push('gu devient g devant o : sigo.');
          if (uirStem(bb)) out.push('Les verbes en -uir ajoutent un y : construyo, construyes…');
          out.push(`Terminaisons ${TYPE_FR[ty]} : ${regEnd}.`);
        }
        break;
      case 'indef':
        if (vb.over && vb.over.indef) out.push(`${bb} est totalement irrégulier au passé simple${bb === 'ser' || bb === 'ir' ? ' (ser et ir ont les mêmes formes : fui, fuiste, fue…)' : ''}.`);
        else if (vb.pret) out.push(`Passé « fort » : radical ${vb.pret}- + -e, -iste, -o, -imos, -isteis, -${/j$/.test(vb.pret) ? 'eron (après j, pas de i)' : 'ieron'}. Aucun accent écrit.${bb === 'hacer' ? ' À la 3e personne : hizo (c → z).' : ''}`);
        else {
          if (ty === 'ar' && /(car|gar|zar)$/.test(bb) && p === 0) out.push('Orthographe à la 1re personne : -car → -qué, -gar → -gué, -zar → -cé, pour garder le son.');
          if (uirStem(bb) || vowelStem(stemOf(bb)) && ty !== 'ar') out.push('Radical terminé par une voyelle : le i devient y à la 3e personne (leyó, leyeron).');
          if (ty === 'ir' && vb.st) out.push('Verbe en -ir à radical changeant : e→i ou o→u aux 3es personnes (pidió, durmieron).');
          out.push(`Terminaisons ${TYPE_FR[ty]} : ${regEnd}.`);
        }
        break;
      case 'imperf':
        if (vb.over && vb.over.imperf) out.push('Seuls 3 verbes sont irréguliers à l’imparfait : ser (era), ir (iba), ver (veía).');
        else out.push(`Imparfait toujours régulier. Terminaisons ${TYPE_FR[ty]} : ${regEnd}.`);
        break;
      case 'fut': case 'cond':
        if (vb.fut) out.push(`Radical irrégulier ${vb.fut}- (au futur comme au conditionnel).`);
        else out.push('On ajoute la terminaison à l’infinitif entier.');
        out.push(`Terminaisons (les mêmes pour -ar, -er, -ir) : ${regEnd}.`);
        break;
      case 'subj':
        if (vb.over && vb.over.subj) out.push(`${bb} a un subjonctif irrégulier : à apprendre par cœur.`);
        else {
          out.push(`On part du « yo » du présent (${yoForm(bb, vb)}), on enlève le -o et on prend les terminaisons « opposées » : ${ty === 'ar' ? '-e' : '-a'}.`);
          if (vb.st && vb.st !== 'i' && !vb.yo) out.push(ty === 'ir' ? 'Nosotros/vosotros : e→i, o→u (sintamos, durmamos).' : 'Nosotros/vosotros gardent le radical de l’infinitif.');
          if (ty === 'ar' && /(car|gar|zar)$/.test(bb)) out.push('Orthographe : c→qu, g→gu, z→c devant e.');
        }
        break;
      case 'subji':
        out.push(`On part de la 3e personne du pluriel du passé simple (${conj(bb, 'indef')[5]}), on enlève -ron et on ajoute -ra, -ras, -ra, -ramos (avec accent), -rais, -ran.`);
        break;
      case 'imp':
        if (p === 1) out.push(vb.impt ? `Tú irrégulier : ${vb.impt}.` : 'Tú = 3e personne du singulier du présent.');
        else if (p === 4) out.push('Vosotros = infinitif avec -r remplacé par -d.');
        else out.push('Usted, nosotros, ustedes = formes du subjonctif présent.');
        break;
      case 'impn': out.push('Impératif négatif = no + subjonctif présent, à toutes les personnes.'); break;
      case 'prog': out.push(`estar au présent + gérondif (${ger(inf)}). ${ty === 'ar' ? '-ar → -ando' : '-er/-ir → -iendo'}${(info(b) || {}).ger || /yendo$/.test(ger(inf)) ? ' — gérondif irrégulier' : ''}.`); break;
      default: {
        const aux = { perf: 'présent', plus: 'imparfait', futp: 'futur', condp: 'conditionnel', subjp: 'subjonctif présent' }[t];
        out.push(`haber au ${aux} + participe passé invariable (${pp(inf)}).`);
        if ((v.base ? info(v.base) : v).pp) out.push(`Participe irrégulier : ${pp(inf)}.`);
      }
    }
    return { form: f, lines: out };
  }

  // Guide des temps
  const GUIDE = {
    pres: { use: 'Actions habituelles, vérités générales, ce qui se passe maintenant, futur proche.', marks: ['siempre', 'normalmente', 'cada día', 'los lunes', 'ahora'], ex: [['Trabajo en Madrid.', 'Je travaille à Madrid.'], ['Siempre como a las dos.', 'Je mange toujours à deux heures.']] },
    prog: { use: 'Action en cours au moment où l’on parle (être en train de).', marks: ['ahora mismo', 'en este momento'], ex: [['Estoy leyendo un libro.', 'Je suis en train de lire un livre.']] },
    perf: { use: 'Passé lié au présent : période pas encore finie (aujourd’hui, cette semaine), expériences de vie.', marks: ['hoy', 'esta semana', 'este año', 'ya', 'todavía no', 'nunca', 'alguna vez'], ex: [['Hoy he comido paella.', 'Aujourd’hui j’ai mangé une paella.'], ['¿Has estado en México?', 'Es-tu déjà allé au Mexique ?']] },
    indef: { use: 'Action passée, terminée, ponctuelle, dans une période close. En français on le traduit souvent par un passé composé.', marks: ['ayer', 'anoche', 'el año pasado', 'en 2019', 'hace dos días', 'de repente'], ex: [['Ayer fui al cine.', 'Hier je suis allé au cinéma.'], ['Vivió diez años en Lima.', 'Il a vécu dix ans à Lima.']] },
    imperf: { use: 'Description dans le passé, habitude passée, décor, action en cours interrompue.', marks: ['antes', 'de niño', 'siempre', 'cada verano', 'mientras'], ex: [['De niño jugaba al fútbol.', 'Enfant, je jouais au foot.'], ['Llovía cuando salí.', 'Il pleuvait quand je suis sorti.']] },
    fut: { use: 'Futur, prédiction, et hypothèse sur le présent (estará en casa = il doit être chez lui).', marks: ['mañana', 'el próximo año', 'dentro de', 'algún día'], ex: [['Mañana lloverá.', 'Demain il pleuvra.']] },
    cond: { use: 'Politesse, conseil, souhait, hypothèse (si + subjonctif imparfait).', marks: ['me gustaría', 'en tu lugar', 'si tuviera'], ex: [['Me gustaría viajar más.', 'J’aimerais voyager plus.'], ['Yo en tu lugar hablaría con él.', 'À ta place, je lui parlerais.']] },
    plus: { use: 'Action antérieure à une autre action passée.', marks: ['ya', 'antes de que', 'cuando llegué'], ex: [['Cuando llegué, ya se había ido.', 'Quand je suis arrivé, il était déjà parti.']] },
    futp: { use: 'Action qui sera terminée à un moment du futur ; hypothèse sur un passé récent.', marks: ['para mañana', 'dentro de un mes', 'cuando vuelvas'], ex: [['Para el lunes habré terminado.', 'D’ici lundi j’aurai fini.']] },
    condp: { use: 'Ce qui aurait pu se passer (si + plus-que-parfait du subjonctif).', marks: ['si hubiera…', 'en tu lugar'], ex: [['Yo lo habría hecho.', 'Je l’aurais fait.']] },
    subj: { use: 'Après les verbes de volonté, souhait, émotion, doute, et certaines conjonctions (para que, cuando + futur, ojalá).', marks: ['quiero que', 'ojalá', 'es importante que', 'cuando (futur)', 'para que', 'no creo que'], ex: [['Quiero que vengas.', 'Je veux que tu viennes.'], ['Cuando llegues, llámame.', 'Quand tu arriveras, appelle-moi.']] },
    subjp: { use: 'Subjonctif d’une action terminée.', marks: ['espero que', 'me alegra que', 'no creo que'], ex: [['Espero que hayas dormido bien.', 'J’espère que tu as bien dormi.']] },
    subji: { use: 'Subjonctif au passé ; hypothèses irréelles avec si (si tuviera dinero…).', marks: ['si', 'quería que', 'como si', 'ojalá'], ex: [['Si tuviera tiempo, viajaría.', 'Si j’avais le temps, je voyagerais.'], ['Me pidió que fuera.', 'Il m’a demandé d’y aller.']] },
    imp: { use: 'Ordres et conseils affirmatifs. Les pronoms s’attachent à la fin (dímelo).', marks: ['¡…!', 'por favor'], ex: [['¡Habla más despacio!', 'Parle plus lentement !'], ['Pase, por favor.', 'Entrez, s’il vous plaît.']] },
    impn: { use: 'Interdictions : no + subjonctif présent.', marks: ['no', 'nunca'], ex: [['¡No toques eso!', 'Ne touche pas à ça !']] },
  };

  // Phrases de contexte génériques par temps ({S} = sujet)
  const CTX = {
    pres: ['Normalmente {S} ___.', 'Cada día {S} ___.', 'Los fines de semana {S} ___.'],
    prog: ['Ahora mismo {S} ___.', 'En este momento {S} ___.'],
    perf: ['Esta semana {S} ya ___.', 'Hoy {S} ___.', 'Este año {S} nunca ___.'],
    indef: ['Ayer {S} ___.', 'El año pasado {S} ___.', 'Anoche {S} ___.'],
    imperf: ['De niño, {S} siempre ___.', 'Antes {S} ___ a menudo.', 'Cada verano {S} ___.'],
    fut: ['Mañana {S} ___.', 'El próximo año {S} ___.'],
    cond: ['Con más tiempo, {S} ___.', 'En tu lugar, {S} ___.'],
    plus: ['Cuando llegué, {S} ya ___.', 'Antes de la fiesta, {S} ya ___.'],
    futp: ['Para el lunes, {S} ya ___.', 'Dentro de un mes, {S} ___.'],
    condp: ['Sin ayuda, {S} no ___.', 'Con más dinero, {S} ___.'],
    subj: ['Es importante que {S} ___.', 'Ojalá que {S} ___.', 'Quieren que {S} ___.'],
    subjp: ['Espero que {S} ya ___.', 'No creo que {S} ___.'],
    subji: ['Si {S} ___, todo sería distinto.', 'Mi madre quería que {S} ___.'],
    imp: ['¡___ ahora!', '¡___, por favor!'],
    impn: ['¡___ eso!', '¡Por favor, ___!'],
  };

  // Indefinido vs imperfecto : [phrase, verbe, bonne forme, autre forme, explication]
  const CONTRAST = [
    ['Ayer ___ a casa de mi abuela.', 'ir', 'fui', 'iba', 'Action ponctuelle et terminée (ayer).'],
    ['De pequeño ___ a casa de mi abuela cada domingo.', 'ir', 'iba', 'fui', 'Habitude dans le passé (cada domingo).'],
    ['Cuando ___ niño, vivía en el campo.', 'ser', 'era', 'fui', 'Description, contexte : imparfait.'],
    ['___ las ocho cuando sonó el teléfono.', 'ser', 'Eran', 'Fueron', 'L’heure dans le passé se dit à l’imparfait.'],
    ['Mientras yo ___, sonó el teléfono.', 'dormir', 'dormía', 'dormí', 'Action en cours interrompue : imparfait.'],
    ['Mientras yo dormía, ___ el teléfono.', 'sonar', 'sonó', 'sonaba', 'L’action qui interrompt est au passé simple.'],
    ['El año pasado ___ a México por primera vez.', 'viajar', 'viajé', 'viajaba', 'Événement unique, période close.'],
    ['La casa ___ grande y tenía un jardín.', 'ser', 'era', 'fue', 'Description d’un lieu : imparfait.'],
    ['De repente, ___ a llover.', 'empezar', 'empezó', 'empezaba', 'De repente annonce une action soudaine : passé simple.'],
    ['Antes yo ___ mucho, ahora ya no.', 'fumar', 'fumaba', 'fumé', 'Habitude passée opposée au présent.'],
    ['Ayer no ___ bien, me dolía la cabeza.', 'dormir', 'dormí', 'dormía', 'La nuit d’hier est une période close.'],
    ['Mi abuelo ___ los ojos azules.', 'tener', 'tenía', 'tuvo', 'Caractéristique physique : description.'],
    ['En 2015 ___ en Barcelona durante seis meses.', 'vivir', 'viví', 'vivía', 'Durée délimitée (seis meses) : passé simple.'],
    ['Hacía sol y los niños ___ en el parque.', 'jugar', 'jugaban', 'jugaron', 'Décor de la scène : imparfait.'],
    ['Cuando entré, todos ___ en silencio.', 'estar', 'estaban', 'estuvieron', 'Situation en cours au moment de l’action.'],
    ['Ese día ___ la noticia y lloré.', 'recibir', 'recibí', 'recibía', 'Suite d’actions ponctuelles.'],
    ['¿Qué ___ tú el sábado pasado?', 'hacer', 'hiciste', 'hacías', 'Question sur un moment précis et terminé.'],
    ['Yo no ___ que estabas aquí.', 'saber', 'sabía', 'supe', 'saber à l’imparfait = savoir (état) ; au passé simple = apprendre.'],
    ['Ayer ___ que te casas. ¡Felicidades!', 'saber', 'supe', 'sabía', 'supe = j’ai appris (moment précis).'],
    ['Cuando ___ quince años, me regalaron una bici.', 'tener', 'tenía', 'tuve', 'L’âge dans le passé : imparfait.'],
  ];

  G.Conj = { PRON, PRON_S, PRON_VAR, TENSES, TN, VERBS, GUIDE, CTX, CONTRAST, conj, form, naive, pp, ger, explain, allVerbs, setCustom, meaning, level, irregularity, isIrregular, isRefl, vtype, endingsRow, info };
})(typeof window !== 'undefined' ? window : globalThis);

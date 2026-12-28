/* Universal search: main results + suggested spellings/OCR variants + vibhakti forms.
   Devanagari-tolerant — anusvara vs parasavarna (अहंकार = अहङ्कार), visarga,
   avagraha, nukta, accents, dandas, digits and spaces are folded before matching. */
(function(){
  const CONS = /[\u0915-\u0939\u0958-\u095F\u0979-\u097F]/;
  const DROP = /[\s।॥|.,;:'"“”‘’\-–—()\[\]{}*_`~!?<>\/\\@#$%^&+=०-९0-9]/;
  const NASAL = 'ङञणनम';
  const VIRAMA = '\u094D';

  const SIBIL = 'सरषश';                      // word-final स् र् ष् श् = visarga = ो (visarga sandhi)
  // jashtva: a pada cannot end in a voiced or aspirate stop, so वाग् = वाक्, तद् = तत्
  const JASH = { 'ग': 'क', 'घ': 'क', 'ज': 'च', 'झ': 'च', 'ड': 'ट', 'ढ': 'ट',
                 'द': 'त', 'ध': 'त', 'ब': 'प', 'भ': 'प' };
  const MARKS = /[\u093E-\u094C\u094E\u094F\u0955-\u0957\u0962\u0963\u0902\u0903\u0901\u094D]/;
  function wordEndsAt(s, i){                 // is the akshara ending at i the end of a pada?
    for(let j = i + 1; j < s.length; j++){
      const c = s[j], cc = s.charCodeAt(j);
      if(cc === 0x200C || cc === 0x200D || (cc >= 0x0951 && cc <= 0x0954) || cc === 0x093C) continue;
      if(MARKS.test(c)) return false;
      if(cc === 0x093D) return 'av';          // सोऽपि: the avagraha closes the pada
      return DROP.test(c);
    }
    return true;
  }
  function normMap(src){
    const s = (src || '').normalize('NFC');
    const out = [], map = [];
    let inWord = 0;                           // significant chars emitted for the current pada
    for(let i = 0; i < s.length; i++){
      const c = s[i], cc = s.charCodeAt(i);
      if(cc === 0x200C || cc === 0x200D || (cc >= 0x0951 && cc <= 0x0954) ||
         cc === 0x093C) continue;                                        // zw, accents, nukta
      if(cc === 0x093D){ inWord = 0; continue; }   // ऽ: boundary only; the elided अ is a query variant
      if(cc === 0x0903){                                                 // visarga
        if(wordEndsAt(s, i)){ out.push('ः'); map.push(i); inWord = 0; }
        continue;                                                        // दुःख = दुख
      }
      if(SIBIL.indexOf(c) >= 0 && s[i+1] === VIRAMA && wordEndsAt(s, i+1)){
        out.push('ः'); map.push(i+1); i++; inWord = 0; continue;         // रामस् रामर् = रामः
      }
      if(c === 'म' && s[i+1] === VIRAMA && wordEndsAt(s, i+1)){
        out.push('\u0902'); map.push(i+1); i++; inWord = 0; continue;    // रामम् = रामं
      }
      if(JASH[c] && s[i+1] === VIRAMA && wordEndsAt(s, i+1)){
        out.push(JASH[c]); map.push(i); out.push(VIRAMA); map.push(i+1); i++; inWord = 0; continue;
      }
      const we = (c === 'ो') ? wordEndsAt(s, i) : false;
      if(we && (inWord >= 2 || we === 'av')){
        out.push('ः'); map.push(i); inWord = 0; continue;                // रामो = रामः
      }
      if(NASAL.indexOf(c) >= 0 && s[i+1] === VIRAMA && CONS.test(s[i+2] || '')){
        out.push('\u0902'); map.push(i); i++; inWord++; continue;        // ञ्च = ंच
      }
      if(DROP.test(c)){ inWord = 0; continue; }
      out.push(c.toLowerCase()); map.push(i); inWord++;
    }
    return { n: out.join(''), map };
  }
  function norm(s){ return normMap(s).n; }

  const FIELD_LABEL = { sa: 'मूल', karika: 'कारिका', hi: 'हिन्दी', en: 'English' };
  const cache = { mula: null, full: null };

  function partsOf(v, withTikas){
    const out = [];
    if(v.sa) out.push(['sa', v.sa]);
    if(v.karika) out.push(['karika', v.karika]);
    if(v.hi) out.push(['hi', v.hi]);
    if(v.en) out.push(['en', v.en]);
    if(withTikas && v.tikas) Object.keys(v.tikas).forEach(k => { if(v.tikas[k]) out.push([k, v.tikas[k]]); });
    return out;
  }

  function buildIndex(withTikas){
    const key = withTikas ? 'full' : 'mula';
    if(cache[key]) return cache[key];
    const entries = [];
    Object.values(window.BOOKS || {}).forEach(book => {
      if(book.id === 'reformat') return;
      let chapters = [];
      try { chapters = buildScope(book.id); } catch(e){ return; }
      chapters.forEach(ch => {
        if(!ch.data || !ch.data.verses) return;
        const m = ch.key.match(/^s(\d+)a/);
        const skandh = m ? parseInt(m[1], 10) : null;
        ch.data.verses.forEach(v => {
          partsOf(v, withTikas).forEach(([field, text]) => {
            const nm = normMap(text);
            if(!nm.n) return;
            entries.push({ bookId: book.id, skandh, chKey: ch.key, label: ch.label,
                           href: ch.href, num: v.num, field, text, n: nm.n, map: nm.map });
          });
        });
      });
    });
    cache[key] = entries;
    return entries;
  }

  function passes(e, f){
    if(!f) return true;
    if(f.books && f.books.length && f.books.indexOf(e.bookId) < 0) return false;
    if(f.fields && f.fields.length && f.fields.indexOf(e.field) < 0) return false;
    if(f.skandh && e.skandh !== f.skandh) return false;
    if(f.chKey && e.chKey !== f.chKey) return false;
    return true;
  }

  function snippet(e, at, len){
    const s = e.map[at], end = e.map[Math.min(at + len, e.map.length) - 1] + 1;
    const from = Math.max(0, s - 60), to = Math.min(e.text.length, end + 90);
    const esc = t => t.replace(/[&<>]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
    return (from ? '…' : '') + esc(e.text.slice(from, s)) + '<mark>' + esc(e.text.slice(s, end)) +
           '</mark>' + esc(e.text.slice(end, to)) + (to < e.text.length ? '…' : '');
  }

  /* plain phrase search.
     Spaces are folded away for matching, so "राम" also sits inside
     "वासुदेवपरा मखाः" — such a match straddles two words and is kept only as
     a second-class hit, after every match that falls inside one word. */
  function rank(e, at, len){
    const s = e.map[at], end = e.map[Math.min(at + len, e.map.length) - 1] + 1;
    const inside = e.text.slice(s, end);
    if(/\s/.test(inside)) return 0;                       // straddles a space
    const before = s > 0 ? e.text[s-1] : ' ';
    const after = end < e.text.length ? e.text[end] : ' ';
    const wordStart = /[\s।॥|(\[]/.test(before);
    const wordEnd = /[\s।॥|)\]।,.;:]/.test(after) || /[\u094D\u0902\u0903]/.test(after) === false;
    return wordStart ? (wordEnd ? 3 : 2) : 1;
  }
  function phrase(query, opts){
    opts = opts || {};
    const q = norm(query);
    if(q.length < 2) return [];
    const limit = opts.limit || 60;
    const entries = buildIndex(!!opts.withTikas), good = [], weak = [];
    for(let i = 0; i < entries.length; i++){
      const e = entries[i];
      if(!passes(e, opts.filter)) continue;
      let at = e.n.indexOf(q), best = -1, bestR = -1, tries = 0;
      while(at >= 0 && tries < 6){
        const r = rank(e, at, q.length);
        if(r > bestR){ bestR = r; best = at; }
        if(r === 3) break;
        at = e.n.indexOf(q, at + 1); tries++;
      }
      if(best < 0) continue;
      (bestR > 0 ? good : weak).push({ e, at: best, len: q.length, r: bestR });
      if(good.length >= limit) break;
    }
    good.sort((a, b) => b.r - a.r);
    return good.concat(weak).slice(0, limit);
  }

  /* word-by-word fallback when the whole phrase is absent */
  function byWords(query, opts){
    opts = opts || {};
    const words = query.split(/\s+/).map(norm).filter(w => w.length >= 3);
    if(!words.length) return [];
    const entries = buildIndex(!!opts.withTikas), found = [];
    for(let i = 0; i < entries.length; i++){
      const e = entries[i];
      if(!passes(e, opts.filter)) continue;
      let count = 0, best = -1, bestLen = 0, bestRank = 0;
      for(const w of words){
        let at = e.n.indexOf(w), r = 0, pick = -1;
        while(at >= 0){                       // prefer an occurrence that is a whole word
          const rk = rank(e, at, w.length);
          if(rk > r){ r = rk; pick = at; }
          if(r >= 3) break;
          at = e.n.indexOf(w, at + 1);
        }
        if(pick < 0) continue;
        count++;
        if(best < 0 || r > bestRank || (r === bestRank && w.length > bestLen)){
          best = pick; bestLen = w.length; bestRank = r;
        }
      }
      if(count && bestRank > 0) found.push({ e, at: best, len: bestLen, score: count, rank: bestRank });
    }
    found.sort((a, b) => b.score - a.score || b.rank - a.rank || b.len - a.len);
    return found.slice(0, opts.limit || 60);
  }

  /* ---------- spelling / OCR variants ----------
     Anusvara vs parasavarna and visarga already fold away in matching, so these
     are only the shape-confusions a scan actually makes. */
  const SWAPS = [
    ['ऽ', 'ड', 'अवग्रह ↔ ड'],
    ['ङ', 'ड', 'ङ ↔ ड'],
    ['ङ', 'ड़', 'ङ ↔ ड़'],
    ['ष', 'प', 'ष ↔ प'],
    ['ष', 'ए', 'ष ↔ ए'],
    ['श', 'स', 'श ↔ स'],
    ['श', 'ष', 'श ↔ ष'],
    ['स', 'ष', 'स ↔ ष'],
    ['ब', 'व', 'ब ↔ व'],
    ['घ', 'ध', 'घ ↔ ध'],
    ['भ', 'म', 'भ ↔ म'],
    ['ण', 'न', 'ण ↔ न'],
    ['ळ', 'ल', 'ळ ↔ ल'],
    ['छ', 'च्छ', 'छ ↔ च्छ'],
    ['ज्ञ', 'ग्य', 'ज्ञ ↔ ग्य'],
    ['क्ष', 'क्श', 'क्ष ↔ क्श'],
    ['ृ', 'ि', 'ृ ↔ ि'],
    ['ॄ', 'ी', 'ॄ ↔ ी'],
    ['द्ध', 'ध्द', 'द्ध ↔ ध्द'],
    ['ी', 'ौ', 'ी ↔ ौ'],
    ['ी', 'ो', 'ी ↔ ो'],
    ['ो', 'ौ', 'ो ↔ ौ'],
    ['ि', 'ो', 'ि ↔ ो'],
    ['ि', 'ौ', 'ि ↔ ौ'],
    ['ु', 'ृ', 'ु ↔ ृ'],
    ['ृ', 'ॄ', 'ृ ↔ ॄ'],
    ['ु', 'ॄ', 'ु ↔ ॄ'],
    ['्', 'ू', '् ↔ ू'],
    ['त्त', 'त', 'त्त ↔ त']
  ];
  function swapAll(s, a, b){
    if(s.indexOf(a) < 0 && s.indexOf(b) < 0) return null;
    // swap both ways at once so अ↔ब is one variant, not two
    const TMP = '\uE000';
    return s.split(a).join(TMP).split(b).join(a).split(TMP).join(b);
  }
  function spellingVariants(query){
    const out = [], seen = { [norm(query)]: 1 };
    SWAPS.forEach(([a, b, label]) => {
      const v = swapAll(query, a, b);
      if(v && !seen[norm(v)]){ seen[norm(v)] = 1; out.push({ q: v, label }); }
    });
    const noHalant = query.split(VIRAMA).join('');
    if(!seen[norm(noHalant)]){ seen[norm(noHalant)] = 1; out.push({ q: noHalant, label: 'हलन्त रहित' }); }
    // collapse a doubled consonant: क्क -> क
    const single = query.replace(new RegExp('([\\u0915-\\u0939])' + VIRAMA + '\\1', 'g'), '$1');
    if(!seen[norm(single)]){ seen[norm(single)] = 1; out.push({ q: single, label: 'द्वित्व रहित' }); }
    return out;
  }

  /* ---------- sandhi variants (ayadi / yan) ----------
     ए→अय्, ऐ→आय्, ओ→अव्, औ→आव् before a vowel, and इ→य्, उ→व्, ऋ→र्.
     Word boundaries blur here, so these stay suggestions, never main hits. */
  const SANDHI = [
    ['े', 'य', 'ए ↔ अय्'],
    ['ै', 'ाय', 'ऐ ↔ आय्'],
    ['ो', 'व', 'ओ ↔ अव्'],
    ['ौ', 'ाव', 'औ ↔ आव्'],
    ['ि', '्य', 'इ ↔ य् (यण्)'],
    ['ी', '्य', 'ई ↔ य् (यण्)'],
    ['ु', '्व', 'उ ↔ व् (यण्)'],
    ['ू', '्व', 'ऊ ↔ व् (यण्)'],
    ['ृ', '्र', 'ऋ ↔ र् (यण्)']
  ];
  function sandhiVariants(query){
    const out = [], seen = { [norm(query)]: 1 };
    SANDHI.forEach(([a, b, label]) => {
      const v = swapAll(query, a, b);
      if(v && !seen[norm(v)]){ seen[norm(v)] = 1; out.push({ q: v, label }); }
    });
    return out;
  }

  /* ---------- vibhakti (case) forms ---------- */
  const PRONOUNS = [
    ['तद् (पुं.)', ['सः','तौ','ते','तम्','तान्','तेन','ताभ्याम्','तैः','तस्मै','तेभ्यः','तस्मात्','तस्य','तेषाम्','तस्मिन्','तेषु']],
    ['तद् (स्त्री.)', ['सा','ते','ताः','ताम्','तया','ताभ्याम्','ताभिः','तस्यै','ताभ्यः','तस्याः','तासाम्','तस्याम्','तासु']],
    ['तद् (नपुं.)', ['तत्','ते','तानि','तेन','तस्मै','तस्मात्','तस्य','तस्मिन्']],
    ['एतद्', ['एषः','एषा','एतत्','एतम्','एताम्','एतेन','एतस्मै','एतस्मात्','एतस्य','एतस्मिन्','एते','एतानि','एतेषाम्','एतेषु']],
    ['इदम्', ['अयम्','इयम्','इदम्','इमम्','इमाम्','अनेन','अस्मै','अस्मात्','अस्य','अस्मिन्','इमे','इमानि','एषाम्','एषु']],
    ['यद्', ['यः','या','यत्','यम्','याम्','येन','यस्मै','यस्मात्','यस्य','यस्मिन्','ये','यानि','येषाम्','येषु']],
    ['किम्', ['कः','का','किम्','कम्','केन','कस्मै','कस्मात्','कस्य','कस्मिन्','के','कानि','केषाम्','केषु']],
    ['अस्मद्', ['अहम्','आवाम्','वयम्','माम्','अस्मान्','मया','अस्माभिः','मह्यम्','अस्मभ्यम्','मत्','अस्मत्','मम','अस्माकम्','मयि','अस्मासु']],
    ['युष्मद्', ['त्वम्','युवाम्','यूयम्','त्वाम्','युष्मान्','त्वया','युष्माभिः','तुभ्यम्','युष्मभ्यम्','त्वत्','युष्मत्','तव','युष्माकम्','त्वयि','युष्मासु']]
  ];
  // endings stripped to find a stem, longest first
  const ENDINGS = ['ेभ्यः','ाभ्याम्','ुभ्याम्','िभ्याम्','ानाम्','ीनाम्','ूनाम्','ाभिः','िभिः','ुभिः','ाभ्यः','िभ्यः','ुभ्यः','ासु','िषु','ुषु','ेषु','ाणाम्','ैः','ान्','ून्','ाः','ीः','ाम्','ाय','ात्','स्य','ेन','ना','या','वः','यः','ौ','ः','म्','े','ा','ि','ी','ु','ू'];
  const SETS = {
    a:  ['ः','ौ','ाः','म्','ान्','ेन','ाभ्याम्','ैः','ाय','ेभ्यः','ात्','स्य','ानाम्','े','ेषु'],
    aa: ['ा','े','ाः','ाम्','या','ाभ्याम्','ाभिः','ायै','ाभ्यः','ायाः','ानाम्','ायाम्','ासु'],
    i:  ['िः','ी','यः','िम्','ीः','्या','िभ्याम्','िभिः','्यै','ये','िभ्यः','ेः','्याः','ीनाम्','ौ','्याम्','िषु'],
    u:  ['ुः','ू','वः','ुम्','ून्','ुना','ुभ्याम्','ुभिः','वे','ुभ्यः','ोः','ूनाम्','ौ','ुषु']
  };
  const CLASS_OF = st => /[ाआ]$/.test(st) ? 'aa' : (/[िी]$/.test(st) ? 'i' : (/[ुू]$/.test(st) ? 'u' : 'a'));
  function stemBase(st, cls){ return (cls === 'a') ? st : st.replace(/[ाआिीुू]$/, ''); }
  function vibhaktiForms(query){
    const w = (query || '').trim().split(/\s+/)[0] || '';
    if(!w) return null;
    const nw = norm(w);
    for(const [name, forms] of PRONOUNS){
      if(forms.some(f => norm(f) === nw))
        return { kind: name, forms: forms.filter(f => norm(f) !== nw) };
    }
    if(nw.length < 3) return null;
    // candidate stems: the word, the word minus each known ending, and that
    // stem re-ended as an i- or u- or aa-stem (मतौ is both मत dual and मति loc.)
    const w0 = w.replace(/[\u0903\u0902\u0901\u094B]$/, '');     // drop a final visarga/anusvara from the stem guess
    const bare = [w0];
    for(const e of ENDINGS) if(w0.length - e.length >= 2 && w0.endsWith(e)) bare.push(w0.slice(0, -e.length));
    const cands = [];
    bare.forEach(st => {
      if(st.length < 2) return;
      cands.push(st);
      if(!/[ाआिीुू]$/.test(st)){ cands.push(st + 'ि'); cands.push(st + 'ु'); cands.push(st + 'ा'); }
    });
    const LABEL = { a: 'अकारान्त', aa: 'आकारान्त', i: 'इकारान्त', u: 'उकारान्त' };
    const good = [], seen = {};
    let fallback = null;
    cands.forEach(st => {
      const cls = CLASS_OF(st), base = stemBase(st, cls);
      const forms = SETS[cls].map(e => base + e);
      if(!fallback) fallback = { base, cls, forms };
      if(forms.some(f => norm(f) === nw) && !seen[base + cls]){ seen[base + cls] = 1; good.push({ base, cls, forms }); }
    });
    const use = good.length ? good : [fallback];
    const out = [], done = { [nw]: 1 };
    use.forEach(u => u.forms.forEach(f => { if(!done[norm(f)]){ done[norm(f)] = 1; out.push(f); } }));
    const kinds = [...new Set(use.map(u => u.base + ' (' + LABEL[u.cls] + ')'))];
    return { kind: kinds.slice(0, 3).join(', ') + ' के रूप', forms: out };
  }

  /* ---------- the elided अ (avagraha) ----------
     A text writes ते अपि, तेऽपि or (when the scan loses the mark) तेपि. The
     index drops the avagraha, so these query forms cover all three. */
  function avagrahaForms(query){
    const q = (query || '').trim(), out = [], seen = { [q]: 1 };
    const add = v => { if(v && v !== q && !seen[v]){ seen[v] = 1; out.push(v); } };
    add(q.replace(/\u093D/g, 'अ'));                                  // तेऽपि -> तेअपि
    add(q.replace(/\u093D/g, ''));                                   // तेऽपि -> तेपि (scan lost the mark)
    add(q.replace(/([\u0947\u094B])\u093D?\s*अ/g, '$1'));           // ते अपि -> तेपि
    add(q.replace(/([\u0947\u094B])([\u0915-\u0939])/g, '$1अ$2'));  // तेपि  -> तेअपि
    add(q.replace(/\u094B\u093D/g, 'ः अ'));                         // सोऽपि -> सः अपि
    add(q.replace(/\u094B([\u0915-\u0939])/g, 'ः अ$1'));            // सोपि  -> सः अपि
    add(q.replace(/\u0903\s*अ/g, 'ः'));                             // सः अपि -> सःपि
    // एतत्तदोः सुलोपोऽकोरनञ्समासे हलि (अष्टा. ६।१।१३२): सः and एषः drop the
    // स् before a consonant, so स, सः and सो are one pada, likewise एष.
    const PADA_EQ = [['सः', 'स', 'सो'], ['एषः', 'एष', 'एषो']];
    PADA_EQ.forEach(set => set.forEach(from => {
      if(!new RegExp('(^|\\s)' + from + '(\\s|$)').test(q)) return;
      set.forEach(to => {
        if(to !== from) add(q.replace(new RegExp('(^|\\s)' + from + '(\\s|$)', 'g'), '$1' + to + '$2'));
      });
    }));
    return out;
  }

  /* ---------- the whole search ---------- */
  function run(query, opts){
    opts = opts || {};
    const main = phrase(query, opts);
    const seenHit = {};
    main.forEach(h => { seenHit[h.e.href + '#' + h.e.field + '@' + h.at] = 1; });
    avagrahaForms(query).forEach(q => {
      phrase(q, opts).forEach(h => {
        const k = h.e.href + '#' + h.e.field + '@' + h.at;
        if(!seenHit[k]){ seenHit[k] = 1; main.push(h); }
      });
    });
    const res = { main, partial: false, spelling: [], sandhi: [], vibhakti: [], stem: '' };
    if(!main.length){
      let w = byWords(query, opts);
      if(!w.length){                             // one long word: try its longer pieces
        const q = (query || '').trim();
        for(let cut = q.length - 1; cut >= Math.max(4, Math.ceil(q.length * 0.4)); cut--){
          w = phrase(q.slice(0, cut), opts);
          if(w.length) break;
        }
      }
      if(w.length){ res.main = w; res.partial = true; }
    }
    if(opts.suggest === false) return res;
    const sOpts = Object.assign({}, opts, { limit: 3 });
    spellingVariants(query).forEach(v => {
      if(res.spelling.length >= 6) return;
      const hits = phrase(v.q, sOpts);
      if(hits.length) res.spelling.push({ q: v.q, label: v.label, hits });
    });
    sandhiVariants(query).forEach(v => {
      if(res.sandhi.length >= 5) return;
      const hits = phrase(v.q, sOpts);
      if(hits.length) res.sandhi.push({ q: v.q, label: v.label, hits });
    });
    const vf = vibhaktiForms(query);
    if(vf){
      res.stem = vf.kind;
      vf.forms.forEach(f => {
        if(res.vibhakti.length >= 8) return;
        const hits = phrase(f, sOpts);
        if(hits.length) res.vibhakti.push({ q: f, label: f, hits });
      });
    }
    return res;
  }

  window.VVSearch = { run, phrase, snippet, norm, FIELD_LABEL, buildIndex,
                      clear(){ cache.mula = null; cache.full = null; } };
})();

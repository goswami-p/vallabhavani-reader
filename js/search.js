/* Universal search across every loaded book (mula + anuvad, optionally the tikas).
   Devanagari-tolerant: anusvara vs nasal+virama, visarga, avagraha, nukta,
   accents, dandas, digits and spaces are all folded away before matching, so
   "जनो जातु" finds "न वै जनो जातु कथञ्चनाव्रजेन्" whatever the spelling. */
(function(){
  const CONS = /[\u0915-\u0939\u0958-\u095F\u0979-\u097F]/;
  const DROP = /[\s।॥|.,;:'"“”‘’\-–—()\[\]{}*_`~!?<>\/\\@#$%^&+=०-९0-9]/;
  const NASAL = 'ङञणनम';

  // normalized string + map from each normalized char back to its source index
  function normMap(src){
    const s = (src || '').normalize('NFC');
    const out = [], map = [];
    for(let i = 0; i < s.length; i++){
      const c = s[i], cc = s.charCodeAt(i);
      if(cc === 0x200C || cc === 0x200D || (cc >= 0x0951 && cc <= 0x0954) ||
         cc === 0x093C || cc === 0x093D || cc === 0x0903) continue;      // zw, accents, nukta, avagraha, visarga
      if(NASAL.indexOf(c) >= 0 && s[i+1] === '\u094D' && CONS.test(s[i+2] || '')){
        out.push('\u0902'); map.push(i); i++; continue;                   // ञ्च -> ंच
      }
      if(DROP.test(c)) continue;
      out.push(c.toLowerCase()); map.push(i);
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
        ch.data.verses.forEach(v => {
          partsOf(v, withTikas).forEach(([field, text]) => {
            const nm = normMap(text);
            if(!nm.n) return;
            entries.push({ bookId: book.id, label: ch.label, href: ch.href, num: v.num,
                           field, text, n: nm.n, map: nm.map });
          });
        });
      });
    });
    cache[key] = entries;
    return entries;
  }

  function snippet(e, at, len){
    const s = e.map[at], end = e.map[Math.min(at + len, e.map.length) - 1] + 1;
    const from = Math.max(0, s - 60), to = Math.min(e.text.length, end + 90);
    const esc = t => t.replace(/[&<>]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
    return (from ? '…' : '') + esc(e.text.slice(from, s)) + '<mark>' + esc(e.text.slice(s, end)) +
           '</mark>' + esc(e.text.slice(end, to)) + (to < e.text.length ? '…' : '');
  }

  function search(query, withTikas, limit){
    limit = limit || 60;
    const q = norm(query);
    if(q.length < 2) return { hits: [], partial: false, words: [] };
    const entries = buildIndex(withTikas);
    const hits = [];
    for(let i = 0; i < entries.length && hits.length < limit; i++){
      const at = entries[i].n.indexOf(q);
      if(at >= 0) hits.push({ e: entries[i], at, len: q.length, score: 100 });
    }
    if(hits.length) return { hits, partial: false, words: [] };

    // nothing matched the whole phrase: fall back to the words of the query
    const words = query.split(/\s+/).map(norm).filter(w => w.length >= 3);
    if(!words.length) return { hits: [], partial: false, words: [] };
    const found = [];
    for(let i = 0; i < entries.length; i++){
      const e = entries[i];
      let hitCount = 0, best = -1, bestLen = 0;
      for(const w of words){
        const at = e.n.indexOf(w);
        if(at >= 0){ hitCount++; if(best < 0 || w.length > bestLen){ best = at; bestLen = w.length; } }
      }
      if(hitCount) found.push({ e, at: best, len: bestLen, score: hitCount });
    }
    found.sort((a, b) => b.score - a.score || b.len - a.len);
    return { hits: found.slice(0, limit), partial: true, words };
  }

  window.VVSearch = { search, snippet, norm, FIELD_LABEL,
                      clear(){ cache.mula = null; cache.full = null; } };
})();

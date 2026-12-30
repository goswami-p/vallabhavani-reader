/* VallabhaVani — unified reader engine.
   One continuous reading surface per scope (a skandh, or a whole book).
   Opening a specific chapter just starts you there — scrolling (vertical)
   or paging (horizontal) flows on into the next chapter automatically,
   same as Kotatsu's auto chapter-advance.

   Two independent axes:
   - readingMode: vertical (continuous scroll) | horizontal (real paginated book pages)
   - contentMode: default (mula+anuvad cards) | tika (+ selected commentaries) | flow (translation-only, story-style)
   Horizontal/book mode always renders as flowing text (never fixed 1-verse-per-page
   cards) so page boundaries are real and adapt to how much content is on screen. */

const CONTENT_MODES = [
  { key: 'default', label: 'मूल + अनुवाद', sub: 'Default' },
  { key: 'tika', label: 'टीका मोड', sub: 'चुनी हुई टीकाएँ भी दिखेंगी' },
  { key: 'flow', label: 'प्रवाह मोड', sub: 'केवल अनुवाद — कथा की तरह पढ़ें' }
];

const CONTENT_MODE_ICONS = { default: '', tika: ICON_TIKA, flow: ICON_FLOW };

// Shared by renderReader()'s syncHashToPosition — see the comment there for
// why this must live at module scope instead of being local to one call.
let hashSyncTimer = null;
function cancelReaderHashSync(){ clearTimeout(hashSyncTimer); hashSyncTimer = null; }

/* ---------------- Card rendering (vertical + default/tika) ---------------- */
/* Shloka pādas: one line each, never wrapped; fitShlokas() shrinks a line's
   font only when it would overflow, so the reader's font-size slider still
   applies everywhere else (and to shlokas up to the width limit). */
function saLines(sa){ return sa.split('\n').filter(l => !l.startsWith('¶')).map(l => `<span class="sa-line">${l}</span>`).join(" "); }
function saBoxHtml(sa, boxCls){
  if(sa.indexOf('¶') < 0) return `<div class="${boxCls}"><p>${saLines(sa)}</p></div>`;
  const groups = []; let cur = null;
  sa.split('\n').forEach(l => { const pr = l.startsWith('¶'); if(!cur || cur.pr !== pr){ cur = { pr, lines: [] }; groups.push(cur); } cur.lines.push(pr ? l.slice(1) : l); });
  return groups.map(g => g.pr ? `<div class="karika-prose verse-block lang-sa"><p>${g.lines.join(' ')}</p></div>` : `<div class="${boxCls}"><p>${saLines(g.lines.join('\n'))}</p></div>`).join('');
}
function karikaHtml(k){
  if(!k) return '';
  const groups = []; let cur = null;
  k.split('\n').forEach(l => {
    const prose = l.startsWith('¶');
    if(!cur || cur.prose !== prose){ cur = { prose, lines: [] }; groups.push(cur); }
    cur.lines.push(prose ? l.slice(1) : l);
  });
  let first = true;
  return groups.map(g => {
    if(g.prose) return `<div class="karika-prose verse-block lang-sa"><p>${g.lines.join(' ')}</p></div>`;
    const lab = first ? '<div class="karika-label">कारिका</div>' : ''; first = false;
    return `<div class="karika-box">${lab}<p>${saLines(g.lines.join('\n'))}</p></div>`;
  }).join('');
}
function fitShlokas(root){
  const boxes = new Map();
  (root || document).querySelectorAll('.sa-line').forEach(el => {
    el.style.fontSize = ''; el.style.whiteSpace = '';
    const box = el.parentElement; if(!box) return;
    if(!boxes.has(box)) boxes.set(box, []); boxes.get(box).push(el);
  });
  boxes.forEach((els, box) => {
    const cs = getComputedStyle(box);
    const avail = box.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    if(!(avail > 0)) return;
    let r = 1; els.forEach(el => { if(el.scrollWidth > avail) r = Math.min(r, avail / el.scrollWidth * 0.97); });
    if(r >= 1) return;
    const k = Math.max(r, 0.8), fs = parseFloat(getComputedStyle(els[0]).fontSize) * k;
    els.forEach(el => { el.style.fontSize = fs + 'px'; if(el.scrollWidth > avail) el.style.whiteSpace = 'normal'; });
  });
}
(function(){
  let t = null;
  const run = () => { clearTimeout(t); t = setTimeout(() => fitShlokas(document), 60); };
  new MutationObserver(muts => { if(muts.some(m => m.addedNodes.length)) run(); })
    .observe(document.documentElement, { childList: true, subtree: true });
  window.addEventListener('resize', run);
  if(document.fonts && document.fonts.ready) document.fonts.ready.then(run);
})();

function verseCardHtml(v, meta){
  const langs = settings.langs;
  const blocks = [];
  if(v.speaker){
    const sp = (langs.sa && v.speaker.sa) || (langs.hi && v.speaker.hi) || v.speaker.hi || v.speaker.en;
    if(sp) blocks.push(`<div class="v-speaker">${sp}</div>`);
  }
  if(langs.sa && v.sa) blocks.push(saBoxHtml(v.sa, 'verse-block lang-sa shloka-box'));
  if(langs.hi && v.hi) blocks.push(`<div class="verse-block lang-hi"><p>${v.hi.replace(/\n/g,'<br>')}</p></div>`);
  if(langs.en && v.en) blocks.push(`<div class="verse-block lang-en"><p>${v.en.replace(/\n/g,'<br>')}</p></div>`);

  const isAdmin = window.vvIsAdmin && vvIsAdmin();
  // Karikas are Subodhini's own verses: cream box inside the first shown tika (never the mula box).
  const karikaBox = karikaHtml(v.karika);
  const shownTikas = (settings.contentMode === 'tika' && v.tikas) ? tikaDefs().filter(t => t.available && settings.tikas[t.key] && v.tikas[t.key]) : [];
  let karikaPending = karikaBox;
  if(v.karika && !shownTikas.length){ blocks.push(karikaBox); karikaPending = ''; }
  // nothing of its own to show (a karika card whose box went into the tika below): no empty box
  const emptyCard = !blocks.length && (v.noNum || !v.num);
  let html = emptyCard ? '' : `
    <div class="verse-card${v.karika ? ' karika-only' : ''}" data-vkey="${meta.chapterKey}-${v.num}" data-chkey="${meta.chapterKey}">
      ${v.noNum ? '' : `<div class="v-num">${meta.chapterLabel ? meta.chapterLabel + ' · ' : ''}श्लोक ${v.num}</div>`}
      ${blocks.join('')}
      <div class="card-actions">
        <button data-copy-v="${meta.chapterKey}-${v.num}" title="Copy">${ICON_COPY}</button>
        ${meta.bookId === 'reformat' ? '' : `<button data-share-v="${meta.chapterKey}-${v.num}" title="Share">${ICON_SHARE}</button>`}
        ${isAdmin ? `<button class="edit-btn" data-edit-v="${meta.chapterKey}-${v.num}" data-book-id="${meta.bookId||''}" title="Edit">${ICON_EDIT}</button>` : (meta.bookId === 'reformat' ? '' : `<button class="edit-btn" data-edit-v="${meta.chapterKey}-${v.num}" data-book-id="${meta.bookId||''}" title="सुझाव दें">${ICON_EDIT}</button>`)}
      </div>
    </div>`;

  if(settings.contentMode === 'tika' && v.tikas){
    tikaDefs().filter(t => t.available && settings.tikas[t.key]).forEach(t => {
      const txt = v.tikas[t.key];
      if(!txt) return;
      // wrapArtifact fields (dense Sanskrit tikas): the embedded \n is just
      // the source's old fixed-width wrap, not a real break — flow it as a
      // space so the reading font-size can reflow it naturally, same as the
      // hi/anuvad field already does. Non-wrapArtifact fields (atHindiVyakhya)
      // keep their real <br> paragraph breaks untouched.
      const tikaHtml = t.wrapArtifact ? txt.replace(/\n/g, ' ') : txt.replace(/\n/g, '<br>');
      html += `
        <div class="tika-card" data-vkey="${meta.chapterKey}-${v.num}-${t.key}" data-chkey="${meta.chapterKey}">
          <div class="tika-title">${ICON_TIKA} ${t.label} <span style="font-weight:400;color:var(--ink-soft)">· ${t.sub}</span></div>
          ${karikaPending}<div class="verse-block lang-sa"><p>${tikaHtml}</p></div>
          <div class="card-actions">
            <button data-copy-tika="${meta.chapterKey}-${v.num}-${t.key}" title="Copy">${ICON_COPY}</button>
            <button data-share-tika="${meta.chapterKey}-${v.num}-${t.key}" title="Share">${ICON_SHARE}</button>
          </div>
        </div>`;
      karikaPending = '';
    });
  }
  return html;
}

function wireVerseCardActions(app, verseIndex, bookId){
  app.querySelectorAll('[data-copy-v]').forEach(btn => {
    btn.onclick = () => { const v = verseIndex[btn.dataset.copyV]; if(v) copyText(verseAsText(v, settings.langs)); };
  });
  app.querySelectorAll('[data-share-v]').forEach(btn => {
    btn.onclick = () => {
      const v = verseIndex[btn.dataset.shareV];
      if(!v) return;
      const idx = btn.dataset.shareV.lastIndexOf('-');
      const chKey = btn.dataset.shareV.slice(0, idx);
      // Just the link — no verse text — so the share sheet/receiving app
      // doesn't bury the URL inside a pasted paragraph of shloka text.
      shareLink(absoluteUrl(hashForVerse(bookId, chKey, v.num)), verseRefLabel(BOOKS[bookId], chKey, v.num));
    };
  });
  app.querySelectorAll('[data-copy-tika]').forEach(btn => {
    btn.onclick = () => {
      const [chKey, vnum, tKey] = btn.dataset.copyTika.split('-').length === 3 ? btn.dataset.copyTika.split('-') : parseTikaKey(btn.dataset.copyTika);
      const v = verseIndex[`${chKey}-${vnum}`];
      const t = TIKA_DEFS.find(x => x.key === tKey);
      if(v && t && v.tikas && v.tikas[tKey]) copyText(`${t.label} — श्लोक ${vnum}\n\n${v.tikas[tKey]}`);
    };
  });
  app.querySelectorAll('[data-share-tika]').forEach(btn => {
    btn.onclick = () => {
      const [chKey, vnum, tKey] = parseTikaKey(btn.dataset.shareTika);
      const v = verseIndex[`${chKey}-${vnum}`];
      const t = TIKA_DEFS.find(x => x.key === tKey);
      if(v && t && v.tikas && v.tikas[tKey]) shareText(`${t.label} — श्लोक ${vnum}\n\n${v.tikas[tKey]}`, t.label);
    };
  });
  app.querySelectorAll('[data-edit-v]').forEach(btn => {
    btn.onclick = () => {
      const key = btn.dataset.editV;
      const idx = key.lastIndexOf('-');
      const chKey = key.slice(0, idx), vnum = key.slice(idx + 1);
      const v = verseIndex[key];
      if(v) openVerseEditSheet(v, { chapterKey: chKey, verseNum: vnum, bookId: btn.dataset.bookId });
    };
  });
}

/* ---------------- Admin verse-edit sheet ---------------- */
function openVerseEditSheet(v, meta, selText){
  const asAdmin = !!(window.vvIsAdmin && vvIsAdmin());   // everyone else sends a suggestion for the admin to approve
  const editableTikas = tikaDefs().filter(t => t.available);
  const overlay = document.createElement('div');
  overlay.className = 'sheet-overlay';
  overlay.innerHTML = `
    <div class="sheet verse-edit-sheet">
      <button class="close-x">${ICON_CLOSE}</button>
      <h2>${ICON_EDIT} श्लोक ${meta.verseNum} — ${asAdmin ? 'एडिट करें' : 'सुझाव दें'}</h2>
      ${asAdmin ? '' : '<input type="text" id="edit-name" maxlength="60" placeholder="आपका नाम (वैकल्पिक)" style="width:100%;padding:.55rem .7rem;border-radius:10px;border:1px solid var(--card-border);background:var(--card-bg);color:var(--ink);margin-bottom:.6rem">'}

      <label>संस्कृत (मूल)</label>
      <textarea id="edit-sa">${escapeHtml(v.sa || '')}</textarea>

      <label>हिन्दी अनुवाद</label>
      <textarea id="edit-hi">${escapeHtml(v.hi || '')}</textarea>

      <label>English</label>
      <textarea id="edit-en">${escapeHtml(v.en || '')}</textarea>

      ${editableTikas.map(t => `
        <label>${t.label} <span style="font-weight:400">(${t.sub})</span></label>
        <textarea id="edit-tika-${t.key}">${escapeHtml((v.tikas && v.tikas[t.key]) || '')}</textarea>
      `).join('')}

      <div class="edit-actions">
        <button class="cancel-btn" id="edit-cancel">रद्द करें</button>
        <button class="save-btn" id="edit-save">${asAdmin ? 'सेव करें' : 'सुझाव भेजें'}</button>
      </div>
      <div class="edit-status" id="edit-status"></div>
    </div>
  `;
  document.body.appendChild(overlay);
  overlay.addEventListener('click', (e) => { if(e.target === overlay) overlay.remove(); });
  overlay.querySelector('.close-x').onclick = () => overlay.remove();
  overlay.querySelector('#edit-cancel').onclick = () => overlay.remove();
  if(selText){
    // word-level edit: land on the field that holds the selected text, with that text already selected
    const norm = (x) => x.replace(/\s+/g, ' ');
    const want = norm(selText).trim();
    for(const ta of overlay.querySelectorAll('textarea')){
      let i = ta.value.indexOf(selText);
      let len = selText.length;
      if(i < 0){
        // the page shows line breaks as spaces; compare with whitespace collapsed
        const flat = norm(ta.value), j = flat.indexOf(want);
        if(j >= 0 && flat.length === ta.value.length){ i = j; len = want.length; }
      }
      if(i >= 0){ ta.focus(); ta.setSelectionRange(i, i + len); const lh = parseFloat(getComputedStyle(ta).lineHeight) || 24; ta.scrollTop = Math.max(0, (ta.value.slice(0, i).split('\n').length - 2) * lh); break; }
    }
  }

  overlay.querySelector('#edit-save').onclick = () => {
    const saveBtn = overlay.querySelector('#edit-save');
    const statusEl = overlay.querySelector('#edit-status');
    saveBtn.disabled = true; saveBtn.textContent = 'सेव हो रहा है…';

    const newSa = overlay.querySelector('#edit-sa').value;
    const newHi = overlay.querySelector('#edit-hi').value;
    const newEn = overlay.querySelector('#edit-en').value;
    const newTikas = {};
    editableTikas.forEach(t => { newTikas[t.key] = overlay.querySelector(`#edit-tika-${t.key}`).value; });

    if(!asAdmin){
      // suggestion: send only what actually changed
      const sg = {};
      if(newSa !== (v.sa || '')) sg.sa = newSa;
      if(newHi !== (v.hi || '')) sg.hi = newHi;
      if(newEn !== (v.en || '')) sg.en = newEn;
      const tk = {};
      editableTikas.forEach(t => { if(newTikas[t.key] !== ((v.tikas && v.tikas[t.key]) || '')) tk[t.key] = newTikas[t.key]; });
      if(Object.keys(tk).length) sg.tikas = tk;
      if(!Object.keys(sg).length){
        saveBtn.disabled = false; saveBtn.textContent = 'सुझाव भेजें';
        statusEl.textContent = 'कोई बदलाव नहीं किया';
        return;
      }
      const nameEl = overlay.querySelector('#edit-name');
      vvSubmitSuggestion(meta.bookId, meta.chapterKey, meta.verseNum, sg, nameEl ? nameEl.value : '', (err) => {
        if(err){
          saveBtn.disabled = false; saveBtn.textContent = 'सुझाव भेजें';
          statusEl.textContent = 'त्रुटि / Error: ' + err;
          return;
        }
        statusEl.textContent = 'सुझाव भेज दिया ✓ — धन्यवाद';
        setTimeout(() => overlay.remove(), 900);
      });
      return;
    }

    const fields = { sa: newSa, hi: newHi, en: newEn, tikas: newTikas };
    vvSaveVerseEdit(meta.bookId, meta.chapterKey, meta.verseNum, fields, (err) => {
      if(err){
        saveBtn.disabled = false; saveBtn.textContent = 'सेव करें';
        statusEl.textContent = 'त्रुटि / Error: ' + err;
        return;
      }
      // Update the in-memory verse straight away so it shows correctly
      // without waiting on a fresh Firestore fetch.
      v.sa = newSa; v.hi = newHi; v.en = newEn;
      if(!v.tikas) v.tikas = {};
      Object.keys(newTikas).forEach(k => { v.tikas[k] = newTikas[k]; });
      statusEl.textContent = 'सेव हो गया ✓';
      setTimeout(() => { overlay.remove(); if(window.__vvRenderReader) window.__vvRenderReader(); }, 500);
    });
  };
}
/* ---------------- Select a word -> Edit / Suggest (all reading modes) ----------------
   Phone: select text, a small button appears under it. PC: select text, right-click.
   Admin gets "एडिट", everyone else "सुझाव". Opens the verse edit sheet with the selected text selected. */
let selEditCtx = null;
(function installSelectionEdit(){
  if(window.__vvSelEditInstalled) return; window.__vvSelEditInstalled = true;
  let pop = null, timer = null;
  const hide = () => { if(pop){ pop.remove(); pop = null; } };
  function readSelection(){
    if(!selEditCtx) return null;
    const sel = window.getSelection();
    if(!sel || sel.isCollapsed || !sel.rangeCount) return null;
    const text = sel.toString();
    if(!text.trim()) return null;
    const n = sel.anchorNode && (sel.anchorNode.nodeType === 1 ? sel.anchorNode : sel.anchorNode.parentElement);
    const el = n && n.closest && n.closest('.flow-p[data-chkey][data-vnum], .verse-card[data-vkey], .tika-card[data-vkey]');
    if(!el || !selEditCtx.root.contains(el)) return null;
    const chKey = el.dataset.chkey;
    const vnum = el.dataset.vnum !== undefined ? el.dataset.vnum : el.dataset.vkey.slice(chKey.length + 1).split('-')[0];
    const v = selEditCtx.verseIndex[`${chKey}-${vnum}`];
    if(!v) return null;
    return { text, v, chKey, vnum, rect: sel.getRangeAt(0).getBoundingClientRect() };
  }
  function show(info, x, y){
    hide();
    const asAdmin = !!(window.vvIsAdmin && vvIsAdmin());
    pop = document.createElement('button');
    pop.className = 'sel-edit-pop';
    pop.innerHTML = `${ICON_EDIT} ${asAdmin ? 'एडिट' : 'सुझाव'}`;
    pop.style.cssText = `position:fixed;z-index:200;left:${Math.max(8, Math.min(x, window.innerWidth - 110))}px;top:${Math.max(8, Math.min(y, window.innerHeight - 52))}px;display:flex;align-items:center;gap:.4rem;padding:.55rem .9rem;border:none;border-bottom:3px solid #b8561a;border-radius:999px;background:#f28c38;color:#1d1a17;font-weight:700;font-size:.9rem`;
    const keep = (e) => e.preventDefault();      // don't lose the selection when tapping the button
    let fired = false;
    const go = (e) => {
      e.preventDefault();
      if(fired) return; fired = true;
      const cur = readSelection() || info;
      hide();
      openVerseEditSheet(cur.v, { chapterKey: cur.chKey, verseNum: cur.vnum, bookId: selEditCtx.bookId }, cur.text);
    };
    pop.addEventListener('mousedown', keep);
    pop.addEventListener('touchstart', keep, { passive: false });
    // preventDefault on touchstart stops the phone from sending a click, so a tap is handled on touchend
    pop.addEventListener('touchend', go, { passive: false });
    pop.addEventListener('click', go);
    document.body.appendChild(pop);
  }
  const touchy = () => (window.matchMedia && matchMedia('(pointer: coarse)').matches) || (navigator.maxTouchPoints || 0) > 0;
  const refresh = () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      if(!touchy()) return;                       // PC uses right-click
      const info = readSelection();
      if(!info){ hide(); return; }
      // below the selection, clear of the phone's own Copy bar; above it if there's no room below
      const below = info.rect.bottom + 44, above = info.rect.top - 60;
      show(info, info.rect.left, below > window.innerHeight - 60 && above > 8 ? above : below);
    }, 350);
  };
  document.addEventListener('selectionchange', refresh);
  document.addEventListener('touchend', refresh, { passive: true });   // some phones settle the selection only after the finger lifts
  document.addEventListener('contextmenu', (e) => {
    if(touchy() && !(e.pointerType === 'mouse')) { refresh(); return; }
    const info = readSelection();
    if(!info) return;
    e.preventDefault();
    show(info, e.clientX, e.clientY);
  });
  document.addEventListener('mousedown', (e) => { if(pop && !pop.contains(e.target)) hide(); });
  // scrolling / page-position hash updates must not kill the popup while the text is still selected
  const hideIfNoSel = () => { if(!readSelection()) hide(); };
  window.addEventListener('scroll', hideIfNoSel, { passive: true });
  window.addEventListener('hashchange', hideIfNoSel);
})();

/* ---------------- Admin: review edit suggestions ---------------- */
function openSuggestionsSheet(){
  const overlay = document.createElement('div');
  overlay.className = 'sheet-overlay';
  overlay.innerHTML = `
    <div class="sheet verse-edit-sheet">
      <button class="close-x">${ICON_CLOSE}</button>
      <h2>${ICON_EDIT} सुझाव</h2>
      <div id="sg-list"><p class="edit-status">लोड हो रहा है…</p></div>
    </div>`;
  document.body.appendChild(overlay);
  overlay.addEventListener('click', (e) => { if(e.target === overlay) overlay.remove(); });
  overlay.querySelector('.close-x').onclick = () => overlay.remove();
  const listEl = overlay.querySelector('#sg-list');
  const FIELD_LABELS = { sa: 'संस्कृत (मूल)', hi: 'हिन्दी अनुवाद', en: 'English' };
  const tikaLabel = (k) => { const t = tikaDefs().find(x => x.key === k); return t ? t.label : k; };
  const currentVerse = (sg) => {
    const ad = window.getAdhyayForOverride && getAdhyayForOverride(sg.bookId, sg.chapterKey);
    return ad ? ad.verses.find(x => String(x.num) === String(sg.verseNum)) : null;
  };
  function render(list){
    if(!list.length){ listEl.innerHTML = '<p class="edit-status">कोई सुझाव नहीं है</p>'; return; }
    listEl.innerHTML = list.map(sg => {
      const v = currentVerse(sg) || {};
      const rows = [];
      ['sa','hi','en'].forEach(k => { if(sg[k] !== undefined) rows.push([FIELD_LABELS[k], v[k] || '', sg[k]]); });
      Object.keys(sg.tikas || {}).forEach(k => rows.push([tikaLabel(k), (v.tikas && v.tikas[k]) || '', sg.tikas[k]]));
      const book = window.BOOKS && BOOKS[sg.bookId];
      return `<div class="sg-item" data-id="${sg.id}" style="border-top:1px dashed var(--card-border);padding:.8rem 0">
        <div style="font-size:.82rem;color:var(--ink-soft)">${escapeHtml((book && book.title && book.title.hi) || sg.bookId)} · ${escapeHtml(sg.chapterKey)} · श्लोक ${escapeHtml(sg.verseNum)}${sg.name ? ' · ' + escapeHtml(sg.name) : ''}</div>
        ${rows.map(r => `<label>${escapeHtml(r[0])}</label>
          <div style="font-size:.85rem;color:var(--ink-soft);white-space:pre-wrap">पुराना: ${escapeHtml(r[1])}</div>
          <div style="font-size:.92rem;white-space:pre-wrap;margin-top:.3rem">नया: ${escapeHtml(r[2])}</div>`).join('')}
        <div class="edit-actions"><button class="cancel-btn sg-no">अस्वीकार</button><button class="save-btn sg-yes">स्वीकार</button></div>
      </div>`;
    }).join('');
    listEl.querySelectorAll('.sg-item').forEach(item => {
      const sg = list.find(x => x.id === item.dataset.id);
      item.querySelector('.sg-no').onclick = () => vvDeleteSuggestion(sg.id, (err) => { if(!err){ list.splice(list.indexOf(sg), 1); render(list); } });
      item.querySelector('.sg-yes').onclick = () => {
        const fields = {};
        ['sa','hi','en'].forEach(k => { if(sg[k] !== undefined) fields[k] = sg[k]; });
        if(sg.tikas) fields.tikas = sg.tikas;
        vvSaveVerseEdit(sg.bookId, sg.chapterKey, sg.verseNum, fields, (err) => {
          if(err){ alert('त्रुटि / Error: ' + err); return; }
          const v = currentVerse(sg);
          if(v){
            ['sa','hi','en'].forEach(k => { if(fields[k] !== undefined) v[k] = fields[k]; });
            if(fields.tikas){ if(!v.tikas) v.tikas = {}; Object.keys(fields.tikas).forEach(k => { v.tikas[k] = fields.tikas[k]; }); }
          }
          vvDeleteSuggestion(sg.id, () => { list.splice(list.indexOf(sg), 1); render(list); if(window.__vvRenderReader) window.__vvRenderReader(); });
        });
      };
    });
  }
  vvLoadSuggestions((err, list) => { if(err){ listEl.innerHTML = `<p class="edit-status">त्रुटि / Error: ${escapeHtml(err)}</p>`; return; } render(list); });
}
function escapeHtml(s){
  return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}
function parseTikaKey(s){
  // chapterKey itself may contain hyphens/letters+digits (e.g. "s1a2" or "a1") — tika key and vnum are always the last two segments
  const parts = s.split('-');
  const tKey = parts.pop();
  const vnum = parts.pop();
  return [parts.join('-'), vnum, tKey];
}

/* ---------------- Flowing (non-card) verse rendering — used by flow mode and book/page mode ---------------- */
function verseFlowHtml(v, meta){
  const langs = settings.langs;
  const mode = settings.contentMode;
  const parts = [];
  // Arbitrary reformatted prose (v.noNum) has no natural "verse number" —
  // skip the sup-number badge entirely rather than showing a meaningless
  // श्लोक-style count; a page-number footer covers "where am I" instead.
  const vnumTag = v.noNum ? '' : `<sup class="flow-vnum">${meta.chapterLabel ? meta.chapterLabel + ' ' : ''}${v.num}</sup>`;

  if(mode === 'flow'){
    const txt = (langs.hi && v.hi) || v.hi || (langs.en && v.en) || v.en || '';
    parts.push(vnumTag ? `${vnumTag} ${txt}` : txt);
  } else {
    // uvāca line, then the shlok on its own centered line (pādas separated
    // by <br>, from the \n already in v.sa) — same layout as the card
    // mode's .v-speaker/.verse-block.lang-sa. .flow-speaker/.flow-sa are
    // block-level (div, not span/em) so they land on their own line here;
    // the anuvad below continues as ordinary inline flowing text.
    if(v.speaker){
      const sp = (langs.sa && v.speaker.sa) || (langs.hi && v.speaker.hi) || v.speaker.hi || v.speaker.en;
      if(sp) parts.push(`<div class="flow-speaker">${sp}</div>`);
    }
    if(langs.sa && v.sa) parts.push(v.sa.indexOf('¶') < 0 ? `<div class="flow-sa shloka-box">${vnumTag}${saLines(v.sa)}</div>` : vnumTag + saBoxHtml(v.sa, 'flow-sa shloka-box'));
    else if(vnumTag) parts.push(`<div class="flow-sa">${vnumTag}</div>`);
    if(langs.hi && v.hi) parts.push(`<span class="flow-hi">${v.hi}</span> `);
    if(langs.en && v.en) parts.push(`<span class="flow-en">${v.en}</span> `);
    if(v.karika) parts.push(karikaHtml(v.karika));
    if(mode === 'tika' && v.tikas){
      tikaDefs().filter(t => t.available && settings.tikas[t.key]).forEach(t => {
        const txt = v.tikas[t.key];
        if(txt) parts.push(`<span class="flow-tika"><b class="flow-tika-label">${ICON_TIKA} ${t.label}:</b> ${txt.replace(/\n/g,' ')}</span> `);
      });
    }
  }
  return `<div class="flow-p" data-chkey="${meta.chapterKey}" data-vnum="${v.num}">${parts.join('')}</div>`;
}

function buildFlowHtml(chapters){
  let html = '';
  chapters.forEach(ch => {
    html += `<h2 class="chapter-break" data-chkey="${ch.key}">${ch.label}</h2>`;
    ch.data.verses.forEach(v => { html += verseFlowHtml(v, { chapterKey: ch.key, chapterLabel: '' }); });
  });
  return html;
}

/* ---------------- Paginated mode: fixed page boundaries ----------------
   A page's boundary is decided once, from a reference font size — not
   recalculated every time the reader picks a bigger/smaller reading font.
   If a page's content overflows the viewport at the reader's actual font
   size, they just scroll within that page normally (like scrolling a
   single long post); only once they reach the page's real, pre-decided
   end do they get a page turn. This mirrors how a real PDF/EPUB reflow
   engine keeps page breaks tied to content, not to whatever happens to
   fit on screen at the moment. */
const PAGINATION_REF = {
  fontSize: 1.15, lineHeight: 1.95, lineCh: 30,
  // Fixed, device-independent page height — NOT window.innerHeight. A page
  // boundary must not depend on how tall this particular phone's screen is;
  // it should be the same whether read on a small or large device, the way
  // a real book/PDF page's boundary doesn't move when you switch devices.
  // Deliberately bigger than one typical phone screen so a page reads as a
  // real chunk of the book, not "whatever fits the display right now" —
  // reaching a page's actual end should usually take a bit of scrolling.
  pageHeight: 1600
};

function buildPageBlocks(chapters){
  const blocks = [];
  chapters.forEach(ch => {
    blocks.push({ chKey: ch.key, vnum: null, html: `<h2 class="chapter-break" data-chkey="${ch.key}">${ch.label}</h2>` });
    ch.data.verses.forEach(v => {
      blocks.push({ chKey: ch.key, vnum: v.num, html: verseFlowHtml(v, { chapterKey: ch.key, chapterLabel: '' }) });
    });
  });
  return blocks;
}

function computePages(blocks, containerWidth, containerHeight){
  const measure = document.createElement('div');
  measure.className = 'page-content';
  measure.style.cssText = `position:absolute; left:-9999px; top:0; width:${containerWidth}px; visibility:hidden;`;
  measure.style.setProperty('--font-size', PAGINATION_REF.fontSize + 'rem');
  measure.style.setProperty('--line-height', PAGINATION_REF.lineHeight);
  measure.style.setProperty('--line-ch', PAGINATION_REF.lineCh + 'ch');
  document.body.appendChild(measure);

  const els = blocks.map(b => {
    const wrap = document.createElement('div');
    wrap.innerHTML = b.html;
    const el = wrap.firstElementChild;
    measure.appendChild(el);
    return el;
  });

  const pages = [];
  let pageStart = 0;
  let pageStartTop = els.length ? els[0].offsetTop : 0;
  for(let i = 0; i < els.length; i++){
    const bottom = els[i].offsetTop + els[i].offsetHeight - pageStartTop;
    if(bottom > containerHeight && i > pageStart){
      pages.push({ start: pageStart, end: i });
      pageStart = i;
      pageStartTop = els[i].offsetTop;
    }
  }
  pages.push({ start: pageStart, end: els.length || 0 });

  document.body.removeChild(measure);
  return pages;
}

/* ---- Unified reader: a scope (skandh or whole book), optionally starting at one chapter (and one verse within it) ---- */
function renderReader(app, book, skandhNum, startChapterKey, startVerseNum){
  if(window.VVListen) VVListen.detach();   // kill any running Listen playback from the previous reader instance
  const allChapters = buildScope(book.id, skandhNum);
  const nonEmpty = allChapters.filter(c => c.data && c.data.verses && c.data.verses.length);
  // Heavy books (Bhagavata with Subodhini tikas): render ONE adhyay at a time,
  // otherwise the whole skandh's commentary hangs mobile browsers.
  // Tika mode shows one chapter at a time because tikas are heavy. A book with no tika text
  // at all (e.g. the vada section) has nothing to be heavy, so it keeps scrolling through all chapters.
  const bookHasTikas = () => nonEmpty.some(c => c.data.verses.some(v => v.tikas && Object.keys(v.tikas).length));
  const singleMode = !!book.singleChapterRender || (settings.contentMode === 'tika' && bookHasTikas());
  const firstKey = startChapterKey && nonEmpty.find(c => c.key === startChapterKey) ? startChapterKey : (nonEmpty[0] && nonEmpty[0].key);
  const chapters = singleMode ? nonEmpty.filter(c => c.key === firstKey) : nonEmpty;
  const navList = singleMode ? nonEmpty : chapters;
  const scopeLabel = skandhNum ? book.skandhTitles.hi[skandhNum-1] : book.title.hi;
  const backHref = skandhNum ? `#/book/${book.id}/skandh/${skandhNum}` : `#/book/${book.id}`;

  let startKey = startChapterKey && chapters.find(c => c.key === startChapterKey) ? startChapterKey : (chapters[0] && chapters[0].key);
  if(startChapterKey && startKey !== startChapterKey){
    toast('यह अध्याय अभी खाली है — उपलब्ध सामग्री दिखा रहे हैं / This chapter is empty — showing available content');
  }

  app.innerHTML = `
    <div class="topbar">
      <button class="back-btn" id="btn-back">${ICON_CHEVRON_LEFT}</button>
      <h1 id="reader-title">${scopeLabel}</h1>
      <button class="icon-btn" id="btn-copy-all" title="Copy chapter">${ICON_COPY}</button>
      <button class="icon-btn" id="btn-share-all" title="Share chapter">${ICON_SHARE}</button>
      <button class="icon-btn" id="btn-listen" title="सुनें">${ICON_HEADPHONES}</button>
      <button class="icon-btn" id="btn-bookmark" title="Bookmark">${ICON_BOOKMARK}</button>
      <button class="icon-btn" id="btn-search" title="Find in page">${ICON_SEARCH}</button>
    </div>
    <div id="reader-root"></div>
  `;

  const titleEl = app.querySelector('#reader-title');
  // Must pop the real history stack (like the grid views' back button does),
  // NOT push a fresh forward entry — pushing here while the grid view's own
  // back button pops meant the two ping-ponged forever instead of ever
  // reaching the page before the grid (see CLAUDE.md-adjacent lessons doc).
  app.querySelector('#btn-back').onclick = () => navigate(backHref);
  app.querySelector('#btn-search').onclick = () => openFindInPage(app, book, chapters, (chKey, vnum) => {
    const ch = chapters.find(c => c.key === chKey);
    const idx = ch ? ch.data.verses.findIndex(v => v.num === vnum) : -1;
    if(idx >= 0) jumpTo(chKey, idx, 'smooth');
  }, () => currentKey);

  let currentKey = startKey;
  function currentChapter(){ return chapters.find(c => c.key === currentKey); }
  function setCurrentChapter(key){
    if(!key || key === currentKey) return;
    currentKey = key;
    const ch = currentChapter();
    if(ch) titleEl.textContent = ch.label;
  }

  app.querySelector('#btn-bookmark').onclick = () => {
    const ch = currentChapter();
    if(!ch) return;
    const bmKey = skandhNum ? `${book.id}-s${skandhNum}-${ch.key}` : `${book.id}-${ch.key}`;
    saveBookmark({ key: bmKey, label: ch.label, href: ch.href });
  };
  app.querySelector('#btn-copy-all').onclick = () => {
    const ch = currentChapter();
    if(ch) copyText(chapterAsText(ch.data.title, ch.data.verses, settings.langs));
  };
  app.querySelector('#btn-share-all').onclick = () => {
    const ch = currentChapter();
    if(ch) shareLink(absoluteUrl(hashForChapter(book.id, ch.key)), ch.label);
  };

  const root = document.getElementById('reader-root');

  if(!chapters.length){
    root.innerHTML = `<div class="empty-note">अभी तक कोई सामग्री उपलब्ध नहीं है।<br>No content available yet in this section.</div>`;
    app.querySelector('#btn-copy-all').style.display = 'none';
    app.querySelector('#btn-share-all').style.display = 'none';
    app.querySelector('#btn-bookmark').style.display = 'none';
    return;
  }
  titleEl.textContent = currentChapter().label;

  let startVerseIdx = 0;
  if(startVerseNum != null){
    const idx = currentChapter().data.verses.findIndex(v => v.num === startVerseNum);
    if(idx >= 0) startVerseIdx = idx;
  }

  const verseIndex = {};
  chapters.forEach(ch => ch.data.verses.forEach(v => verseIndex[`${ch.key}-${v.num}`] = v));

  const showVScroll = settings.readingMode === 'scroll' || (settings.readingMode === 'paginated' && settings.paginatedVertical);
  root.innerHTML = `
    <div id="reader-content"></div>
    ${showVScroll ? `
    <button class="prev-verse-fab" id="prevVerseFab" title="पिछला श्लोक — टैप करें">${ICON_CHEVRON_DOWN}</button>
    <button class="next-verse-fab" id="nextVerseFab" title="अगला श्लोक — टैप करें">
      <span class="nv-arrow">${ICON_CHEVRON_DOWN}</span>
      <span class="nv-ref" id="nvRef">…</span>
    </button>
    <div class="vscroll-track" id="vscrollTrack">
      <div class="vscroll-label" id="vscrollLabel"></div>
      <div class="vscroll-thumb" id="vscrollThumb"></div>
    </div>` : ''}
    <div class="scrub-bar" id="scrubBar">
      <button class="nav-btn" id="prevChBtn" title="Previous chapter">${ICON_PREV_TRACK}</button>
      <div class="scrub-track-wrap">
        <div class="scrub-label" id="scrubLabel">1</div>
        <input type="range" class="scrub-range" id="scrubRange" min="0" max="0" value="0" step="1">
        <div class="scrub-dots" id="scrubDots"></div>
      </div>
      <button class="nav-btn" id="nextChBtn" title="Next chapter">${ICON_NEXT_TRACK}</button>
      <button class="chlist-btn" id="chListBtn" title="Chapter list">${ICON_MENU}</button>
    </div>
  `;
  const content = document.getElementById('reader-content');
  const nextVerseFab = document.getElementById('nextVerseFab');
  const nvRef = document.getElementById('nvRef');
  const vscrollTrack = document.getElementById('vscrollTrack');
  const vscrollThumb = document.getElementById('vscrollThumb');
  const vscrollLabel = document.getElementById('vscrollLabel');

  // jumpTo(chKey, verseIdx, behavior) and an onScrollPosition callback get set by whichever branch runs below
  let jumpTo = () => {};
  let pager = null, feed = null;

  if(settings.readingMode === 'paginated'){
    const blocks = buildPageBlocks(chapters);
    // Boundary computation uses the fixed PAGINATION_REF.pageHeight (never
    // the live viewport) — see its comment. viewportH below is only the
    // visible *display window* size (how much of a page shows at once
    // before you scroll/swipe), a separate, purely-UI concern.
    const topbarH = (document.querySelector('.topbar') || {}).offsetHeight || 57;
    const scrubH = (document.getElementById('scrubBar') || {}).offsetHeight || 64;
    const viewportH = Math.max(200, window.innerHeight - topbarH - scrubH - 16);
    const pages = computePages(blocks, content.clientWidth, PAGINATION_REF.pageHeight);
    pager = { blocks, pages };
    // Arbitrary reformatted prose has no verse numbers to orient by (see
    // v.noNum above) — show a plain centered page number at the bottom of
    // each page instead. Added only to the LIVE page markup, after
    // computePages() has already decided the boundaries from `blocks`
    // directly — this can't affect pagination math either way.
    const showPageNum = chapters.some(c => c.data.verses.some(v => v.noNum));

    function pageIndexForVerse(chKey, vnum){
      const bi = blocks.findIndex(b => b.chKey === chKey && b.vnum === vnum);
      const pi = bi < 0 ? 0 : pages.findIndex(p => bi >= p.start && bi < p.end);
      return pi < 0 ? 0 : pi;
    }
    function pageHtml(pi){
      const p = pages[pi]; if(!p) return '';
      const body = blocks.slice(p.start, p.end).map(b => b.html).join('');
      return showPageNum ? body + `<div class="page-number">${pi + 1}</div>` : body;
    }
    function firstVerseOfPage(pi){
      const p = pages[pi]; if(!p) return null;
      for(let i = p.start; i < p.end; i++){ if(blocks[i].vnum != null) return blocks[i]; }
      return null;
    }

    let currentPage = 0;

    if(settings.paginatedVertical){
      /* ---- Paginated + vertical: pages stacked in one scrollable column.
         Each page gets a min-height of one screen so a short page still
         occupies a full slot (visible boundary) — scrolling past its
         bottom carries you straight into the next page's top, PocketBook
         "Vertical Scrolling ON" style. ---- */
      content.innerHTML = `<div class="page-stack" id="pageStack" style="--page-min-h:${viewportH}px">${
        pages.map((p, pi) => `<div class="page-slot" data-page="${pi}"><div class="page-content">${pageHtml(pi)}</div></div>`).join('')
      }</div>`;
      const stack = document.getElementById('pageStack');
      jumpTo = (chKey, verseIdx, behavior) => {
        const ch = chapters.find(c => c.key === chKey);
        const v = ch && ch.data.verses[verseIdx];
        if(!v) return;
        const pi = pageIndexForVerse(chKey, v.num);
        const slot = stack.querySelector(`.page-slot[data-page="${pi}"]`);
        if(slot) slot.scrollIntoView({ block: 'start', behavior: behavior || 'auto' });
        setCurrentChapter(chKey);
      };
      if(window.IntersectionObserver){
        const io = new IntersectionObserver((entries) => {
          entries.forEach(e => {
            if(e.isIntersecting){
              currentPage = parseInt(e.target.dataset.page, 10);
              const fv = firstVerseOfPage(currentPage);
              if(fv) onPositionChange(fv.chKey, fv.vnum);
            }
          });
        }, { rootMargin: '0px 0px -75% 0px', threshold: 0 });
        // Deferred to the next frame: observing immediately would report
        // whatever page-slot happens to sit at the pre-scroll scrollTop:0
        // position (this stack holds the WHOLE book) as "current," racing
        // with — and sometimes overwriting — the deliberate initial jumpTo()
        // scroll below. By the next frame that scroll has already landed.
        requestAnimationFrame(() => stack.querySelectorAll('.page-slot').forEach(s => io.observe(s)));
      }

    } else {
      /* ---- Paginated + horizontal: only the current page exists in the
         DOM; a left/right swipe swaps it for the next/previous page's
         content outright — no CSS multi-column reflow, so there's no
         rounding drift between a measured width and the rendered layout
         to land the viewport between two pages. ---- */
      content.innerHTML = `
        <div class="page-single-wrap" id="pageSingleWrap" style="height:${viewportH}px">
          <div class="page-single" id="pageSingle"></div>
          <div class="page-end-shadow" id="pageEndShadow"></div>
          <div class="book-tap-zone left" id="tapPrev"></div>
          <div class="book-tap-zone right" id="tapNext"></div>
        </div>`;
      const wrap = document.getElementById('pageSingleWrap');
      const singleEl = document.getElementById('pageSingle');
      const endShadow = document.getElementById('pageEndShadow');

      // No visible cue otherwise for "you've reached the bottom of this
      // page's content, swipe now" — darkens once scrolled (or already
      // short enough to start) at the page's true end.
      function updateEndShadow(){
        const atEnd = singleEl.scrollTop + singleEl.clientHeight >= singleEl.scrollHeight - 4;
        endShadow.classList.toggle('at-end', atEnd);
      }
      singleEl.addEventListener('scroll', updateEndShadow, { passive: true });

      function renderPage(pi){
        pi = Math.max(0, Math.min(pages.length - 1, pi));
        currentPage = pi;
        singleEl.scrollTop = 0;
        singleEl.innerHTML = `<div class="page-content">${pageHtml(pi)}</div>`;
        const fv = firstVerseOfPage(pi);
        if(fv){ setCurrentChapter(fv.chKey); onPositionChange(fv.chKey, fv.vnum); }
        updateEndShadow();
      }
      document.getElementById('tapPrev').onclick = () => renderPage(currentPage - 1);
      document.getElementById('tapNext').onclick = () => renderPage(currentPage + 1);

      let touchStartX = null, touchStartY = null;
      wrap.addEventListener('touchstart', (e) => {
        touchStartX = e.touches[0].clientX; touchStartY = e.touches[0].clientY;
      }, { passive: true });
      wrap.addEventListener('touchend', (e) => {
        if(touchStartX == null) return;
        const dx = e.changedTouches[0].clientX - touchStartX;
        const dy = e.changedTouches[0].clientY - touchStartY;
        touchStartX = null;
        if(Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5){
          if(dx < 0) renderPage(currentPage + 1); else renderPage(currentPage - 1);
        }
      }, { passive: true });

      jumpTo = (chKey, verseIdx, behavior) => {
        const ch = chapters.find(c => c.key === chKey);
        const v = ch && ch.data.verses[verseIdx];
        if(!v) return;
        renderPage(pageIndexForVerse(chKey, v.num));
      };
    }

  } else if(settings.contentMode === 'flow'){
    /* ---- Vertical + flow mode: continuous "read like a story" scroll, no cards ---- */
    content.innerHTML = `<div class="flow-feed" id="flowFeed">${buildFlowHtml(chapters)}</div>`;
    feed = document.getElementById('flowFeed');
    jumpTo = (chKey, verseIdx, behavior) => {
      const ch = chapters.find(c => c.key === chKey);
      const v = ch && ch.data.verses[verseIdx];
      if(!v) return;
      const p = feed.querySelector(`.flow-p[data-chkey="${chKey}"][data-vnum="${v.num}"]`);
      if(p) p.scrollIntoView({ block: 'start', behavior: behavior || 'auto' });
      setCurrentChapter(chKey);
    };
    const startP = feed.querySelector(`.flow-p[data-chkey="${startKey}"]`);
    if(startP) startP.scrollIntoView({ block: 'start' });
    if(window.IntersectionObserver){
      const io = new IntersectionObserver((entries) => {
        entries.forEach(e => { if(e.isIntersecting) onPositionChange(e.target.dataset.chkey, parseInt(e.target.dataset.vnum,10)); });
      }, { rootMargin: '0px 0px -75% 0px', threshold: 0 }); // scrollspy-style: "current" = topmost item that has crossed into the top 25% of the viewport. Plain 60%-visible-area threshold falsely flags multiple short verses as simultaneously "current" on tall phone screens.
      // Deferred to the next frame — see the page-stack observer above for why.
      requestAnimationFrame(() => feed.querySelectorAll('.flow-p').forEach(p => io.observe(p)));
    }

  } else {
    /* ---- Vertical + default/tika mode: card feed ---- */
    content.innerHTML = `<div class="verse-feed ${settings.pageDividers?'':'no-dividers'}" id="feed"></div>`;
    feed = document.getElementById('feed');
    let html = '';
    chapters.forEach(ch => {
      html += `<div class="chapter-break" data-chkey="${ch.key}">${ch.label}</div>`;
      ch.data.verses.forEach(v => { html += verseCardHtml(v, { chapterKey: ch.key, chapterLabel: '', bookId: book.id }); });
    });
    feed.innerHTML = html;
    jumpTo = (chKey, verseIdx, behavior) => {
      const ch = chapters.find(c => c.key === chKey);
      const v = ch && ch.data.verses[verseIdx];
      if(!v) return;
      const card = feed.querySelector(`[data-vkey="${chKey}-${v.num}"]`);
      if(card) card.scrollIntoView({ block: 'start', behavior: behavior || 'auto' });
      setCurrentChapter(chKey);
    };
    const startBreak = feed.querySelector(`.chapter-break[data-chkey="${startKey}"]`);
    if(startBreak) startBreak.scrollIntoView({ block: 'start' });
    if(window.IntersectionObserver){
      const io = new IntersectionObserver((entries) => {
        entries.forEach(e => {
          if(e.isIntersecting){
            const num = parseInt(e.target.dataset.vkey.split('-')[1], 10);
            onPositionChange(e.target.dataset.chkey, num);
          }
        });
      }, { rootMargin: '0px 0px -75% 0px', threshold: 0 }); // scrollspy-style: "current" = topmost item that has crossed into the top 25% of the viewport. Plain 60%-visible-area threshold falsely flags multiple short verses as simultaneously "current" on tall phone screens.
      // Deferred to the next frame — see the page-stack observer above for why.
      requestAnimationFrame(() => feed.querySelectorAll('.verse-card').forEach(c => io.observe(c)));
    }
  }

  // In paginated mode, a jumpTo(chKey, verseIdx) call lands on whichever
  // PAGE contains that verse, and the mode's own position-reporting (the
  // page-stack/swipe branches' onPositionChange calls, including the
  // page-stack's async IntersectionObserver — which can fire ~1s+ after the
  // jump, well after this call has returned) reflects that page's first
  // verse — not necessarily the verse actually requested (e.g. jumping to
  // verse 12 can land on a page that starts at verse 8, and the observer
  // then reports verse 8 as "current"). That's fine for the scrub-bar's
  // "verse X of N" display, but it must NOT become the anchor a later
  // in-place refresh (admin overrides loading, a settings change) re-jumps
  // to — re-jumping via that drifted anchor can land on a page that no
  // longer contains the originally-requested verse at all, and each
  // subsequent refresh drifts further (confirmed: a verse-12 deep link
  // drifted to verse 8, then verse 5, losing verse 12 entirely). Track the
  // exact requested verse — and its chapter — separately, updated ONLY by
  // explicit jumpTo calls (chapter nav, scrub drag, deep link, next-verse
  // fab) — never by the mode's own approximate position-reporting — and use
  // THOSE as the refresh anchor instead of the scrub-bar's own currentKey
  // (currentKey is equally at risk: the same async observer report can call
  // setCurrentChapter() with a neighboring chapter, e.g. landing back on the
  // tail of chapter 3 instead of chapter 4 — confirmed happening under load
  // with several tabs/renders in flight).
  let refreshAnchorChapterKey = startKey, refreshAnchorVerseNum = startVerseNum;
  const modeJumpTo = jumpTo;
  jumpTo = (chKey, verseIdx, behavior) => {
    modeJumpTo(chKey, verseIdx, behavior);
    const ch = chapters.find(c => c.key === chKey);
    const v = ch && ch.data.verses[verseIdx];
    if(v){ refreshAnchorChapterKey = chKey; refreshAnchorVerseNum = v.num; }
  };

  wireVerseCardActions(app, verseIndex, book.id);
  selEditCtx = (book.id === 'reformat') ? null : { root: content, verseIndex, bookId: book.id };

  /* ---- Listen (read-aloud) — engine in js/listen.js. reveal() brings a
     verse's elements into the DOM before the engine queries them: a no-op
     in vertical modes (everything is already rendered), a page-jump in
     horizontal paginated mode where only the current page exists. ---- */
  const listenBtn = app.querySelector('#btn-listen');
  if(listenBtn){
    if(window.VVListen && VVListen.supported){
      listenBtn.onclick = () => VVListen.toggle({
        book, chapters, bookId: book.id, scopeLabel, content,
        reveal: (chKey, vnum) => {
          if(content.querySelector(`[data-vkey="${chKey}-${vnum}"], .flow-p[data-chkey="${chKey}"][data-vnum="${vnum}"]`)) return;
          const ch = chapters.find(c => c.key === chKey);
          if(!ch) return;
          const idx = ch.data.verses.findIndex(v => v.num === vnum);
          if(idx >= 0) jumpTo(chKey, idx, 'auto');
        }
      });
    } else {
      listenBtn.style.display = 'none';
    }
  }

  /* ---- Whole-book verse index — lets the right-edge scroll pad represent
     position across all of `chapters` (the entire book, for a non-skandh
     book like the Gita) instead of just the chapter currently in view. The
     bottom scrub-bar stays chapter-relative on purpose (prev/next-chapter
     buttons, "verse X of N in this chapter"); only the pad is book-wide. ---- */
  const chapterOffset = {};
  let totalVerses = 0;
  chapters.forEach(ch => { chapterOffset[ch.key] = totalVerses; totalVerses += ch.data.verses.length; });
  function globalIndexOf(chKey, idxInCh){ return chapterOffset[chKey] + idxInCh; }
  function chapterForGlobalIndex(gIdx){
    for(const ch of chapters){
      const n = ch.data.verses.length;
      if(gIdx < chapterOffset[ch.key] + n) return { chKey: ch.key, idxInCh: gIdx - chapterOffset[ch.key] };
    }
    const last = chapters[chapters.length-1];
    return { chKey: last.key, idxInCh: last.data.verses.length - 1 };
  }

  /* ---- Position scrubber: chapter-relative, two-way synced with reading position ---- */
  const scrubRange = document.getElementById('scrubRange');
  const scrubLabel = document.getElementById('scrubLabel');
  const scrubDots = document.getElementById('scrubDots');
  const prevChBtn = document.getElementById('prevChBtn');
  const nextChBtn = document.getElementById('nextChBtn');
  const chListBtn = document.getElementById('chListBtn');
  let scrubDragging = false;

  function positionLabel(idx, n){
    scrubLabel.textContent = (idx+1) + ' / ' + n;
    const pct = n <= 1 ? 0 : (idx/(n-1))*100;
    scrubLabel.style.left = pct + '%';
  }
  function refreshScrubForChapter(key){
    const ch = chapters.find(c => c.key === key);
    const n = ch ? ch.data.verses.length : 0;
    scrubRange.max = Math.max(0, n-1);
    const dotCount = Math.min(n, 16);
    scrubDots.innerHTML = Array.from({length: dotCount}, () => '<span></span>').join('');
    const idx = chapters.findIndex(c => c.key === key);
    const nidx = navList.findIndex(c => c.key === currentKey);
    prevChBtn.disabled = nidx <= 0;
    nextChBtn.disabled = nidx < 0 || nidx >= navList.length - 1;
  }
  function positionVThumb(chKey, idxInCh){
    if(!vscrollThumb) return;
    const gIdx = globalIndexOf(chKey, idxInCh);
    const pct = totalVerses <= 1 ? 0 : (gIdx/(totalVerses-1))*100;
    vscrollThumb.style.top = pct + '%';
    vscrollLabel.style.top = pct + '%';
    const ch = chapters.find(c=>c.key===chKey);
    vscrollLabel.textContent = verseRefLabel(book, chKey, (ch && ch.data.verses[idxInCh] || {}).num || '');
  }
  function setScrub(idx, n){ scrubRange.value = idx; positionLabel(idx, n); positionVThumb(currentKey, idx); }
  function jumpToChapterStart(chKey, behavior){
    // Default 'auto' (instant, no scroll animation) — explicit chapter
    // navigation (prev/next-chapter buttons, hamburger chapter list) should
    // land immediately. Only the "next verse" FAB's fall-through into the
    // next chapter passes 'smooth' explicitly, to keep that one continuous
    // with the ordinary in-chapter scroll it's already doing.
    refreshScrubForChapter(chKey);
    setScrub(0, chapters.find(c=>c.key===chKey).data.verses.length);
    jumpTo(chKey, 0, behavior || 'auto');
  }
  // Keep the address bar truthful for wherever the reader has actually
  // scrolled/paged to — so copying the URL bar mid-read (e.g. having opened
  // 4.12 but read on to 6.7) gives 6.7's link, not the original deep link —
  // and, as a side effect, fixes the browser back-button: moving between
  // chapters/verses no longer needs its own history entry (see below), so
  // "back" always lands on whatever was open before the reader (book grid/
  // home), not on some other chapter visited along the way.
  //
  // hashSyncTimer itself lives at module scope (see cancelReaderHashSync
  // below), NOT as a local here — a scrollspy callback already in flight when
  // the user navigates away keeps running (leaving the reader doesn't cancel
  // it), and a local variable re-declared on every renderReader() call can't
  // reach back to cancel a timer scheduled by a previous call. Without a
  // shared handle, that stale timer fires ~250ms after the user has already
  // left, silently replaceState-ing the address bar back to the old reading
  // position even though the correct page is on screen — render() cancels it
  // on every navigation (see app.js) to close that gap.
  function syncHashToPosition(chKey, vnum){
    clearTimeout(hashSyncTimer);
    hashSyncTimer = setTimeout(() => {
      const newHash = hashForVerse(book.id, chKey, vnum);
      // replaceState, not pushState/location.hash= — reading forward through
      // the book should never grow the back-stack; only actually opening the
      // reader (from a tile, a bookmark, a share link) should be a back-stop.
      if(location.hash !== newHash){
        history.replaceState(null, '', newHash);
        if(window.vvTrackHash) window.vvTrackHash(newHash);
      }
    }, 250);
  }
  function onPositionChange(chKey, vnum){
    const ch = chapters.find(c => c.key === chKey);
    if(!ch) return;
    if(chKey !== currentKey) refreshScrubForChapter(chKey);
    setCurrentChapter(chKey);
    const vIdx = ch.data.verses.findIndex(v => v.num === vnum);
    if(!scrubDragging && vIdx >= 0) setScrub(vIdx, ch.data.verses.length);
    if(nvRef) nvRef.textContent = verseRefLabel(book, chKey, vnum);
    saveScopeBookmark(book, skandhNum, ch, scopeLabel);
    syncHashToPosition(chKey, vnum);
  }

  refreshScrubForChapter(currentKey);
  setScrub(startVerseIdx, chapters.find(c=>c.key===currentKey).data.verses.length);
  if(window.__vvLandEnd === currentKey){
    window.__vvLandEnd = null;
    const landEnd = () => { const els = shlokaEls(); const last = els[els.length - 1]; if(last){ const top = last.getBoundingClientRect().top + window.scrollY - (parseFloat(getComputedStyle(last).scrollMarginTop) || 0); window.scrollTo({ top, behavior: 'instant' }); } };
    setTimeout(landEnd, 60); setTimeout(landEnd, 500);
  }
  jumpTo(currentKey, startVerseIdx, 'auto'); // ensure initial scroll/page position lands exactly on startKey/startVerseNum (needed for book mode's layout-dependent offsets)

  if(nvRef){
    const startV = chapters.find(c=>c.key===currentKey).data.verses[startVerseIdx];
    if(startV) nvRef.textContent = verseRefLabel(book, currentKey, startV.num);
  }
  scrubRange.addEventListener('input', () => {
    scrubDragging = true;
    scrubLabel.classList.add('show');
    const idx = parseInt(scrubRange.value, 10);
    const n = chapters.find(c=>c.key===currentKey).data.verses.length;
    positionLabel(idx, n);
    positionVThumb(currentKey, idx);
    jumpTo(currentKey, idx, 'auto');
  });
  const endDrag = () => { scrubDragging = false; scrubLabel.classList.remove('show'); };
  scrubRange.addEventListener('change', endDrag);
  scrubRange.addEventListener('blur', endDrag);
  scrubRange.addEventListener('touchend', endDrag);

  const goCh = (key) => { if(singleMode){ const c = navList.find(x => x.key === key); if(c) navigate(c.href); } else jumpToChapterStart(key); };
  prevChBtn.onclick = () => { const idx = navList.findIndex(c=>c.key===currentKey); if(idx>0) goCh(navList[idx-1].key); };
  nextChBtn.onclick = () => { const idx = navList.findIndex(c=>c.key===currentKey); if(idx>=0 && idx<navList.length-1) goCh(navList[idx+1].key); };

  // Shloka up/down: move by the actual shloka blocks on screen (not the scrub
  // index), so it still works after the reader has scrolled part-way into a
  // long tika.
  const shlokaEls = () => Array.from(document.querySelectorAll('#reader-content .verse-card[data-vkey], #reader-content .flow-p[data-vnum]'));
  const topLine = () => { const tb = document.querySelector('.topbar'); return tb ? tb.getBoundingClientRect().bottom : 60; };
  function stepShloka(dir){
    const els = shlokaEls(); if(!els.length) return;
    const t = topLine();
    let target = null;
    // a shloka sitting within ~100px of the top bar counts as the one being read now, so skip it
    if(dir > 0) target = els.find(el => el.getBoundingClientRect().top > t + 100);
    else { const above = els.filter(el => el.getBoundingClientRect().top < t - 100); target = above[above.length - 1]; }
    if(target){
      const y0 = window.scrollY;
      const top = target.getBoundingClientRect().top + y0 - (parseFloat(getComputedStyle(target).scrollMarginTop) || 0);
      window.scrollTo({ top, behavior: 'instant' });
      if(Math.abs(window.scrollY - y0) >= 2) return;   // moved; otherwise the page is at its end, so go to the next/previous chapter below
    }
    const idx = navList.findIndex(c => c.key === currentKey);
    if(dir > 0 && idx >= 0 && idx < navList.length - 1) goCh(navList[idx + 1].key);
    if(dir < 0 && idx > 0) goChEnd(navList[idx - 1].key);
  }
  // "Up" past the first shloka lands on the LAST shloka of the previous chapter (not its start).
  function goChEnd(key){
    if(singleMode){ const c = navList.find(x => x.key === key); if(c){ window.__vvLandEnd = key; navigate(c.href); } return; }
    const ch = chapters.find(x => x.key === key); if(!ch) return;
    const n = ch.data.verses.length;
    refreshScrubForChapter(key); setScrub(n - 1, n); jumpTo(key, n - 1, 'auto');
  }
  if(nextVerseFab) nextVerseFab.onclick = () => stepShloka(1);
  const prevVerseFab = document.getElementById('prevVerseFab');
  if(prevVerseFab) prevVerseFab.onclick = () => stepShloka(-1);
  chListBtn.onclick = () => openReaderMenuSheet(app, book, skandhNum, navList, currentKey, (key) => goCh(key));

  /* ---- Right-edge vertical scroll thumb — fast drag-to-scrub for vertical mode,
     same idea as a desktop scrollbar handle, since phones hide the native one. ---- */
  if(vscrollTrack && vscrollThumb){
    let vDragging = false;
    function targetFromClientY(clientY){
      const rect = vscrollTrack.getBoundingClientRect();
      const frac = Math.min(1, Math.max(0, (clientY - rect.top) / rect.height));
      const gIdx = Math.round(frac * (totalVerses - 1));
      return chapterForGlobalIndex(gIdx);
    }
    function onMove(e){
      if(!vDragging) return;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      const { chKey, idxInCh } = targetFromClientY(clientY);
      if(chKey !== currentKey){ setCurrentChapter(chKey); refreshScrubForChapter(chKey); }
      setScrub(idxInCh, chapters.find(c=>c.key===chKey).data.verses.length);
      jumpTo(chKey, idxInCh, 'auto');
    }
    function endDrag(){
      if(!vDragging) return;
      vDragging = false; scrubDragging = false;
      vscrollThumb.classList.remove('dragging'); vscrollLabel.classList.remove('show');
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', endDrag);
    }
    function startDrag(e){
      if(e.touches){
        // Only grab the touch if it actually starts near the visible thumb —
        // the track spans almost the full screen height, so without this a
        // normal vertical swipe anywhere near the right edge (very common
        // with one-handed phone use) gets hijacked into a chapter-local
        // scrub instead of scrolling the page into the next chapter.
        const thumbRect = vscrollThumb.getBoundingClientRect();
        const grabPad = 24;
        const clientY = e.touches[0].clientY;
        if(clientY < thumbRect.top - grabPad || clientY > thumbRect.bottom + grabPad) return;
      }
      vDragging = true; scrubDragging = true;
      vscrollThumb.classList.add('dragging'); vscrollLabel.classList.add('show');
      window.addEventListener('mousemove', onMove);
      window.addEventListener('mouseup', endDrag);
      onMove(e);
      e.preventDefault();
    }
    vscrollTrack.addEventListener('touchstart', startDrag, { passive: false });
    vscrollTrack.addEventListener('touchmove', onMove, { passive: false });
    vscrollTrack.addEventListener('touchend', endDrag);
    vscrollTrack.addEventListener('mousedown', startDrag);
  }

  // Preserve the reader's actual current position (not just the initial deep
  // link) across in-place refreshes — admin overrides loading in the
  // background, a settings change, or an admin edit save all call this, and
  // previously it always re-opened at chapter start (verse index 0),
  // silently discarding wherever the reader (or a verse deep link) had
  // actually landed.
  window.__vvRenderReader = () => renderReader(app, book, skandhNum, refreshAnchorChapterKey, refreshAnchorVerseNum);
}

/* ---- The hamburger sheet: Contents (chapter list) | View (what & how it's
   displayed) | Settings (typography/appearance) — three tabs so the reader's
   own top toolbar can stay clean instead of permanently showing every mode
   toggle. `initialTab` lets a rebuild (e.g. after a theme change) reopen on
   the same tab instead of jumping back to Contents. ---- */
function openReaderMenuSheet(app, book, skandhNum, chapters, currentKey, onPick, initialTab){
  const tab = initialTab || 'contents';

  // Reformat's throwaway single-chapter "book" has no tikas field on any of
  // its verses at all — the commentaries checklist (and picking "tika mode"
  // itself, which would just be a dead-end tab with nothing to tick) is
  // meaningless clutter here, unlike a real scripture book. Scoped strictly
  // to book.id === 'reformat' so Gita/Bhagavata are completely untouched.
  const isReformat = book.id === 'reformat';
  function viewPanelHtml(){
    return `
      <div class="setting-row">
        <label>पढ़ने का ढंग</label>
        <div class="mode-toggle" id="mode-toggle">
          <button data-mode="scroll" class="${settings.readingMode==='scroll'?'active':''}">${ICON_SCROLL} स्क्रॉल</button>
          <button data-mode="paginated" class="${settings.readingMode==='paginated'?'active':''}">${ICON_PAGES} पेज</button>
        </div>
      </div>
      <div class="setting-row switch-row">
        ${settings.readingMode === 'paginated' ? `
        <label class="vswitch" id="vertScrollSwitch">
          <input type="checkbox" id="vertScrollToggle" ${settings.paginatedVertical ? 'checked' : ''}>
          <span class="vswitch-track"><span class="vswitch-thumb"></span></span>
          <span class="vswitch-label">वर्टिकल स्क्रॉलिंग</span>
        </label>` : ''}
        <label class="vswitch" id="pageDividerSwitch">
          <input type="checkbox" id="pageDividerToggle" ${settings.pageDividers ? 'checked' : ''}>
          <span class="vswitch-track"><span class="vswitch-thumb"></span></span>
          <span class="vswitch-label">पेज डिवाइडर</span>
        </label>
      </div>
      <div class="setting-row">
        <label>पाठ का रूप</label>
        <div class="mode-tabs">
          ${CONTENT_MODES.filter(m => !isReformat || m.key !== 'tika').map(m => `<button class="mode-tab ${settings.contentMode===m.key?'active':''}" data-m="${m.key}">${CONTENT_MODE_ICONS[m.key]} ${m.label}<span class="m-sub">${m.sub}</span></button>`).join('')}
        </div>
      </div>
      ${isReformat ? '' : `
      <div class="setting-row">
        <label>टीकाएँ — टिक करते ही टीका मोड चालू हो जाएगा</label>
        <div class="tika-list">
          ${tikaDefs().map(t => `
            <label class="tika-row ${t.available?'':'disabled'}">
              <input type="checkbox" data-sheet-tika="${t.key}" ${settings.tikas[t.key]?'checked':''} ${t.available?'':'disabled'}>
              <span class="t-label">${t.label}</span>
              <span class="t-sub">${t.sub}</span>
            </label>`).join('')}
        </div>
      </div>`}
      <div class="setting-row">
        <label>भाषाएँ</label>
        <div class="opt-row">
          ${['sa','hi','en'].map(l => `<button class="chip ${settings.langs[l]?'active':''}" data-lang="${l}">${({sa:'संस्कृत',hi:'हिन्दी',en:'English'})[l]}</button>`).join('')}
        </div>
      </div>
    `;
  }

  const overlay = document.createElement('div');
  overlay.className = 'sheet-overlay';
  overlay.innerHTML = `
    <div class="sheet reader-menu-sheet">
      <button class="close-x">${ICON_CLOSE}</button>
      <div class="tab-bar">
        <button class="tab-btn ${tab==='contents'?'active':''}" data-tab="contents">${ICON_LIST}<span>सूची</span></button>
        <button class="tab-btn ${tab==='view'?'active':''}" data-tab="view">${ICON_EYE}<span>दृश्य</span></button>
        <button class="tab-btn ${tab==='settings'?'active':''}" data-tab="settings">${ICON_SETTINGS}<span>सेटिंग्स</span></button>
      </div>

      <div class="tab-panel" data-panel="contents" ${tab==='contents'?'':'hidden'}>
        <div class="setting-row">
          ${chapters.map(c => `<button class="chlist-item ${c.key===currentKey?'current':''}" data-key="${c.key}">${c.label}</button>`).join('')}
        </div>
      </div>

      <div class="tab-panel" data-panel="view" ${tab==='view'?'':'hidden'}>${viewPanelHtml()}</div>

      <div class="tab-panel" data-panel="settings" ${tab==='settings'?'':'hidden'}>
        ${appearanceControlsHtml()}
      </div>
    </div>
  `;
  document.body.appendChild(overlay);

  const tabBtns = overlay.querySelectorAll('.tab-btn');
  const panels = overlay.querySelectorAll('.tab-panel');
  tabBtns.forEach(btn => btn.onclick = () => {
    tabBtns.forEach(b => b.classList.toggle('active', b === btn));
    panels.forEach(p => p.hidden = p.dataset.panel !== btn.dataset.tab);
  });

  // The sheet only ever closes on an explicit tap outside it or the X —
  // never automatically just because a toggle/checkbox/tika/theme changed.
  // That lets several settings get adjusted in one sitting instead of
  // reopening the hamburger after every single tap.
  overlay.addEventListener('click', (e) => { if(e.target === overlay) overlay.remove(); });
  overlay.querySelector('.close-x').onclick = () => overlay.remove();
  overlay.querySelectorAll('[data-key]').forEach(b => b.onclick = () => { overlay.remove(); onPick(b.dataset.key); });

  const reRender = () => { if(window.__vvRenderReader) window.__vvRenderReader(); };

  function wireViewPanel(){
    const panelEl = overlay.querySelector('[data-panel="view"]');
    const modeToggle = panelEl.querySelector('#mode-toggle');
    if(modeToggle) modeToggle.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => {
      settings.readingMode = b.dataset.mode; saveSettings(settings); refreshViewPanel(); scheduleReRender();
    });
    const vst = panelEl.querySelector('#vertScrollToggle');
    if(vst) vst.onchange = () => { settings.paginatedVertical = vst.checked; saveSettings(settings); scheduleReRender(); };
    panelEl.querySelectorAll('[data-sheet-tika]').forEach(cb => cb.onchange = () => {
      settings.tikas[cb.dataset.sheetTika] = cb.checked;
      if(cb.checked) settings.contentMode = 'tika';
      saveSettings(settings); refreshViewPanel(); scheduleReRender();
    });
    panelEl.querySelectorAll('[data-m]').forEach(b => b.onclick = () => {
      settings.contentMode = b.dataset.m; saveSettings(settings); refreshViewPanel(); scheduleReRender();
    });
    panelEl.querySelectorAll('[data-lang]').forEach(b => b.onclick = () => {
      settings.langs[b.dataset.lang] = !settings.langs[b.dataset.lang]; saveSettings(settings); refreshViewPanel(); scheduleReRender();
    });
    const dv = panelEl.querySelector('#pageDividerToggle');
    if(dv) dv.onchange = () => { settings.pageDividers = dv.checked; saveSettings(settings); scheduleReRender(); };
  }
  // Tick shows instantly; the heavy re-render waits until taps settle.
  let __rrT = null;
  function scheduleReRender(){ clearTimeout(__rrT); __rrT = setTimeout(() => reRender(), 700); }
  function refreshViewPanel(){
    overlay.querySelector('[data-panel="view"]').innerHTML = viewPanelHtml();
    wireViewPanel();
  }
  wireViewPanel();

  // Theme/font-family changes need the panel's own HTML refreshed in place
  // (swatch highlight, custom-color pickers) — never the whole sheet closed.
  function refreshSettingsPanel(){
    const panelEl = overlay.querySelector('[data-panel="settings"]');
    panelEl.innerHTML = appearanceControlsHtml();
    wireAppearanceControls(panelEl, refreshSettingsPanel);
  }
  wireAppearanceControls(overlay.querySelector('[data-panel="settings"]'), refreshSettingsPanel);
}

/* ---- Find in page: searches mula/hindi/english text across every verse in
   the current scope and jumps straight to a tapped result. ---- */
function searchLevels(book, chKey){
  // a book declares its own levels when its structure differs (prakaran/pada/sutra etc.)
  if(book.searchLevels) return book.searchLevels;
  const levels = [{ id: 'book', label: 'पूरा ग्रन्थ' }];
  if(book.hasSkandh && /^s(\d+)a/.test(chKey || '')) levels.push({ id: 'skandh', label: 'यह स्कन्ध' });
  levels.push({ id: 'chapter', label: book.hasSkandh ? 'यह अध्याय' : 'यह अध्याय' });
  return levels;
}

function openFindInPage(app, book, chapters, onJump, currentKeyFn){
  const chKey = (currentKeyFn && currentKeyFn()) || (chapters[0] && chapters[0].key) || '';
  const levels = searchLevels(book, chKey);
  const saved = localStorage.getItem('vv-find-scope');
  const scope = levels.some(l => l.id === saved) ? saved : levels[levels.length - 1].id;
  const withTikas = localStorage.getItem('vv-find-tikas') === '1';
  const overlay = document.createElement('div');
  overlay.className = 'sheet-overlay find-overlay';
  overlay.innerHTML = `
    <div class="sheet find-sheet">
      <div class="find-bar">
        ${ICON_SEARCH}
        <input type="text" id="find-input" placeholder="खोजें…">
        <button class="close-x" id="find-close">${ICON_CLOSE}</button>
      </div>
      <div class="find-scope">
        <select id="find-where">
          ${levels.map(l => `<option value="${l.id}" ${l.id === scope ? 'selected' : ''}>${l.label}</option>`).join('')}
        </select>
        <label><input type="checkbox" id="find-tikas" ${withTikas ? 'checked' : ''}> टीकाएँ</label>
      </div>
      <div class="find-results" id="find-results"></div>
    </div>`;
  document.body.appendChild(overlay);
  const input = overlay.querySelector('#find-input');
  const results = overlay.querySelector('#find-results');
  const where = overlay.querySelector('#find-where');
  const tikaBox = overlay.querySelector('#find-tikas');
  input.focus();

  function filterFor(){
    const f = { books: [book.id] };
    if(where.value === 'chapter') f.chKey = chKey;
    else if(where.value === 'skandh'){
      const m = (chKey || '').match(/^s(\d+)a/);
      if(m) f.skandh = parseInt(m[1], 10);
    }
    return f;
  }
  function search(q){
    q = (q || '').trim();
    if(q.length < 2){ results.innerHTML = ''; return; }
    results.innerHTML = `<div class="find-empty">खोजा जा रहा है…</div>`;
    setTimeout(() => {
      let hits = [];
      try { hits = VVSearch.phrase(q, { withTikas: tikaBox.checked, filter: filterFor(), limit: 50 }); }
      catch(e){ results.innerHTML = `<div class="find-empty">त्रुटि</div>`; return; }
      if(!hits.length){ results.innerHTML = `<div class="find-empty">कोई परिणाम नहीं मिला</div>`; return; }
      results.innerHTML = hits.map((h, i) => `
        <button class="find-result" data-i="${i}">
          <div class="find-result-ref">${h.e.label}${h.e.num ? ' · श्लोक ' + h.e.num : ''}</div>
          <div class="find-result-snippet">${VVSearch.snippet(h.e, h.at, h.len)}</div>
        </button>`).join('');
      results.querySelectorAll('.find-result').forEach(btn => btn.onclick = () => {
        const h = hits[+btn.dataset.i];
        overlay.remove();
        if(chapters.some(c => c.key === h.e.chKey)) onJump(h.e.chKey, h.e.num);
        else navigate(h.e.num ? `${h.e.href}.${h.e.num}` : h.e.href);
      });
    }, 20);
  }
  let debounceTimer;
  input.oninput = () => { clearTimeout(debounceTimer); debounceTimer = setTimeout(() => search(input.value), 220); };
  where.onchange = () => { localStorage.setItem('vv-find-scope', where.value); search(input.value); };
  tikaBox.onchange = () => { localStorage.setItem('vv-find-tikas', tikaBox.checked ? '1' : '0'); search(input.value); };
  overlay.addEventListener('click', (e) => { if(e.target === overlay) overlay.remove(); });
  overlay.querySelector('#find-close').onclick = () => overlay.remove();
}

function verseRefLabel(book, chapterKey, verseNum){
  const skandhAdhyay = chapterKey.match(/^s(\d+)a(\d+)$/);
  if(skandhAdhyay) return verseNum ? `${skandhAdhyay[1]}.${skandhAdhyay[2]}.${verseNum}` : `${skandhAdhyay[1]}.${skandhAdhyay[2]}`;
  const adhyayOnly = chapterKey.match(/^a(\d+)$/);
  if(adhyayOnly) return verseNum ? `${adhyayOnly[1]}.${verseNum}` : `${adhyayOnly[1]}`;
  return `${verseNum}`;
}

function saveScopeBookmark(book, skandhNum, chapter, scopeLabel){
  if(!chapter) return;
  const key = `${book.id}-scope-${skandhNum||'all'}`;
  const list = getBookmarks().filter(b => b.key !== key);
  list.unshift({ key, label: `${scopeLabel} · ${chapter.label}`, href: chapter.href, ts: Date.now() });
  localStorage.setItem('vv_bookmarks', JSON.stringify(list.slice(0,30)));
}

function debounce(fn, ms){
  let t; return (...args) => { clearTimeout(t); t = setTimeout(()=>fn(...args), ms); };
}

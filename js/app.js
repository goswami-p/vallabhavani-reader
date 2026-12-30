/* VallabhaVani — core app: settings, router, home, grid views, bookmarks, toast */

/* ---------------- Settings ---------------- */
const DEFAULT_SETTINGS = {
  theme: 'light',            // light | sepia | dark | custom
  customBg: '#eaf5fb',
  customText: '#2e2a26',
  fontFamily: 'deva',        // deva | latin-serif | latin-sans
  fontSize: 1.15,            // rem
  pageMargin: 1.3,           // rem — page/card horizontal padding ("Border" in PocketBook terms)
  lineHeight: 1.95,          // ("Spacing" in PocketBook terms)
  langs: { sa: true, hi: true, en: false },
  readingMode: 'scroll',     // scroll (infinite) | paginated (fixed page boundaries)
  paginatedVertical: false,  // paginated mode only: false = swipe left/right, true = scroll down through page boundaries
  pageDividers: true,
  contentMode: 'default',    // default | tika | flow
  tikas: { amritaTarangini: false, tattvadipika: false, atHindiVyakhya: false, subodhini: false, prakasha: false, sukshma: false, tippani: false, lekha: false, footnotes: false }
};

const TIKA_DEFS = [
  // wrapArtifact: this field's embedded \n are fixed-width line-wrap marks
  // left over from how the original Sanskrit source was typed/OCR'd — never
  // a real paragraph break (verified: zero \n\n across ~700 fields each, vs.
  // atHindiVyakhya/hi which use \n\n deliberately sometimes) — so it should
  // flow naturally with the reading font-size, not force a <br> on every one.
  { key: 'amritaTarangini', books: ['gita'], label: 'अमृततरङ्गिणी', sub: 'श्रीपुरुषोत्तमकृता', available: true, wrapArtifact: true },
  { key: 'tattvadipika', books: ['gita'], label: 'तत्त्वदीपिका', sub: 'श्रीवल्लभजीमहाराजकृता', available: true, wrapArtifact: true },
  { key: 'atHindiVyakhya', books: ['gita'], label: 'अमृततरङ्गिणी हिन्दी व्याख्या', sub: 'हिन्दी अनुवाद', available: true },
  { key: 'subodhini', books: ['bhagavata'], label: 'सुबोधिनी', sub: 'श्रीवल्लभाचार्यकृता', available: true, wrapArtifact: true },
  { key: 'prakasha', books: ['bhagavata'], label: 'प्रकाश', sub: 'श्रीपुरुषोत्तमकृतः', available: true, wrapArtifact: true },
  { key: 'sukshma', books: ['bhagavata'], label: 'सूक्ष्म टीका', sub: 'सुबोधिनी-टीका', available: true, wrapArtifact: true },
  { key: 'lekha', books: ['bhagavata'], label: 'लेख', sub: 'सुबोधिनी-लेख', available: true, wrapArtifact: true },
  { key: 'tippani', books: ['bhagavata'], label: 'टिप्पणी', sub: 'श्रीगोकुलनाथकृता', available: true, wrapArtifact: true },
  { key: 'nibandha', books: ['bhagavata'], label: 'तत्त्वार्थदीपनिबन्ध', sub: 'श्रीवल्लभाचार्यकृत (भूमिका-खण्ड)', available: true, wrapArtifact: true },
  { key: 'yojana', books: ['bhagavata'], label: 'योजना', sub: 'श्रीलाङ्गभट्टकृता', available: true, wrapArtifact: true },
  { key: 'karikartha', books: ['bhagavata'], label: 'कारिकाव्याख्या', sub: 'कारिकार्थ', available: true, wrapArtifact: true },
  { key: 'dipika', books: ['bhagavata'], label: 'दीपिका', sub: 'सुबोधिनी-दीपिका', available: true, wrapArtifact: true },
  { key: 'udyota', books: ['bhagavata'], label: 'उद्योत', sub: 'सुबोधिनी-उद्योत', available: true, wrapArtifact: true },
  { key: 'vivriti', books: ['bhagavata'], label: 'विवृति', sub: 'सुबोधिनी-विवृति', available: true, wrapArtifact: true },
  { key: 'footnotes', books: ['bhagavata'], label: 'पादटिप्पणी / अन्य टीकाएँ', sub: 'पृष्ठ के नीचे', available: true, wrapArtifact: true },
  { key: 'hindiVyakhya2', books: ['gita'], label: 'हिन्दी व्याख्या (2)', sub: 'जल्द आ रहा है', available: false },
  { key: 'gujaratiVyakhya', books: ['gita'], label: 'गुर्जर-व्याख्या', sub: 'श्रीनानूलाल गांधीकृता · जल्द आ रहा है', available: false }
];
function tikaDefs(){
  const m = (location.hash || '').match(/#\/book\/([^/]+)/);
  const id = m && m[1];
  return TIKA_DEFS.filter(t => !t.books || !id || t.books.includes(id));
}

/* ---------------- Icons (inline SVG, stroke=currentColor — no emoji) ---------------- */
const ICON_SCROLL = `<svg class="icon" viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><line x1="3" y1="4.5" x2="17" y2="4.5"/><line x1="3" y1="9" x2="17" y2="9"/><line x1="3" y1="13.5" x2="12" y2="13.5"/><path d="M14.5 12.5l2.2 2.2 2.2-2.2"/></svg>`;
const ICON_PAGES = `<svg class="icon" viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M10 6C8.4 4.7 6.1 4.2 3.2 4.4v11c2.9-.2 5.2.3 6.8 1.6"/><path d="M10 6c1.6-1.3 3.9-1.8 6.8-1.6v11c-2.9-.2-5.2.3-6.8 1.6"/><line x1="10" y1="6" x2="10" y2="17"/></svg>`;
const ICON_CHEVRON_LEFT = `<svg class="icon" viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12.5 4.5l-6 5.5 6 5.5"/></svg>`;
const ICON_CHEVRON_RIGHT = `<svg class="icon" viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7.5 4.5l6 5.5-6 5.5"/></svg>`;
const ICON_TIKA = `<svg class="icon" viewBox="0 0 20 20" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3.5" width="14" height="10" rx="2"/><line x1="6" y1="7" x2="14" y2="7"/><line x1="6" y1="10" x2="11" y2="10"/><path d="M7 13.5l-1.6 3 3-1.8"/></svg>`;
const ICON_FLOW = `<svg class="icon" viewBox="0 0 20 20" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M2 7c1.5-2 3-2 4.5 0s3 2 4.5 0 3-2 4.5 0 3 2 4.5 0"/><path d="M2 13c1.5-2 3-2 4.5 0s3 2 4.5 0 3-2 4.5 0 3 2 4.5 0"/></svg>`;
const ICON_SETTINGS = `<svg class="icon" viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><line x1="3" y1="5" x2="17" y2="5"/><line x1="3" y1="10" x2="17" y2="10"/><line x1="3" y1="15" x2="17" y2="15"/><circle cx="11" cy="5" r="1.9" fill="currentColor" stroke="none"/><circle cx="6" cy="10" r="1.9" fill="currentColor" stroke="none"/><circle cx="14" cy="15" r="1.9" fill="currentColor" stroke="none"/></svg>`;
const ICON_SEARCH = `<svg class="icon" viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="8.5" cy="8.5" r="5.5"/><line x1="16.5" y1="16.5" x2="12.7" y2="12.7"/></svg>`;
const ICON_LIST = `<svg class="icon" viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><line x1="7" y1="5" x2="17" y2="5"/><line x1="7" y1="10" x2="17" y2="10"/><line x1="7" y1="15" x2="17" y2="15"/><circle cx="3.3" cy="5" r="1" fill="currentColor" stroke="none"/><circle cx="3.3" cy="10" r="1" fill="currentColor" stroke="none"/><circle cx="3.3" cy="15" r="1" fill="currentColor" stroke="none"/></svg>`;
const ICON_EYE = `<svg class="icon" viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M2 10s3-5.5 8-5.5S18 10 18 10s-3 5.5-8 5.5S2 10 2 10z"/><circle cx="10" cy="10" r="2.3"/></svg>`;
const ICON_BORDER = `<svg class="icon" viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="14" height="14" rx="1.5"/><rect x="6.5" y="6.5" width="7" height="7" rx="1" stroke-dasharray="1.6 1.4"/></svg>`;
const ICON_SPACING = `<svg class="icon" viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="4" x2="17" y2="4"/><line x1="5" y1="10" x2="17" y2="10"/><line x1="5" y1="16" x2="17" y2="16"/><path d="M2 6.2l1.3-1.7 1.3 1.7M2 13.8l1.3 1.7 1.3-1.7"/></svg>`;
const ICON_COPY = `<svg class="icon" viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="7" y="4.5" width="9.5" height="11.5" rx="1.4"/><path d="M4 7v9a1.4 1.4 0 0 0 1.4 1.4H12"/></svg>`;
const ICON_SHARE = `<svg class="icon" viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="15" cy="4.5" r="2.1" fill="currentColor" stroke="none"/><circle cx="5" cy="10" r="2.1" fill="currentColor" stroke="none"/><circle cx="15" cy="15.5" r="2.1" fill="currentColor" stroke="none"/><line x1="6.8" y1="8.8" x2="13.2" y2="5.6"/><line x1="6.8" y1="11.2" x2="13.2" y2="14.4"/></svg>`;
const ICON_BOOKMARK = `<svg class="icon" viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5.5 3.5h9a1 1 0 0 1 1 1V17l-5.5-3.3L4.5 17V4.5a1 1 0 0 1 1-1z"/></svg>`;
const ICON_CLOSE = `<svg class="icon" viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><line x1="5" y1="5" x2="15" y2="15"/><line x1="15" y1="5" x2="5" y2="15"/></svg>`;
const ICON_MENU = `<svg class="icon" viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><line x1="3" y1="5.5" x2="17" y2="5.5"/><line x1="3" y1="10" x2="17" y2="10"/><line x1="3" y1="14.5" x2="17" y2="14.5"/></svg>`;
const ICON_CHEVRON_DOWN = `<svg class="icon" viewBox="0 0 20 20" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 7.5l5.5 6 5.5-6"/></svg>`;
const ICON_PREV_TRACK = `<svg class="icon" viewBox="0 0 20 20" width="16" height="16" fill="currentColor" stroke="none"><rect x="3" y="4" width="1.6" height="12"/><path d="M16 4.5v11L7 10z"/></svg>`;
const ICON_NEXT_TRACK = `<svg class="icon" viewBox="0 0 20 20" width="16" height="16" fill="currentColor" stroke="none"><rect x="15.4" y="4" width="1.6" height="12"/><path d="M4 4.5v11l9-5.5z"/></svg>`;
const ICON_WAND = `<svg class="icon" viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 16L14.5 5.5"/><path d="M12.5 4v2M17 6.5h-2M17.5 3.5l-1.2 1.2"/><path d="M6 14l1 1"/></svg>`;
const ICON_BOOK_READ = `<svg class="icon" viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M10 5.3C8.4 4.1 6.1 3.6 3.2 3.8v11.4c2.9-.2 5.2.3 6.8 1.5"/><path d="M10 5.3c1.6-1.2 3.9-1.7 6.8-1.5v11.4c-2.9-.2-5.2.3-6.8 1.5"/><line x1="10" y1="5.3" x2="10" y2="16.7"/></svg>`;
const ICON_LOCK = `<svg class="icon" viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="4.5" y="9" width="11" height="8" rx="1.6"/><path d="M6.5 9V6.5a3.5 3.5 0 0 1 7 0V9"/></svg>`;
const ICON_EDIT = `<svg class="icon" viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12.9 3.6l3.5 3.5-9.6 9.6-4 .5.5-4z"/><path d="M11 5.5l3.5 3.5"/></svg>`;

function loadSettings(){
  try{
    const raw = localStorage.getItem('vv_settings');
    if(!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw);
    // migrate old readingMode values (vertical/horizontal conflated "infinite scroll"
    // with "swipe direction" — paginated mode can now be either direction itself)
    if(parsed.readingMode === 'vertical') parsed.readingMode = 'scroll';
    if(parsed.readingMode === 'horizontal') parsed.readingMode = 'paginated';
    return {
      ...DEFAULT_SETTINGS, ...parsed,
      langs: { ...DEFAULT_SETTINGS.langs, ...(parsed.langs||{}) },
      tikas: { ...DEFAULT_SETTINGS.tikas, ...(parsed.tikas||{}) }
    };
  }catch(e){ return { ...DEFAULT_SETTINGS }; }
}
function saveSettings(s){ localStorage.setItem('vv_settings', JSON.stringify(s)); }

let settings = loadSettings();
window.settings = settings; // exposed for devtools/debugging (kept in sync — settings is mutated in place, never reassigned)

function applySettingsToDOM(){
  const root = document.documentElement;
  root.setAttribute('data-theme', settings.theme);
  if(settings.theme === 'custom'){
    root.style.setProperty('--sky', settings.customBg);
    root.style.setProperty('--sky-2', shade(settings.customBg, -6));
    root.style.setProperty('--card-bg', shade(settings.customBg, 6));
    root.style.setProperty('--ink', settings.customText);
    root.style.setProperty('--ink-soft', shade(settings.customText, 30));
  } else {
    root.style.removeProperty('--sky'); root.style.removeProperty('--sky-2');
    root.style.removeProperty('--card-bg');
    root.style.removeProperty('--ink'); root.style.removeProperty('--ink-soft');
  }
  const famMap = {
    deva: "'Tiro Devanagari Hindi','Noto Sans Devanagari',sans-serif",
    'latin-serif': "'Merriweather',Georgia,serif",
    'latin-sans': "'Inter',system-ui,sans-serif"
  };
  root.style.setProperty('--font-deva', famMap[settings.fontFamily] || famMap.deva);
  root.style.setProperty('--font-size', fontPxFromSliderT(fontSizeSliderT()) + 'px');
  root.style.setProperty('--page-margin', settings.pageMargin + 'rem');
  root.style.setProperty('--line-height', settings.lineHeight);
  const colPx = computeReadingColWidthPx();
  if(colPx != null) root.style.setProperty('--reading-col-w', colPx + 'px');
  else root.style.removeProperty('--reading-col-w');
}

// Keep in sync with the #font-size slider's own min/max below.
const FONT_SIZE_MIN = 0.9, FONT_SIZE_MAX = 2.2;
// The raw slider value (settings.fontSize, still 0.9-2.2 — unchanged, so
// nothing else that reads settings.fontSize needs to know this happened)
// is now just a POSITION (0=min end of travel, 1=max end), shared by both
// the reading-column-width formula above and the font-size curve below —
// so the column keeps narrowing smoothly across the WHOLE slider even
// during a stretch where the actual glyph size isn't changing (see
// FONT_SIZE_CURVE) — narrowing the column alone already reads as "the text
// got bigger" without the glyphs themselves needing to grow every step.
function fontSizeSliderT(){
  return Math.min(1, Math.max(0, (settings.fontSize - FONT_SIZE_MIN) / (FONT_SIZE_MAX - FONT_SIZE_MIN)));
}
// Real font size in px, as a hand-tuned piecewise curve over the slider's
// 0-1 travel — deliberately NOT a straight line. Rishi's own spec: flat at
// 20px for the whole first half (the column-narrowing above does the "it's
// getting bigger" work on its own through that stretch), a gentle ramp
// 20->24px from 50-65%, a steeper ramp 24->28px in just the next 5%, then a
// final ramp up to 35px at the very end. Anchor points only — plain linear
// interpolation between each pair, no smoothing, so the ramps stay exactly
// where specified.
const FONT_SIZE_CURVE = [
  { t: 0.00, px: 20 },
  { t: 0.50, px: 20 },
  { t: 0.65, px: 24 },
  { t: 0.70, px: 28 },
  { t: 1.00, px: 35 }
];
function fontPxFromSliderT(t){
  t = Math.min(1, Math.max(0, t));
  for(let i = 0; i < FONT_SIZE_CURVE.length - 1; i++){
    const a = FONT_SIZE_CURVE[i], b = FONT_SIZE_CURVE[i + 1];
    if(t >= a.t && t <= b.t){
      const localT = b.t === a.t ? 0 : (t - a.t) / (b.t - a.t);
      return a.px + localT * (b.px - a.px);
    }
  }
  return FONT_SIZE_CURVE[FONT_SIZE_CURVE.length - 1].px;
}
// Reading-column width bounds. The MAX end (smallest font size) is a
// PERCENTAGE of the actual viewport width, capped by an absolute ceiling so
// an ultra-wide monitor doesn't get an unreadably long line — calibrated
// against a real annotated screenshot (a ~1882px-wide PC window, red lines
// at columns ~150/~1740, i.e. ~85% of the viewport). The MIN end (largest
// font size) is a fixed floor in real inches — the standard CSS "1in=96px"
// convention (no browser exposes true physical screen DPI, so this is the
// best available approximation) — because that end was an explicit physical
// constraint ("on a laptop screen, maximum it can shrink is 4 inches"), not
// a proportion of the screen. Smaller font size -> WIDER column (more
// words/line); larger font size -> NARROWER column down to that floor —
// glyph size and column width both push words-per-line the SAME direction
// instead of one fighting the other. Only applies on a phone lying flat
// ("sleeping") or a real PC/laptop (mouse-driven, any orientation) — see the
// matching CSS media query. Portrait handheld keeps the existing fixed
// --line-w column: that screen's already narrow, nothing to gain from the
// extra complexity there.
const READING_COL_BOUNDS = {
  pc:             { maxPct: 0.85, maxAbsPx: 1900, minIn: 4   },
  phoneLandscape: { maxPct: 0.85, maxAbsPx: 900,  minIn: 3.2 }
};
function computeReadingColWidthPx(){
  if(!window.matchMedia) return null;
  const isPC = window.matchMedia('(pointer: fine)').matches;
  // Mirror the CSS media query exactly (pointer:coarse, not just "not fine")
  // — a device that reports neither (pointer:none, rare, or a browser with
  // no pointer/hover support at all) should fall through to null here too,
  // same as the CSS query not matching, rather than being misclassified as
  // a phone.
  const isPhoneLandscape = window.matchMedia('(pointer: coarse)').matches && window.matchMedia('(orientation: landscape)').matches;
  const bounds = isPC ? READING_COL_BOUNDS.pc : (isPhoneLandscape ? READING_COL_BOUNDS.phoneLandscape : null);
  if(!bounds) return null;
  const t = fontSizeSliderT();
  const maxPx = Math.min(window.innerWidth * bounds.maxPct, bounds.maxAbsPx);
  const minPx = bounds.minIn * 96;
  return maxPx - t * (maxPx - minPx);
}
// Device class (pointer/orientation) can change after load — a PC window
// resized narrower, a phone physically rotated — so re-derive the column
// width then too, not just when a settings slider moves. rAF-throttled so a
// dragged window edge doesn't recompute on every intermediate resize event.
let readingColResizeQueued = false;
window.addEventListener('resize', () => {
  if(readingColResizeQueued) return;
  readingColResizeQueued = true;
  requestAnimationFrame(() => { readingColResizeQueued = false; applySettingsToDOM(); });
});
window.addEventListener('orientationchange', () => applySettingsToDOM());

function shade(hex, percent){
  try{
    let [r,g,b] = hexToRgb(hex);
    const amt = Math.round(2.55 * percent);
    r = Math.min(255, Math.max(0, r + amt));
    g = Math.min(255, Math.max(0, g + amt));
    b = Math.min(255, Math.max(0, b + amt));
    return `rgb(${r},${g},${b})`;
  }catch(e){ return hex; }
}
function hexToRgb(hex){
  hex = hex.replace('#','');
  if(hex.length === 3) hex = hex.split('').map(c=>c+c).join('');
  const num = parseInt(hex,16);
  return [(num>>16)&255, (num>>8)&255, num&255];
}

/* ---------------- Toast ---------------- */
let toastTimer;
function toast(msg){
  let el = document.getElementById('vv-toast');
  if(!el){
    el = document.createElement('div');
    el.id = 'vv-toast'; el.className = 'toast';
    document.body.appendChild(el);
  }
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(()=> el.classList.remove('show'), 1800);
}

/* ---------------- Clipboard / Share ---------------- */
async function copyText(text){
  try{
    await navigator.clipboard.writeText(text);
    toast('कॉपी हो गया');
  }catch(e){
    const ta = document.createElement('textarea');
    ta.value = text; document.body.appendChild(ta); ta.select();
    document.execCommand('copy'); document.body.removeChild(ta);
    toast('कॉपी हो गया');
  }
}
async function shareText(text, title){
  if(navigator.share){
    try{ await navigator.share({ title: title || 'VallabhaVani', text }); return; }
    catch(e){ /* user cancelled or unsupported, fall through */ }
  }
  copyText(text);
}
/* Deep-link a single verse or chapter (#/book/:id/adhyay/N or N.V, same for
   skandh books) and share/copy the actual URL instead of the verse's text. */
async function shareLink(url, title, text){
  if(navigator.share){
    try{ await navigator.share({ title: title || 'VallabhaVani', text, url }); return; }
    catch(e){ /* user cancelled or unsupported, fall through */ }
  }
  copyText(url);
}
function hashForChapter(bookId, chKey){
  // Reformat only ever has exactly one "chapter" — spelling out "adhyay/1"
  // in every copied/shared link is meaningless clutter (it never varies),
  // unlike a real book where the chapter number is the whole point. The
  // existing whole-book "/read" route already starts on the first (only)
  // chapter with no number in the path at all.
  if(bookId === 'reformat') return `#/book/${bookId}/read`;
  const skandhAdhyay = chKey.match(/^s(\d+)a(\d+)$/);
  if(skandhAdhyay) return `#/book/${bookId}/skandh/${skandhAdhyay[1]}/adhyay/${skandhAdhyay[2]}`;
  const adhyayOnly = chKey.match(/^a(\d+)$/);
  if(adhyayOnly) return `#/book/${bookId}/adhyay/${adhyayOnly[1]}`;
  return `#/book/${bookId}`;
}
function hashForVerse(bookId, chKey, verseNum){
  return `${hashForChapter(bookId, chKey)}.${verseNum}`;
}
function absoluteUrl(hash){
  return `${location.origin}${location.pathname}${hash}`;
}

/* ---------------- Bookmarks ---------------- */
function getBookmarks(){
  try{ return JSON.parse(localStorage.getItem('vv_bookmarks') || '[]'); }catch(e){ return []; }
}
function saveBookmark(bm){
  const list = getBookmarks().filter(b => b.key !== bm.key);
  list.unshift({ ...bm, ts: Date.now() });
  localStorage.setItem('vv_bookmarks', JSON.stringify(list.slice(0,30)));
  toast('बुकमार्क सेव हुआ');
}
function removeBookmark(key){
  localStorage.setItem('vv_bookmarks', JSON.stringify(getBookmarks().filter(b=>b.key!==key)));
  render();
}

/* ---------------- Verse text helpers ---------------- */
function verseAsText(v, langs){
  const parts = [];
  if(v.speaker && (langs.sa||langs.hi||langs.en)){
    if(langs.sa && v.speaker.sa) parts.push(v.speaker.sa);
    else if(langs.hi && v.speaker.hi) parts.push(v.speaker.hi);
  }
  if(langs.sa && v.sa) parts.push(v.sa);
  if(langs.hi && v.hi) parts.push(v.hi);
  if(langs.en && v.en) parts.push(v.en);
  return parts.join('\n\n');
}
function chapterAsText(title, verses, langs){
  const head = title ? (title.hi || title.en || '') : '';
  const body = verses.map(v => `${v.num}. ${verseAsText(v, langs)}`).join('\n\n---\n\n');
  return [head, body].filter(Boolean).join('\n\n') + '\n\n— VallabhaVani';
}

/* ---------------- Data helpers ---------------- */
function getBook(id){
  // The reformat "book" is built at runtime from pasted text/a link — it
  // lives only in this browser (localStorage), never on the Firestore
  // backend — so a page reload needs to lazily restore it into BOOKS before
  // the router can find it, instead of it just vanishing.
  if(id === 'reformat' && !BOOKS.reformat){
    const saved = loadReformatBook();
    if(saved) BOOKS.reformat = saved;
  }
  return BOOKS[id];
}

function getAdhyay(bookId, skandhNum, adhyayNum){
  const book = getBook(bookId);
  if(!book) return null;
  if(book.hasSkandh){
    const sk = book.skandhs && book.skandhs[skandhNum];
    return (sk && sk.adhyays && sk.adhyays[adhyayNum]) || null;
  }
  return (book.adhyays && book.adhyays[adhyayNum]) || null;
}

function skandhAdhyayCount(book, skandhNum){
  return book.skandhAdhyayCounts[skandhNum-1] || 0;
}

/* Build a flat, ordered list of {chapterKey, chapterLabel, adhyay} for a scope */
function buildScope(bookId, skandhNum /* optional */){
  const book = getBook(bookId);
  const chapters = [];
  if(book.hasSkandh){
    const skandhList = skandhNum ? [skandhNum] : book.skandhAdhyayCounts.map((_,i)=>i+1);
    skandhList.forEach(sk => {
      const count = skandhAdhyayCount(book, sk);
      for(let a=1; a<=count; a++){
        const adhyay = getAdhyay(bookId, sk, a);
        chapters.push({
          key: `s${sk}a${a}`,
          label: `${book.skandhTitles.hi[sk-1]} · अध्याय ${a}`,
          href: `#/book/${bookId}/skandh/${sk}/adhyay/${a}`,
          data: adhyay
        });
      }
    });
  } else {
    for(let a=1; a<=book.adhyayCount; a++){
      const adhyay = getAdhyay(bookId, null, a);
      chapters.push({
        key: `a${a}`,
        label: adhyay ? (adhyay.title.hi || adhyay.title.en) : `अध्याय ${a}`,
        href: hashForChapter(bookId, `a${a}`),
        data: adhyay
      });
    }
  }
  return chapters;
}

/* ---------------- Router ---------------- */
const sameHash = (a, b) => ('#' + String(a || '').replace(/^#/, '')) === ('#' + String(b || '').replace(/^#/, ''));

function navigate(hash){ location.hash = hash; }

/* जिस पते पर इस समय पाठक है। reader.js पढ़ते समय replaceState से पता बदलता है
   (hashchange नहीं चलता), इसलिए वह vvTrackHash से यहाँ बता देता है। */
let lastHash = location.hash || '#/';
window.vvTrackHash = h => { lastHash = h || location.hash || '#/'; };

/* फ़ोन/ब्राउज़र का अपना back बटन भी वही पदानुक्रम चले जो ऊपर का back तीर चलता है:
   अध्याय -> स्कन्धसूची -> ग्रन्थसूची -> मुख्य पृष्ठ।

   पीछे जाना और आगे जाना अलग पहचानने के लिए हर प्रविष्टि पर एक क्रमांक (vvIdx)
   चिपका दिया जाता है। नई प्रविष्टि का state खाली होता है, लौटी हुई प्रविष्टि का
   क्रमांक छोटा — इसी से पता चलता है कि फ़ोन का back दबा है। केवल popstate पर
   भरोसा नहीं किया जा सकता, Chromium उसे साधारण hash-link टैप पर भी चलाता है;
   और केवल 'यह नेविगेशन मेरा था या नहीं' पर भी नहीं, वरना बाहर से खोला गया
   (चिपकाया हुआ) deep link भी back समझ लिया जाता। */
let vvIdx = (history.state && typeof history.state.vvIdx === 'number') ? history.state.vvIdx : 0;
let pendingPop;
try { history.replaceState({ vvIdx }, ''); } catch(e){}

window.addEventListener('popstate', (e) => { pendingPop = e.state; });

window.addEventListener('hashchange', () => {
  const from = lastHash;
  const to = location.hash || '#/';
  const popped = pendingPop; pendingPop = undefined;
  const isBack = popped && typeof popped.vvIdx === 'number' && popped.vvIdx < vvIdx;
  lastHash = to;
  if(isBack){
    vvIdx = popped.vvIdx;
    if(from && from !== '#' && from !== '#/'){
      const want = parentHref(from);
      if(!sameHash(to, want)){
        history.replaceState({ vvIdx }, '', want);
        lastHash = want;
      }
    }
  } else {
    vvIdx += 1;
    try { history.replaceState({ vvIdx }, ''); } catch(e){}
  }
  render();
});

window.addEventListener('DOMContentLoaded', () => {
  applySettingsToDOM(); render();
  // Cloud-saved admin edits load in the background and re-render in place
  // once they arrive — the static data.js content shows instantly either way.
  if(window.vvLoadOverrides) vvLoadOverrides((err, count) => { if(!err && count) refreshReaderIfOpen(); });
  window.vvOnAdminStateChange = () => refreshReaderIfOpen();
  // The Devanagari webfont loads async (display=swap) and isn't actually
  // requested from the network until the first bit of Devanagari text
  // paints — i.e. during the render() call just above. Paginated mode's
  // page boundaries are computed from real character/glyph widths
  // (computePages() in reader.js); if that measurement runs before the
  // real font has loaded, it silently uses a fallback font's metrics, and
  // the exact same chapter re-paginates differently (different page count,
  // different verse-to-page mapping) the moment anything later triggers an
  // in-place refresh (admin overrides loading, a settings change) — which
  // looked like a deep link or reading position randomly jumping to a
  // different spot. Do exactly one corrective re-layout once the real font
  // is confirmed loaded, preserving whatever verse is currently shown —
  // the pagination algorithm itself is untouched, this only guarantees its
  // inputs are trustworthy at least once per session.
  if(document.fonts && document.fonts.ready){
    document.fonts.ready.then(() => { if(settings.readingMode === 'paginated') refreshReaderIfOpen(); });
  }
});

/* The back arrow walks the book's own hierarchy, never the browser history:
   अध्याय -> स्कन्धसूची -> ग्रन्थसूची -> मुख्य पृष्ठ. Where the reader came from
   (a search hit, another book, the continue-reading list) does not change it. */
function parentHref(hash){
  const h = (hash || location.hash || '#/').replace(/^#\/?/, '');
  const p = h.split('/').filter(Boolean);
  if(p[0] !== 'book') return '#/';                       // search, reformat, anything else
  const bookId = p[1];
  if(!bookId) return '#/';
  if(p[2] === 'skandh'){
    if(p[4]) return `#/book/${bookId}/skandh/${p[3]}`;   // अध्याय या read -> स्कन्ध
    return `#/book/${bookId}`;                           // स्कन्ध -> ग्रन्थ
  }
  if(p[2]) return `#/book/${bookId}`;                    // अध्याय/read (स्कन्ध-रहित) -> ग्रन्थ
  return '#/';                                           // ग्रन्थ -> मुख्य पृष्ठ
}
window.parentHref = parentHref;

function route(){
  const h = location.hash.replace(/^#\/?/, '');
  const parts = h.split('/').filter(Boolean);
  return parts;
}

function render(){
  applySettingsToDOM();
  const parts = route();
  const app = document.getElementById('app');
  window.scrollTo(0,0);
  window.__vvRenderReader = null;
  // A reader instance we're navigating away from (back button, or any other
  // route change) may have a debounced address-bar sync still pending — left
  // to fire on its own it silently rewrites the URL back to the old reading
  // position ~250ms later, even though the correct new page is on screen.
  cancelReaderHashSync();
  if(window.VVListen) VVListen.detach();   // route changed — kill any running Listen playback

  if(parts.length === 0) return renderHome(app);
  if(parts[0] === 'reformat') return renderReformat(app);
  if(parts[0] === 'search') return renderSearch(app, parts[1] ? decodeURIComponent(parts[1]) : '');

  if(parts[0] === 'book'){
    const bookId = parts[1];
    const book = getBook(bookId);
    if(!book) return renderHome(app);

    // #/book/:id
    if(parts.length === 2) return renderBookView(app, book);

    // #/book/:id/read  -> whole-book continuous/paged reader, optionally
    // #/book/:id/read.V to deep-link a verse within it (no chapter number in
    // the path — used for reformat, which only ever has one chapter).
    if(parts[2] === 'read' || (parts[2] && parts[2].indexOf('read.') === 0)){
      const vStr = parts[2].split('.')[1];
      return renderReader(app, book, null, null, vStr ? parseInt(vStr,10) : null);
    }

    if(book.hasSkandh && parts[2] === 'skandh'){
      const sk = parseInt(parts[3],10);
      if(parts.length === 4) return renderSkandhView(app, book, sk);
      if(parts[4] === 'read') return renderReader(app, book, sk, null);
      if(parts[4] === 'adhyay'){
        // parts[5] is "N" (chapter only) or "N.V" (deep link to verse V of chapter N)
        const [aStr, vStr] = parts[5].split('.');
        const aNum = parseInt(aStr, 10);
        // a chapter whose text isn't in the build yet: say so, don't fall back to chapter 1
        if(!getAdhyay(book.id, sk, aNum)) return renderMissingAdhyay(app, book, sk, aNum);
        return renderReader(app, book, sk, `s${sk}a${aNum}`, vStr ? parseInt(vStr,10) : null);
      }
    }
    if(!book.hasSkandh && parts[2] === 'adhyay'){
      const [aStr, vStr] = parts[3].split('.');
      return renderReader(app, book, null, `a${parseInt(aStr,10)}`, vStr ? parseInt(vStr,10) : null);
    }
  }
  renderHome(app);
}

/* ---------------- Views ---------------- */
/* A book card. The author's name gets its own line, under the title, so a
   work is never shown without the acharya it belongs to. */
function bookCards(pick){
  return Object.values(BOOKS).filter(pick).map(b => `
        <a class="book-card" href="#/book/${b.id}">
          <span class="b-title">${b.title.hi}</span>
          ${b.author ? `<span class="b-author">${b.author.hi}</span>` : ''}
          <span class="b-sub">${b.tagline.hi}</span>
          ${b.sample ? '<span class="b-badge">परीक्षण डेटा · sample</span>' : ''}
        </a>`).join('');
}

function renderHome(app){
  const bookmarks = getBookmarks();
  app.innerHTML = `
    <div class="topbar"><img class="bar-mark" src="icons/logo.svg" alt="" width="24" height="24"><h1>वल्लभवाणी</h1>
      <button class="icon-btn" id="btn-reformat" title="Reformat text">${ICON_WAND}</button>
      <button class="icon-btn" id="btn-settings" title="Settings">${ICON_SETTINGS}</button>
    </div>
    <div class="home-content">
    <div class="mangal">
      <p>॥ विजयते श्रीबालकृष्णः प्रभुः ॥</p>
      <p>॥ श्रीवल्लभविट्ठलेशौ विजयेते ॥</p>
    </div>
    <div class="hero">
      <div class="hero-glow" aria-hidden="true"></div>
      <img class="hero-mark" src="icons/logo.svg" alt="" width="92" height="92">
      <h1 class="hero-title-sa">वल्लभवाणी</h1>
      <p class="hero-title-en">VallabhaVani</p>
    </div>
    ${bookmarks.length ? `
      <div class="section-title">पढ़ना जारी रखें</div>
      <div class="bookmarks-list">
        ${bookmarks.slice(0,5).map(b => `
          <div class="bookmark-row">
            <a href="${b.href}">${b.label}</a>
            <button data-rm="${b.key}">${ICON_CLOSE}</button>
          </div>`).join('')}
      </div>` : ''}
    <form class="usearch" id="usearch-form" autocomplete="off">
      <input type="search" id="usearch-input" placeholder="श्लोक या शब्द खोजें…" aria-label="खोजें">
      <button type="submit" class="usearch-btn">${ICON_SEARCH} खोजें</button>
    </form>
    <div class="section-title">पुस्तकें</div>
    <div class="book-grid">
      ${bookCards(b => b.id !== 'reformat' && b.section !== 'vada')}
    </div>
    ${Object.values(BOOKS).some(b => b.section === 'vada') ? `
      <div class="section-title">वाद</div>
      <div class="book-grid">${bookCards(b => b.section === 'vada')}</div>` : ''}
    <div class="foot-links">
      <a href="#/reformat">${ICON_WAND} लेख पठन</a>
    </div>
    </div>
    </div>
  `;
  app.querySelector('#btn-settings').onclick = () => openSettingsSheet();
  app.querySelector('#btn-reformat').onclick = () => navigate('#/reformat');
  const uf = app.querySelector('#usearch-form');
  if(uf) uf.onsubmit = (e) => {
    e.preventDefault();
    const q = app.querySelector('#usearch-input').value.trim();
    if(q) navigate(`#/search/${encodeURIComponent(q)}`);
  };
  app.querySelectorAll('[data-rm]').forEach(btn => btn.onclick = (e) => { e.preventDefault(); removeBookmark(btn.dataset.rm); });
}

/* ---------------- Universal search view ---------------- */
/* Which fields each book has, and how they nest in the filter menu.
   Keys that no loaded book actually uses are dropped when the tree is built. */
const SEARCH_TREE = {
  bhagavata: [
    { key: 'sa', label: 'मूल श्लोक' },
    { key: 'karika', label: 'कारिका' },
    { key: 'subodhini', label: 'सुबोधिनी', children: ['prakasha','lekha','tippani','yojana','karikartha','dipika','vivriti','sukshma','footnotes'] },
    { key: 'nibandha', label: 'तत्त्वार्थदीप निबन्ध', children: ['shastrartha','sarvanirnaya','bhagavatartha'] },
    { key: 'hi', label: 'हिन्दी अनुवाद' },
    { key: 'en', label: 'English' }
  ],
  gita: [
    { key: 'sa', label: 'मूल श्लोक' },
    { key: 'amritaTarangini', label: 'अमृततरङ्गिणी' },
    { key: 'tattvadipika', label: 'तत्त्वदीपिका' },
    { key: 'atHindiVyakhya', label: 'अमृततरङ्गिणी हिन्दी व्याख्या' },
    { key: 'hi', label: 'हिन्दी अनुवाद' },
    { key: 'en', label: 'English' }
  ]
};
function fieldLabel(key){
  return VVSearch.FIELD_LABEL[key] || (TIKA_DEFS.find(t => t.key === key) || {}).label || key;
}
/* field keys that really occur, per book */
function presentFields(){
  const map = {};
  Object.values(BOOKS).forEach(b => {
    if(b.id === 'reformat') return;
    const set = {};
    let chs = [];
    try { chs = buildScope(b.id); } catch(e){ chs = []; }
    chs.forEach(ch => (ch.data && ch.data.verses || []).forEach(v => {
      if(v.sa) set.sa = 1;
      if(v.karika) set.karika = 1;
      if(v.hi) set.hi = 1;
      if(v.en) set.en = 1;
      if(v.tikas) Object.keys(v.tikas).forEach(k => { if(v.tikas[k]) set[k] = 1; });
    }));
    map[b.id] = set;
  });
  return map;
}
let SEARCH_FIELDS_CACHE = null;
function buildFilterTree(){
  if(SEARCH_FIELDS_CACHE) return SEARCH_FIELDS_CACHE;
  const present = presentFields();
  const tree = [];
  Object.values(BOOKS).forEach(b => {
    if(b.id === 'reformat') return;
    const have = present[b.id] || {};
    const spec = SEARCH_TREE[b.id] || Object.keys(have).map(k => ({ key: k, label: fieldLabel(k) }));
    const kids = [];
    spec.forEach(n => {
      const childKeys = (n.children || []).filter(k => have[k]);
      if(!have[n.key] && !childKeys.length) return;
      kids.push({ key: n.key, label: n.label || fieldLabel(n.key), bookId: b.id,
                  children: childKeys.map(k => ({ key: k, label: fieldLabel(k), bookId: b.id })) });
    });
    if(kids.length) tree.push({ bookId: b.id, label: b.title.hi, children: kids });
  });
  SEARCH_FIELDS_CACHE = tree;
  return tree;
}
function allKeysOf(node){
  const out = [node.key];
  (node.children || []).forEach(c => out.push(c.key));
  return out.filter(Boolean);
}
/* chosen = { books: [], fields: [] }; empty means "everything" */
function getSearchFilter(){
  try { return JSON.parse(localStorage.getItem('vv-search-filter')) || { books: [], fields: [] }; }
  catch(e){ return { books: [], fields: [] }; }
}
function setSearchFilter(f){ localStorage.setItem('vv-search-filter', JSON.stringify(f)); }
function filterSummary(f){
  if(!f.books.length && !f.fields.length) return 'सब कुछ';
  const bits = [];
  f.books.forEach(b => bits.push((BOOKS[b] && BOOKS[b].title.hi) || b));
  f.fields.slice(0, 3).forEach(k => bits.push(fieldLabel(k)));
  if(f.fields.length > 3) bits.push(`+${f.fields.length - 3}`);
  return bits.join(', ');
}

function openFilterMenu(onDone){
  const f = getSearchFilter();
  const sel = { books: f.books.slice(), fields: f.fields.slice() };
  const tree = buildFilterTree();
  const overlay = document.createElement('div');
  overlay.className = 'sheet-overlay filter-overlay';
  overlay.innerHTML = `
    <div class="sheet filter-sheet">
      <div class="filter-head">
        <button class="close-x" id="f-back" style="visibility:hidden">${ICON_CHEVRON_LEFT}</button>
        <strong id="f-title">कहाँ खोजें</strong>
        <button class="close-x" id="f-close">${ICON_CLOSE}</button>
      </div>
      <div class="filter-panel" id="f-panel"></div>
      <div class="filter-foot">
        <button class="usearch-btn ghost" id="f-clear">सब हटाएँ</button>
        <button class="usearch-btn" id="f-ok">लागू करें</button>
      </div>
    </div>`;
  document.body.appendChild(overlay);
  const panel = overlay.querySelector('#f-panel');
  const titleEl = overlay.querySelector('#f-title');
  const backBtn = overlay.querySelector('#f-back');
  const stack = [{ title: 'कहाँ खोजें', nodes: tree.map(b => ({ kind: 'book', node: b })) }];

  const isOn = (it) => it.kind === 'book'
    ? sel.books.indexOf(it.node.bookId) >= 0
    : sel.fields.indexOf(it.node.key) >= 0;
  function toggle(it){
    if(it.kind === 'book'){
      const i = sel.books.indexOf(it.node.bookId);
      if(i >= 0) sel.books.splice(i, 1); else sel.books.push(it.node.bookId);
    } else {
      const keys = allKeysOf(it.node);
      const on = sel.fields.indexOf(it.node.key) >= 0;
      keys.forEach(k => {
        const i = sel.fields.indexOf(k);
        if(on){ if(i >= 0) sel.fields.splice(i, 1); }
        else if(i < 0) sel.fields.push(k);
      });
    }
    draw();
  }
  function draw(){
    const top = stack[stack.length - 1];
    titleEl.textContent = top.title;
    backBtn.style.visibility = stack.length > 1 ? 'visible' : 'hidden';
    panel.innerHTML = top.nodes.map((it, i) => {
      const kids = (it.node.children || []).length;
      return `<div class="filter-row">
        <button class="f-dot ${isOn(it) ? 'on' : ''}" data-t="${i}" aria-label="चुनें"></button>
        <span class="f-label">${it.node.label}</span>
        ${kids ? `<button class="f-arrow" data-d="${i}" aria-label="भीतर जाएँ">${ICON_CHEVRON_RIGHT}</button>` : ''}
      </div>`;
    }).join('');
    panel.querySelectorAll('[data-t]').forEach(b => b.onclick = () => toggle(top.nodes[+b.dataset.t]));
    panel.querySelectorAll('[data-d]').forEach(b => b.onclick = () => {
      const it = top.nodes[+b.dataset.d];
      const nodes = it.node.children.map(c => ({ kind: 'field', node: c }));
      stack.push({ title: it.node.label, nodes });
      panel.classList.remove('slide'); void panel.offsetWidth; panel.classList.add('slide');
      draw();
    });
  }
  backBtn.onclick = () => { if(stack.length > 1){ stack.pop(); draw(); } };
  overlay.querySelector('#f-clear').onclick = () => { sel.books = []; sel.fields = []; draw(); };
  overlay.querySelector('#f-close').onclick = () => overlay.remove();
  overlay.addEventListener('click', e => { if(e.target === overlay) overlay.remove(); });
  overlay.querySelector('#f-ok').onclick = () => { setSearchFilter(sel); overlay.remove(); onDone && onDone(); };
  draw();
}

function hitHtml(h){
  const href = h.e.num ? `${h.e.href}.${h.e.num}` : h.e.href;
  return `<a class="usearch-hit" href="${href}">
      <span class="uh-ref">${h.e.label}${h.e.num ? ' · श्लोक ' + h.e.num : ''} <span class="uh-field">${fieldLabel(h.e.field)}</span></span>
      <span class="uh-text">${VVSearch.snippet(h.e, h.at, h.len)}</span>
    </a>`;
}
function suggestBlock(title, note, groups){
  if(!groups.length) return '';
  return `<div class="usearch-section">
      <div class="us-head">${title}</div>
      <p class="usearch-note">${note}</p>
      ${groups.map(g => `
        <div class="us-group">
          <div class="us-group-head">
            <span class="us-word">${escapeHtml(g.q)}</span>
            ${g.label && g.label !== g.q ? `<span class="us-why">${escapeHtml(g.label)}</span>` : ''}
            <a class="us-more" href="#/search/${encodeURIComponent(g.q)}">सब देखें</a>
          </div>
          ${g.hits.map(hitHtml).join('')}
        </div>`).join('')}
    </div>`;
}

const BASE_FIELDS = ['sa','karika','hi','en'];
function renderSearch(app, query){
  const f = getSearchFilter();
  // picking a tika in the filter implies searching the tikas
  const needsTikas = f.fields.some(k => BASE_FIELDS.indexOf(k) < 0);
  const withTikas = needsTikas || localStorage.getItem('vv-search-tikas') === '1';
  app.innerHTML = `
    <div class="topbar">
      <button class="back-btn" id="btn-back">${ICON_CHEVRON_LEFT}</button>
      <h1>खोज</h1>
    </div>
    <div class="grid-view">
      <form class="usearch" id="usearch-form2" autocomplete="off">
        <input type="search" id="usearch-input2" placeholder="श्लोक या शब्द खोजें…" value="${escapeHtml(query)}" aria-label="खोजें">
        <button type="submit" class="usearch-btn">${ICON_SEARCH} खोजें</button>
      </form>
      <div class="usearch-opts">
        <label class="usearch-opt"><input type="checkbox" id="usearch-tikas" ${withTikas ? 'checked' : ''} ${needsTikas ? 'disabled' : ''}> टीकाओं में भी</label>
        <button class="filter-btn" id="usearch-filter">${ICON_MENU} <span id="f-summary">${escapeHtml(filterSummary(f))}</span></button>
      </div>
      <div id="usearch-results" class="usearch-results"><p class="usearch-note">खोजा जा रहा है…${withTikas ? ' (टीकाएँ बड़ी हैं, पहली बार कुछ क्षण लगेंगे)' : ''}</p></div>
    </div>`;
  wireTopbar(app);
  const go = (q) => navigate(`#/search/${encodeURIComponent(q)}`);
  app.querySelector('#usearch-form2').onsubmit = (e) => {
    e.preventDefault();
    const q = app.querySelector('#usearch-input2').value.trim();
    if(q) go(q);
  };
  app.querySelector('#usearch-tikas').onchange = (e) => {
    localStorage.setItem('vv-search-tikas', e.target.checked ? '1' : '0');
    renderSearch(app, query);
  };
  app.querySelector('#usearch-filter').onclick = () => openFilterMenu(() => renderSearch(app, query));
  const box = app.querySelector('#usearch-results');
  if(!query){ box.innerHTML = '<p class="usearch-note">ऊपर कुछ लिखकर खोजें। अनुस्वार–परसवर्ण (अहंकार = अहङ्कार), विसर्ग, अवग्रह, मात्रा-चिह्न और रिक्त स्थान का भेद अपने आप मिटा दिया जाता है।</p>'; return; }
  setTimeout(() => {
    let r;
    const filter = { books: f.books, fields: f.fields };
    try { r = VVSearch.run(query, { withTikas, filter }); }
    catch(err){ console.error('search', err); box.innerHTML = '<p class="usearch-note">खोज में त्रुटि: ' + escapeHtml(String(err && err.message || err)) + '</p>'; return; }
    const head = !r.main.length
      ? `<p class="usearch-note">कुछ नहीं मिला।${withTikas ? '' : ' टीकाओं में भी खोजकर देखिए।'}${(f.books.length || f.fields.length) ? ' (छन्नी लगी है: ' + escapeHtml(filterSummary(f)) + ')' : ''}</p>`
      : (r.partial
          ? `<p class="usearch-note">पूरा वाक्य नहीं मिला। इन शब्दों से मिलते-जुलते ${r.main.length} स्थान:</p>`
          : `<p class="usearch-note">${r.main.length} स्थान मिले${r.main.length >= 60 ? ' (पहले 60)' : ''}:</p>`);
    box.innerHTML =
      `<div class="usearch-section"><div class="us-head">मुख्य परिणाम</div>${head}${r.main.map(hitHtml).join('')}</div>` +
      suggestBlock('सम्भावित वर्तनी तथा OCR भेद', 'स्कैन में अक्सर एक अक्षर दूसरा पढ़ा जाता है — ये उसी आधार पर मिले:', r.spelling) +
      suggestBlock('सन्धि-भेद', 'अयादि/यण् सन्धि से बने रूप:', r.sandhi) +
      suggestBlock('विभक्ति-रूप', (r.stem ? escapeHtml(r.stem) + ' — ' : '') + 'इसी शब्द के अन्य रूप जो ग्रन्थों में मिले:', r.vibhakti) +
      '';
  }, 30);
}

/* The chapter the reader left off in, so its tile can be marked in the grid. */
function lastReadHref(){
  try{
    const b = getBookmarks();
    return (b && b.length) ? b[0].href.replace(/\.\d+$/, '') : '';
  }catch(e){ return ''; }
}

function renderBookView(app, book){
  const items = book.hasSkandh
    ? book.skandhAdhyayCounts.map((count,i) => ({
        n: i+1, label: book.skandhTitles.hi[i], sub: `${count} अध्याय`,
        href: `#/book/${book.id}/skandh/${i+1}`, locked: false
      }))
    : Array.from({length: book.adhyayCount}, (_,i) => {
        const a = getAdhyay(book.id, null, i+1);
        return { n: i+1, label: `अ. ${i+1}`, sub: a ? '' : 'जल्द आ रहा है', href: `#/book/${book.id}/adhyay/${i+1}`, locked: !a };
      });

  const lastRead = lastReadHref();
  app.innerHTML = `
    <div class="topbar">
      <button class="back-btn" id="btn-back">${ICON_CHEVRON_LEFT}</button>
      <h1>${book.title.hi}</h1>
      <button class="icon-btn" id="btn-settings">${ICON_SETTINGS}</button>
    </div>
    <div class="grid-view">
      <div class="grid-head">
        <span class="gh-title">${book.hasSkandh ? 'स्कन्ध' : 'अध्याय'}</span>
        <span class="gh-count">${items.length}</span>
      </div>
      <div class="tile-grid ${book.hasSkandh ? 'named' : ''}">
        ${items.map(it => `
          <a class="tile ${it.locked?'locked':''} ${lastRead===it.href?'tile-on':''}" href="${it.href}">
            <span class="n">${book.hasSkandh ? it.label : it.n}</span>
            ${it.sub ? `<span class="t">${it.sub}</span>` : ''}
          </a>`).join('')}
      </div>
      <button class="read-all-btn" id="btn-read-all">${ICON_BOOK_READ} पूरी पुस्तक पढ़ें</button>
    </div>
  `;
  wireTopbar(app);
  app.querySelector('#btn-read-all').onclick = () => navigate(`#/book/${book.id}/read`);
}

function renderMissingAdhyay(app, book, skandhNum, adhyayNum){
  app.innerHTML = `
    <div class="topbar">
      <button class="back-btn" id="btn-back">${ICON_CHEVRON_LEFT}</button>
      <h1>${book.skandhTitles.hi[skandhNum-1]} · अध्याय ${adhyayNum}</h1>
    </div>
    <div class="grid-view">
      <p style="padding:1.2rem 0;line-height:1.8">इस अध्याय का पाठ अभी तैयार नहीं है। जल्द आ रहा है।</p>
      <button class="read-all-btn" id="btn-sk">${ICON_BOOK_READ} ${book.skandhTitles.hi[skandhNum-1]} की अध्याय-सूची</button>
    </div>`;
  wireTopbar(app);
  app.querySelector('#btn-sk').onclick = () => navigate(`#/book/${book.id}/skandh/${skandhNum}`);
}

function renderSkandhView(app, book, skandhNum){
  const count = skandhAdhyayCount(book, skandhNum);
  const items = Array.from({length: count}, (_,i) => {
    const a = getAdhyay(book.id, skandhNum, i+1);
    return { n: i+1, sub: a ? '' : 'जल्द आ रहा है', href: `#/book/${book.id}/skandh/${skandhNum}/adhyay/${i+1}`, locked: !a };
  });
  const lastRead = lastReadHref();
  app.innerHTML = `
    <div class="topbar">
      <button class="back-btn" id="btn-back">${ICON_CHEVRON_LEFT}</button>
      <h1>${book.skandhTitles.hi[skandhNum-1]}</h1>
      <button class="icon-btn" id="btn-settings">${ICON_SETTINGS}</button>
    </div>
    <div class="grid-view">
      <div class="grid-head">
        <span class="gh-title">अध्याय</span>
        <span class="gh-count">${items.length}</span>
      </div>
      <div class="tile-grid">
        ${items.map(it => `
          <a class="tile ${it.locked?'locked':''} ${lastRead===it.href?'tile-on':''}" href="${it.href}">
            <span class="n">${it.n}</span>${it.sub ? `<span class="t">${it.sub}</span>` : ''}
          </a>`).join('')}
      </div>
      <button class="read-all-btn" id="btn-read-all">${ICON_BOOK_READ} पूरा स्कन्ध पढ़ें</button>
    </div>
  `;
  wireTopbar(app);
  app.querySelector('#btn-read-all').onclick = () => navigate(`#/book/${book.id}/skandh/${skandhNum}/read`);
}

function wireTopbar(app){
  const back = app.querySelector('#btn-back');
  if(back) back.onclick = () => navigate(parentHref());
  const set = app.querySelector('#btn-settings');
  if(set) set.onclick = () => openSettingsSheet();
}

/* ---------------- Shared appearance controls: theme, font, border (page
   margin), spacing (line height) — PocketBook's font/border/spacing trio.
   Shared by the standalone settings sheet (home/book/skandh views) and the
   reader's own Settings tab so the two never drift apart. ---------------- */
function appearanceControlsHtml(){
  return `
    <div class="setting-row">
      <label>थीम</label>
      <div class="opt-row">
        ${['light','sepia','dark','custom'].map(t => `<button class="chip ${settings.theme===t?'active':''}" data-theme="${t}">${t}</button>`).join('')}
      </div>
      ${settings.theme==='custom' ? `
        <div class="opt-row" style="margin-top:.6rem">
          बैकग्राउंड <input type="color" id="custom-bg" value="${settings.customBg}">
          टेक्स्ट <input type="color" id="custom-text" value="${settings.customText}">
        </div>`: ''}
    </div>
    <div class="setting-row">
      <label>फॉन्ट</label>
      <select id="font-family">
        <option value="deva" ${settings.fontFamily==='deva'?'selected':''}>Devanagari (Tiro / Noto)</option>
        <option value="latin-serif" ${settings.fontFamily==='latin-serif'?'selected':''}>Serif (Merriweather)</option>
        <option value="latin-sans" ${settings.fontFamily==='latin-sans'?'selected':''}>Sans (Inter)</option>
      </select>
    </div>
    <div class="setting-row">
      <label>A फॉन्ट साइज़ A</label>
      <input type="range" id="font-size" min="0.9" max="2.2" step="0.05" value="${settings.fontSize}">
    </div>
    <div class="setting-row">
      <label>${ICON_BORDER} हाशिया</label>
      <input type="range" id="page-margin" min="0.5" max="3" step="0.1" value="${settings.pageMargin}">
    </div>
    <div class="setting-row">
      <label>${ICON_SPACING} पंक्ति-अन्तर</label>
      <input type="range" id="line-height" min="1.3" max="2.6" step="0.05" value="${settings.lineHeight}">
    </div>
    ${adminLoginHtml()}
  `;
}

/* ---------------- Login (Settings tab). The admin account gets edit buttons automatically after login. ---------------- */
function adminLoginHtml(){
  if(!window.vvIsAdmin || !vvAdminReadyYet()){
    return `<div class="setting-row admin-row"><label>${ICON_LOCK} लॉगिन</label><p class="admin-hint">लोड हो रहा है…</p></div>`;
  }
  if(vvIsAdmin()){
    return `
      <div class="setting-row admin-row">
        <label>${ICON_LOCK} लॉगिन हो गया है</label>
        <p class="admin-hint">अब हर श्लोक के पास ${ICON_EDIT} एडिट बटन दिखेगा — जो भी बदलोगे वह सबको दिखेगा।</p>
        <div class="opt-row">
          <button class="chip" id="admin-suggest-btn">सुझाव देखें</button>
          <button class="chip" id="admin-logout-btn">लॉगआउट</button>
        </div>
      </div>`;
  }
  return `
    <div class="setting-row admin-row">
      <label>${ICON_LOCK} लॉगिन / Login</label>
      <div class="admin-login-box">
        <input type="text" id="admin-username" placeholder="Username" autocomplete="username">
        <input type="password" id="admin-password" placeholder="Password" autocomplete="current-password">
        <button class="chip" id="admin-login-btn">लॉगिन</button>
      </div>
      <p class="admin-error" id="admin-error" hidden></p>
    </div>`;
}
function wireAdminLogin(container, onChange){
  const loginBtn = container.querySelector('#admin-login-btn');
  if(loginBtn){
    const doLogin = () => {
      const u = container.querySelector('#admin-username').value;
      const p = container.querySelector('#admin-password').value;
      loginBtn.disabled = true; loginBtn.textContent = '...';
      vvAdminLogin(u, p, (err) => {
        const errEl = container.querySelector('#admin-error');
        if(err){
          loginBtn.disabled = false; loginBtn.textContent = 'लॉगिन';
          errEl.textContent = err; errEl.hidden = false;
        } else {
          onChange(); // will re-render this panel via vvOnAdminStateChange too, but do it right away for snappiness
        }
      });
    };
    loginBtn.onclick = doLogin;
    container.querySelector('#admin-password').addEventListener('keydown', (e) => { if(e.key === 'Enter') doLogin(); });
  }
  const sugBtn = container.querySelector('#admin-suggest-btn');
  if(sugBtn) sugBtn.onclick = () => openSuggestionsSheet();
  const logoutBtn = container.querySelector('#admin-logout-btn');
  if(logoutBtn) logoutBtn.onclick = () => { vvAdminLogout(); onChange(); };
}

function wireAppearanceControls(container, onRebuildNeeded){
  wireAdminLogin(container, onRebuildNeeded);
  container.querySelectorAll('[data-theme]').forEach(b => b.onclick = () => { settings.theme = b.dataset.theme; saveSettings(settings); applySettingsToDOM(); onRebuildNeeded(); });
  const cbg = container.querySelector('#custom-bg'); if(cbg) cbg.oninput = () => { settings.customBg = cbg.value; saveSettings(settings); applySettingsToDOM(); };
  const ctx = container.querySelector('#custom-text'); if(ctx) ctx.oninput = () => { settings.customText = ctx.value; saveSettings(settings); applySettingsToDOM(); };
  const ff = container.querySelector('#font-family'); if(ff) ff.onchange = (e) => { settings.fontFamily = e.target.value; saveSettings(settings); applySettingsToDOM(); };

  // These three sliders each trigger a full-page reflow (hundreds of verse/
  // tika blocks reference the CSS vars they control) — rAF-throttle the
  // actual DOM update so dragging stays responsive instead of visibly
  // lagging behind the finger while still tracking every input tick.
  function throttledSlider(id, apply){
    const el = container.querySelector('#' + id);
    if(!el) return;
    let raf = null;
    el.oninput = (e) => {
      apply(e.target.value);
      if(raf) return;
      raf = requestAnimationFrame(() => { saveSettings(settings); applySettingsToDOM(); raf = null; });
    };
  }
  throttledSlider('font-size', v => settings.fontSize = parseFloat(v));
  throttledSlider('page-margin', v => settings.pageMargin = parseFloat(v));
  throttledSlider('line-height', v => settings.lineHeight = parseFloat(v));
}

/* ---------------- Settings sheet (standalone — home/book/skandh views) ---------------- */
function openSettingsSheet(){
  const overlay = document.createElement('div');
  overlay.className = 'sheet-overlay';
  overlay.innerHTML = `
    <div class="sheet">
      <button class="close-x">${ICON_CLOSE}</button>
      <h2>${ICON_SETTINGS} रीडिंग सेटिंग्स</h2>
      ${appearanceControlsHtml()}
      <div class="setting-row">
        <label>भाषाएँ / Languages</label>
        <div class="opt-row">
          ${['sa','hi','en'].map(l => `<button class="chip ${settings.langs[l]?'active':''}" data-lang="${l}">${({sa:'संस्कृत',hi:'हिन्दी',en:'English'})[l]}</button>`).join('')}
        </div>
      </div>

      <div class="setting-row">
        <label>पेज डिवाइडर / Page dividers (scroll mode)</label>
        <div class="opt-row">
          <button class="chip ${settings.pageDividers?'active':''}" id="toggle-dividers">${settings.pageDividers?'चालू / On':'बंद / Off'}</button>
        </div>
      </div>

      <div class="setting-row">
        <label>टीकाएँ / Commentaries — इन्हें दिखाने के लिए "टीका मोड" चुनें</label>
        <div class="tika-list">
          ${tikaDefs().map(t => `
            <label class="tika-row ${t.available?'':'disabled'}">
              <input type="checkbox" data-tika="${t.key}" ${settings.tikas[t.key]?'checked':''} ${t.available?'':'disabled'}>
              <span class="t-label">${t.label}</span>
              <span class="t-sub">${t.sub}</span>
            </label>`).join('')}
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(overlay);
  overlay.addEventListener('click', (e) => { if(e.target === overlay) close(); });
  overlay.querySelector('.close-x').onclick = close;
  function close(){ overlay.remove(); refreshReaderIfOpen(); }
  function rebuild(){ close(); openSettingsSheet(); }

  wireAppearanceControls(overlay, rebuild);
  overlay.querySelectorAll('[data-lang]').forEach(b => b.onclick = () => {
    const l = b.dataset.lang; settings.langs[l] = !settings.langs[l]; saveSettings(settings); rebuild();
  });
  const dv = overlay.querySelector('#toggle-dividers');
  if(dv) dv.onclick = () => { settings.pageDividers = !settings.pageDividers; saveSettings(settings); rebuild(); };
  overlay.querySelectorAll('[data-tika]').forEach(cb => cb.onchange = () => {
    settings.tikas[cb.dataset.tika] = cb.checked;
    // Ticking a tika should show it immediately — don't make the user separately
    // hunt for a mode switch in another menu just to see what they just selected.
    if(cb.checked) settings.contentMode = 'tika';
    saveSettings(settings);   // reader refreshes once, when the sheet closes
  });
}
function refreshReaderIfOpen(){ if(window.__vvRenderReader) window.__vvRenderReader(); else render(); }

/* ---------------- Reformat tool ---------------- */
function renderReformat(app){
  app.innerHTML = `
    <div class="topbar">
      <button class="back-btn" id="btn-back">${ICON_CHEVRON_LEFT}</button>
      <h1>${ICON_WAND} लेख पठन</h1>
      <button class="icon-btn" id="btn-settings">${ICON_SETTINGS}</button>
    </div>
    <div class="reformat-wrap">
      <p class="rf-intro">किसी भी लेख का लिंक यहाँ डालिए। लेख विज्ञापन और मेनू हटाकर
      साफ़ रूप में खुलेगा, जहाँ उसे पढ़ भी सकते हैं और सुन भी सकते हैं।</p>
      <div class="rf-field">
        <label for="rf-url">लेख का लिंक</label>
        <input type="text" id="rf-url" placeholder="https://..." inputmode="url" autocomplete="off">
      </div>
      <p class="rf-or">अथवा</p>
      <div class="rf-field">
        <label for="rf-text">सीधे पाठ</label>
        <textarea id="rf-text" placeholder="लेख का पाठ यहाँ पेस्ट कीजिए"></textarea>
      </div>
      <div class="rf-actions">
        <button class="primary-btn" id="rf-go">${ICON_BOOK_READ} पढ़ने के लिए खोलें</button>
      </div>
      <div class="status-note" id="rf-status"></div>
      <div id="rf-output"></div>
    </div>
  `;
  wireTopbar(app);
  app.querySelector('#rf-go').onclick = async () => {
    const url = app.querySelector('#rf-url').value.trim();
    const status = app.querySelector('#rf-status');
    let text = app.querySelector('#rf-text').value.trim();
    let title = null;
    if(url){
      status.textContent = 'लिंक से पाठ लाया जा रहा है…';
      try{
        const res = await fetch('https://r.jina.ai/' + url);
        if(!res.ok) throw new Error('fetch failed');
        const raw = await res.text();
        // r.jina.ai prefixes the real article with its own metadata block
        // (Title:, URL Source:, Published Time:, Markdown Content:) — pull
        // the title out to show as a heading, drop the rest of the preamble.
        const parsed = parseJinaArticle(raw);
        title = parsed.title;
        text = parsed.body;
        status.textContent = 'पाठ मिल गया, खोला जा रहा है…';
      }catch(e){
        status.textContent = 'इस लिंक से पाठ नहीं आ सका। कृपया लेख का पाठ सीधे नीचे पेस्ट कीजिए।';
        return;
      }
    }
    if(!text){ status.textContent = 'कृपया लिंक या पाठ दीजिए।'; return; }
    let paras = text.split(/\n{2,}|\r?\n/).map(p=>p.trim()).filter(Boolean).filter(p => !isBoilerplatePara(p));
    // Some pages (mainly lead-gen/enrollment sites) flatten an entire <select>
    // dropdown or multi-step form into dozens/hundreds of one-word "paragraphs"
    // (country names, year lists, form field labels) — no single line looks
    // like nav/an ad on its own, but a long RUN of very short, unpunctuated
    // lines back-to-back never happens in real prose. Sweep those runs out.
    paras = dropFragmentRuns(paras, 6);
    // Some articles' own first heading just repeats the page title (jina puts
    // the same string in both the Title: field and as the body's own "# ...")
    // — drop that echo so the title isn't shown twice in a row.
    if(title && paras.length){
      const firstPlain = paras[0].replace(/^#{1,6}\s+/, '').replace(/\*\*/g, '').trim();
      if(firstPlain.toLowerCase() === title.toLowerCase()) paras.shift();
    }
    // Once we hit real site-footer/cookie-consent-banner chrome, everything
    // after it is guaranteed non-article — cut there rather than trying to
    // pattern-match every individual footer widget line. Only honored once
    // some real content has already accumulated, so a false hit near the very
    // top (rare, but possible) can't wipe out the whole article.
    let cutAt = -1, charsSoFar = 0;
    for(let i = 0; i < paras.length; i++){
      if(isHardStopPara(paras[i]) && charsSoFar > 400){ cutAt = i; break; }
      charsSoFar += paras[i].length;
    }
    if(cutAt !== -1) paras = paras.slice(0, cutAt);
    if(!paras.length){ status.textContent = 'कोई अनुच्छेद नहीं मिला।'; return; }
    // Opens in the SAME reader engine as the Gita/Bhagavata (card mode, both
    // paginated sub-modes, the vertical scroll pad, the bottom scrub-bar —
    // all of it for free, no separate implementation to keep in sync) by
    // building one throwaway "book" with a single chapter, one verse per
    // paragraph. Lives only in this browser's localStorage — never sent to
    // Firestore — so pasting a long article never touches the cloud database.
    const book = buildReformatBook(paras, title);
    BOOKS.reformat = book;
    saveReformatBook(book);
    // Default a freshly-formatted article to page mode with vertical
    // scrolling on, per explicit ask — reading mode is a single shared
    // setting (not per-book), so this does carry over to whatever's read
    // next too, same as every other appearance setting already does.
    settings.readingMode = 'paginated';
    settings.paginatedVertical = true;
    saveSettings(settings);
    navigate('#/book/reformat/read');
  };
}
function buildReformatBook(paras, articleTitle){
  // No generic "Formatted text"/"Pasted text" placeholder label — the
  // topbar/bookmark title is the article's own real title when we have one,
  // or just blank when reading raw pasted text (nothing meaningful to show).
  const title = { hi: articleTitle || '', en: articleTitle || '' };
  // Escaped first (this text can come from a fetched URL — untrusted
  // third-party content — and verseCardHtml()/verseFlowHtml() insert `hi`
  // straight into innerHTML), THEN a minimal markdown pass converts
  // **bold**/*italic*/# headings into real tags — safe because it only ever
  // inserts fixed <b>/<i> tags, never re-parses user content as markup.
  const verses = paras.map((p, i) => ({
    num: i + 1,
    hi: mdBlockToHtml(escapeHtml(p)),
    // No natural "verse number" for an arbitrary paragraph of prose —
    // renderers skip the श्लोक N / sup-number badge for these and show a
    // plain page number instead (see noNum handling in reader.js).
    noNum: true
  }));
  if(articleTitle){
    // Kept in its own tagged span (rf-title, see style.css) instead of being
    // funneled through mdBlockToHtml's generic heading handling — the page
    // title should read bigger/bolder than an in-article heading, not the same.
    verses.unshift({ num: 0, hi: `<b class="rf-title">${mdInline(escapeHtml(articleTitle))}</b>`, noNum: true });
  }
  return {
    id: 'reformat',
    title,
    tagline: { hi: 'यह पाठ केवल आपके ब्राउज़र में सेव है' },
    languages: ['hi'],
    hasSkandh: false,
    adhyayCount: 1,
    adhyays: { '1': { title, verses } }
  };
}
function parseJinaArticle(raw){
  const titleMatch = raw.match(/^Title:\s*(.+)$/m);
  const contentMatch = raw.match(/Markdown Content:\s*\n([\s\S]*)$/);
  let body = (contentMatch ? contentMatch[1] : raw).trim();
  // Defensive: if the Markdown Content: marker wasn't found (format drift,
  // fetch error page, etc.) `body` falls back to the whole raw response —
  // which starts with the same Title:/URL Source:/Published Time: preamble
  // already pulled out above. Left in, that preamble becomes its own
  // paragraph and shows up literally as "Title: ..." in the reader. Strip
  // any such metadata lines (plus blank lines) ONLY from the very top, so a
  // real paragraph deeper in the article that happens to start with one of
  // these words is never touched.
  const lines = body.split('\n');
  let i = 0;
  while(i < lines.length){
    const line = lines[i].trim();
    if(line === '' || /^(Title|URL Source|Published Time|Warning|Markdown Content):/i.test(line)){ i++; continue; }
    break;
  }
  body = lines.slice(i).join('\n').trim();
  return { title: titleMatch ? titleMatch[1].trim() : null, body };
}
// r.jina.ai's readability extraction is usually clean, but on pages where it
// falls back to a raw scrape (404s, JS-only pages, sites its heuristics don't
// suit) whole nav menus, "sign up"/newsletter/cookie banners, share-this
// rows and related-article teaser links leak straight into the "paragraphs"
// (each is its own line after the split in the click handler above). Real
// prose is never JUST a bare link or one of these UI labels on its own line,
// so this is high-precision even though it's just a heuristic.
const BOILERPLATE_WHOLE_RE = /^(menu|search|close|tags?|comments?|related|related articles?|popular topics?|share|share this|share this article|advertisement|sponsored|sponsored content|submit|submit search form|search form|back accept ?&? ?submit|accept ?&? ?submit|enter your email|email address)$/i;
const BOILERPLATE_PREFIX_RE = /^(sign up|sign in|log ?in|subscribe|newsletter|we use cookies|accept cookies|cookie (settings|policy|notice)|skip to (main )?content|follow us|remember me|join medium|get .+('s|’s) stories in your inbox)/i;
function isBoilerplatePara(p){
  const t = p.trim();
  if(!t) return true;
  if(/^[-*_\s]{3,}$/.test(t)) return true; // "* * *" / "---" style dividers
  if(/^\[!\[[^\]]*\]\([^)]*\)\]\([^)]*\)\.?$/.test(t)) return true; // logo/banner image wrapped in a link

  // Strip a leading bullet/number-list marker, then remove EVERY markdown
  // link/image construct entirely (not just its label). Real prose that
  // happens to contain a link always has substantial text left outside the
  // brackets; a nav item, breadcrumb crumb, or table-of-contents entry has
  // nothing left over but maybe a stray "/" — no matter how long its own
  // label text is (a plain word-count check would miss a heading-length nav
  // label like a breadcrumb's own category name).
  const noPrefix = t.replace(/^(\*|-|\d{1,3}\.)\s+/, '');
  const hadLink = /!?\[[^\]]*\]\([^)]+\)/.test(noPrefix);
  if(hadLink){
    const remainder = noPrefix.replace(/!?\[[^\]]*\]\([^)]+\)/g, '').replace(/[\s/:.\-–—]+/g, '');
    if(remainder.length <= 2) return true;
  }
  // Breadcrumb crumb with no link at all (the last crumb = current page,
  // just repeats the title) — short, numbered, no sentence-ending punctuation.
  if(!hadLink && /^\d{1,2}\.\s+\S/.test(t)){
    const rest = t.replace(/^\d{1,2}\.\s+/, '').trim();
    if(!/[.!?]$/.test(rest) && rest.split(/\s+/).length <= 10) return true;
  }
  if(BOILERPLATE_WHOLE_RE.test(t)) return true;
  if(BOILERPLATE_PREFIX_RE.test(t)) return true;
  return false;
}
// A line short enough (<=6 words) and unpunctuated enough (no sentence-ending
// ./!/?) to plausibly be one flattened <option>/form-field/menu entry rather
// than a fragment of real prose. One or two of these in a row can easily be
// genuine (a short aside, a one-word list item) — only a long unbroken RUN of
// them (see dropFragmentRuns) is treated as non-article content.
function isFragmentLine(t){
  const s = t.trim();
  const words = s.split(/\s+/).filter(Boolean);
  if(words.length > 6) return false;
  if(/[.!?]$/.test(s)) return false;
  return true;
}
function dropFragmentRuns(paras, runThreshold){
  const out = [];
  let i = 0;
  while(i < paras.length){
    if(isFragmentLine(paras[i])){
      let j = i;
      while(j < paras.length && isFragmentLine(paras[j])) j++;
      if((j - i) < runThreshold){ for(let k = i; k < j; k++) out.push(paras[k]); }
      i = j;
    }else{ out.push(paras[i]); i++; }
  }
  return out;
}
// Cookie-consent banners, share-widget rows, and related-article grids use
// near-identical boilerplate phrasing across most of the web (OneTrust-style
// consent centers especially) — once one of these shows up, the rest of the
// dump to the end of the page is guaranteed to be footer chrome, not article.
const HARD_STOP_RE = /^(share this( story| article)?|related articles?( in)?|related resources?|unlock your potential|manage (cookies? settings|consent preferences)|privacy\s*\/?\s*cookie disclaimer|do not sell my personal information|strictly necessary cookies|performance cookies|targeting cookies|social media cookies|cookie list|confirm my choices|sale of personal data)$/i;
function isHardStopPara(t){
  if(HARD_STOP_RE.test(t)) return true;
  if(/all rights reserved/i.test(t)) return true;
  if(/^©\s*\d{4}/.test(t)) return true;
  return false;
}
function mdBlockToHtml(escaped){
  const heading = escaped.match(/^#{1,6}\s+(.+)$/);
  if(heading) return `<b class="rf-heading">${mdInline(heading[1])}</b>`;
  return mdInline(escaped);
}
function mdInline(s){
  // Inline citation/source links (e.g. "According to [a 2023 study](url)...")
  // are common in real articles — left as raw markdown they'd show the whole
  // URL as ugly literal text in the middle of a sentence. Real, clickable
  // link, just the label visible, matching how any reader-mode view treats
  // them. (A paragraph that's NOTHING but a bare link was already dropped
  // earlier by isBoilerplatePara — this only runs on links sitting inside
  // real surrounding prose.)
  //
  // Links are pulled out into placeholders FIRST, before any emphasis
  // matching — a real URL can contain a literal, unescaped underscore
  // (e.g. ".../session-126062800181_1.html"; jina escapes SOME literal
  // underscores as "\_" but not ones sitting inside a URL like this one),
  // and the emphasis regexes below pair up underscores across the WHOLE
  // string. Left unprotected, that one stray URL underscore shifts which
  // underscore pairs with which for the rest of the paragraph, leaving a
  // later "_word_" only half-converted with one delimiter still visible as
  // literal text. Placeholders make the URL invisible to that scan; the
  // underscore/asterisk pair immediately around a placeholder (e.g. real
  // articles routinely italicize a linked publication name — `_[CNN](url)_`)
  // still matches correctly since the placeholder token sits right where the
  // link used to be.
  const links = [];
  let out = s.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, (_, label, url) => {
    links.push({ label, url });
    return `\x01L${links.length - 1}\x01`;
  });
  // Underscore emphasis (`_word_`, common for "_The Hindu_ reported...")
  // needs its own pass — asterisk-only handling left every one of these
  // with the literal underscores still visible. The `(?<!\\)` guards skip a
  // backslash-escaped `_`/`*` (unescaped again below) so an intentionally
  // literal one in running prose isn't mistaken for emphasis.
  out = out.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
    .replace(/__(.+?)__/g, '<b>$1</b>')
    .replace(/\*(.+?)\*/g, '<i>$1</i>')
    .replace(/(?<!\\)_(.+?)(?<!\\)_/g, '<i>$1</i>')
    .replace(/\\_/g, '_').replace(/\\\*/g, '*');
  return out.replace(/\x01L(\d+)\x01/g, (_, i) => {
    const { label, url } = links[Number(i)];
    return `<a class="rf-link" href="${url}" target="_blank" rel="noopener noreferrer">${label}</a>`;
  });
}
function saveReformatBook(book){
  try{ localStorage.setItem('vv_reformat_book', JSON.stringify(book)); }catch(e){ /* storage full/unavailable — book still works for this session */ }
}
function loadReformatBook(){
  try{ const raw = localStorage.getItem('vv_reformat_book'); return raw ? JSON.parse(raw) : null; }catch(e){ return null; }
}
function escapeHtml(s){ return s.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }

/* Swipe a bottom sheet down (from its top, when not scrolled) to close it. */
(function(){
  let sheet = null, y0 = 0, dy = 0;
  document.addEventListener('touchstart', e => {
    const s = e.target.closest && e.target.closest('.sheet');
    if(!s) { sheet = null; return; }
    for(let el = e.target; el && el !== s.parentNode; el = el.parentNode){ if(el.scrollTop > 0){ sheet = null; return; } }
    sheet = s; y0 = e.touches[0].clientY; dy = 0; s.style.transition = 'none';
  }, { passive: true });
  document.addEventListener('touchmove', e => {
    if(!sheet) return;
    dy = e.touches[0].clientY - y0;
    if(dy > 0 && sheet.scrollTop <= 0) sheet.style.transform = `translateY(${dy}px)`;
    else { sheet.style.transform = ''; if(dy < 0) sheet = null; }
  }, { passive: true });
  document.addEventListener('touchend', () => {
    if(!sheet) return;
    const s = sheet; sheet = null;
    s.style.transition = 'transform .18s ease';
    if(dy > 90){
      s.style.transform = 'translateY(100%)';
      setTimeout(() => {
        const ov = s.closest('.sheet-overlay');
        const x = ov && ov.querySelector('.close-x');
        if(x) x.click(); else if(ov) ov.remove();
      }, 170);
    } else s.style.transform = '';
  });
})();

/* Auto-update: if a newer build is deployed, reload once (address-bar Enter on a #hash URL doesn't reload) */
(function(){
  const meta = document.querySelector('meta[name="vv-build"]'); if(!meta) return;
  const mine = meta.content;
  async function check(){
    try{
      const r = await fetch('version.json?t=' + Date.now(), { cache: 'no-store' });
      const v = (await r.json()).build;
      if(v && String(v) !== mine && sessionStorage.getItem('vv_reloaded_for') !== String(v)){
        sessionStorage.setItem('vv_reloaded_for', String(v));
        location.reload();
      }
    }catch(e){}
  }
  check();
  document.addEventListener('visibilitychange', () => { if(document.visibilityState === 'visible') check(); });
})();

// AGLC4 spans, for the AGLC4 Complete style only. Formats pinpoints, places judges, and sorts and heads the bibliography.
// It changes what is printed, never what is stored in Zotero or in the Word document.
var STYLE_ID = "http://local.styles/aglc4-complete";
var original = null, patched = null, seen = new WeakSet();
var originalCluster = null, patchedCluster = null;

// Second number of a span: as few digits as possible, but both of the last two when they are 10 to 19.
function shortEnd(first, second) {
  let end = second;
  if (end.length < first.length) end = first.slice(0, first.length - end.length) + end; // typed short already, such as 42-9
  if (end.length !== first.length || Number(end) <= Number(first)) return second;
  let i = 0;
  while (i < end.length - 1 && end[i] === first[i]) i++;
  const teen = /1\d$/.test(end);
  return end.slice(teen ? Math.min(i, end.length - 2) : i);
}
const shorten = text => text.replace(/(^|[^\d.])(\d+)(\s*[-\u2013]\s*)(\d+)(?![\d.])/g, (m, before, a, dash, b) => before + a + dash + shortEnd(a, b));

const LIST = "\\d+(?:-\\d+)?(?:, \\d+(?:-\\d+)?)*";
const WHOLE = new RegExp("^" + LIST + "$"), WITH_JUDGE = new RegExp("^" + LIST + " \\(");
function rewrite(typed, label) {
  if (!typed.includes("-")) return typed;
  if (label === "page") { // the engine treats a span followed by a judge, such as 42-49 (Brennan J), as plain text
    if (!WITH_JUDGE.test(typed)) return typed;
    const at = typed.indexOf(" (");
    return shorten(typed.slice(0, at)).replace(/-/g, "\u2013") + typed.slice(at);
  }
  // Bracketed paragraphs are never shortened (r 1.1.7). The label is the same for "para 3", so those print as typed.
  // A span of decimals, such as 7.111-7.115, only needs its dash.
  if (label === "paragraph" && /^[\d., -]*\d\.\d[\d., -]*$/.test(typed)) return typed.replace(/-/g, "\u2013");
  if (["paragraph", "timestamp", "line"].includes(label) || !WHOLE.test(typed)) return typed;
  return shorten(typed).replace(/-/g, "\u2013");
}

// A judge typed in Suffix, such as (Brennan J), belongs before the short title (rr 1.4.4, 2.4.1).
const JUDGE_AFTER = /[\p{L}\u2019'-]{2,} (?:A?CJ|ACJ|C?J|JJ|JJA|A?JA|AJ|AJJ|AJA|AJJA|A?P|DP|VP|LJ|LJJ|LCJ|MR|VC|V-C|JSC|JJSC|PSC|DPSC|DCJ|FM)(?=$|[ ,])/u;
const JUDGE_BEFORE = /^(?:(?:Acting|Chief|Deputy|Senior|Presiding|Vice) )*(?:Judges?|Justices?|Magistrate|Commissioner|President|Vice-President|Member|Registrar|Master|Lords?|Lady|Baroness) \p{Lu}/u;

// Returns the pinpoint and suffix as they would be typed with the judge in the pinpoint box, or null to leave them alone.
function moveJudge(Item, item) {
  if (!Item || !item || Item.type !== "legal_case" || !Item["title-short"] || item.position) return null;
  if (typeof item.suffix !== "string" || typeof item.locator !== "string" || !item.locator.trim()) return null;
  const m = /^\s*(\(([^()]+)\))/.exec(item.suffix);
  if (!m || !(JUDGE_AFTER.test(m[2]) || JUDGE_BEFORE.test(m[2]))) return null;
  const typed = item.locator.trim(), label = item.label || "page";
  let pinpoint;
  if (label === "page") {
    if (typed.includes("\\") || (typed.includes("-") && !WHOLE.test(typed))) return null;
    pinpoint = shorten(typed).replace(/-/g, "\u2013");
  } else if (label === "paragraph" && WHOLE.test(typed)) {
    pinpoint = typed.replace(/\d+/g, "[$&]").replace(/-/g, "\u2013");
  } else return null;
  return { locator: pinpoint + " " + m[1], label: "page", suffix: item.suffix.slice(m[0].length) };
}

// ---- Pinpoints to legislation (rr 3.1.4, 3.1.5, 3.2, 3.4) ----
const ABBR = { section: ["s", "ss"], canon: ["reg", "regs"], equation: ["cl", "cls"], rule: ["r", "rr"], verse: ["ss", "ss"], folio: ["sch", "schs"],
  scene: ["div", "divs"], opus: ["ord", "ords"], issue: ["item", "items"], part: ["pt", "pts"], chapter: ["ch", "chs"], article: ["art", "arts"], "article-locator": ["art", "arts"], paragraph: ["para", "paras"] };
const LAWS = ["bill", "legislation", "map", "regulation", "standard", "treaty"];

// Which label Section stands for. The last telling word in the title decides, ignoring anything in brackets.
const REGULATIONS = /^Regulations?\s*\u2014|^Regulations (?!of )[a-z]/, RULES = /^Rules?\s*\u2014|^Rules (?!of )[a-z]/; // Regulation\u2014Mining Act 1973
const TELLING = /\b(?:Acts?|Codes?|Laws?|Constitution|Ordinances?|Charter|Instrument|Determination|Declaration|Order|Notice|Certificate|Principles|Proclamation|Direction|Regulations?|Rules?)\b/g;
function sectionLabel(Item) {
  let title = String(Item.title || "").replace(/<[^>]*>/g, ""), was;
  do { was = title; title = title.replace(/\([^()]*\)/g, " "); } while (title !== was);
  title = title.trim();
  if (Item.type === "bill") return /\b(Explanatory|Impact Statement|Statement of Compatibility)\b/i.test(title) ? "section" : "equation";
  // Canadian regulations use s (r 15.4). They have no jurisdiction in brackets, so nothing is assumed without one.
  const place = Item.type === "legislation" ? Item["container-title"] : Item["publisher-place"];
  if (!["legislation", "map", "regulation"].includes(Item.type) || !place || /^Can/i.test(place)) return "section";
  if (REGULATIONS.test(title)) return "canon";
  if (RULES.test(title)) return "rule";
  // In "Migration Regulations 1994 - Specification of ...", the part after the dash is the instrument.
  const pieces = title.split(/\s+[-\u2013\u2014]\s+/);
  while (pieces.length > 1 && /^(Erratum|Corrections?|Corrigendum|Amendments?)\b[^a-z]*$/i.test(pieces[pieces.length - 1])) pieces.pop();
  const last = (pieces[pieces.length - 1].match(TELLING) || []).pop() || "";
  return /^Reg/.test(last) ? "canon" : /^Rule/.test(last) ? "rule" : "section";
}

// Returns the pinpoint as it should print, with its abbreviation, or null to leave it to the style.
function lawPinpoint(Item, item) {
  if (!Item || !item || !LAWS.includes(Item.type) || typeof item.locator !== "string" || !ABBR[item.label]) return null;
  if (Item.jurisdiction || Item.volume || Item["chapter-number"]) return null; // United States and similar forms
  const typed = item.locator.trim();
  if (!typed) return null;
  // Everything from the first space and bracket, such as (definition of ...), is left as typed.
  const gap = /[^\s,]\s+\(/.exec(typed), at = gap ? gap.index + 1 : -1, core = at < 0 ? typed : typed.slice(0, at), tail = at < 0 ? "" : typed.slice(at);
  const label = item.label === "section" ? sectionLabel(Item) : item.label;
  const word = /(^|[\s,])[a-z]+(?:-[a-z]+)*\s/.exec(core + " "); // an abbreviation typed inside the pinpoint, such as sch 1
  const lead = (word ? core.slice(0, word.index) : core).replace(/[\s,]+$/, "");
  const parts = core.split(/\s*,\s*/).map(part => {
    if (/^\d+\s*[-\u2013]\s*\d+$/.test(part) && label !== "paragraph") part = shorten(part);
    return part.replace(/\\-/g, "\u0000").replace(/\s*[-\u2013]\s*(?=[\dA-Z(])/g, "\u2013").replace(/\u0000/g, "-");
  });
  const text = parts.join(", ") + tail;
  if (word && !lead) return text; // the abbreviation is already typed
  const many = /,|\u2013|[^\\]-/.test(lead);
  return ABBR[label][many ? 1 : 0] + " " + text;
}
const movePinpoint = (Item, item) => { const text = lawPinpoint(Item, item); return text && { locator: text, label: "page" }; };

function patchCluster(CSL) {
  originalCluster = CSL.getCitationCluster;
  patchedCluster = function (list) {
    const undo = [];
    if (patchedCluster && seen.has(this)) {
      for (const pair of list || []) {
        try {
          const next = moveJudge(pair[0], pair[1]) || movePinpoint(pair[0], pair[1]);
          if (next) { undo.push([pair[1], { ...pair[1] }, next]); Object.assign(pair[1], next); }
        } catch (e) {}
      }
    }
    try { return originalCluster.apply(this, arguments); }
    finally {
      for (const [item, was, next] of undo) for (const k in next) { if (k in was) item[k] = was[k]; else delete item[k]; }
    }
  };
  CSL.getCitationCluster = patchedCluster;
}

// ---- Bibliography (r 1.13) ----
const GROUPS = { 1: "Articles/Books/Reports", 2: "Cases", 3: "Legislation", 4: "Treaties", 5: "Other" };
// Types the style sorts by something other than a person. Their own sort text is used, without "the".
const NOT_BY_AUTHOR = ["bill", "broadcast", "entry-dictionary", "interview", "legal_case", "legislation", "motion_picture", "personal_communication", "regulation", "standard", "treaty"];
const collator = new Intl.Collator("en", { sensitivity: "base", numeric: true });

function words(text) {
  return String(text || "").replace(/<[^>]*>/g, "").replace(/['"\u2018\u2019\u201c\u201d.]/g, "").replace(/[^\p{L}\p{N}\p{M}]+/gu, " ").trim().split(" ").filter(Boolean);
}
const withoutThe = text => { const w = words(text); return w.length > 1 && /^the$/i.test(w[0]) ? w.slice(1) : w; };
function compareWords(a, b) {
  for (let i = 0; i < Math.min(a.length, b.length); i++) { const c = collator.compare(a[i], b[i]); if (c) return c; }
  return a.length - b.length;
}

function namesFor(Item) {
  const lists = Item.type === "hearing" ? ["contributor"] : Item.type === "map" || /^(entry-encyclopedia|software)$/.test(Item.type) ? ["author"]
    : /^(dataset|report)$/.test(Item.type) ? ["author", "editor"] : ["author", "editor", "translator"];
  if (NOT_BY_AUTHOR.includes(Item.type)) return null;
  for (const k of lists) if (Array.isArray(Item[k]) && Item[k].length) return Item[k];
  return null;
}
// First author by surname then first name. Each later author by first name then surname.
function nameKeys(names) {
  const keys = [];
  names.forEach((n, i) => {
    if (n.literal || !n.given) { keys.push(withoutThe(n.literal || [n["non-dropping-particle"], n.family].filter(Boolean).join(" ")), []); return; }
    const family = words([n["non-dropping-particle"], n.family].filter(Boolean).join(" "));
    const given = words([n.given, n["dropping-particle"], n.suffix].filter(Boolean).join(" "));
    keys.push(...(i ? [given, family] : [family, given]));
  });
  return keys;
}

function entryKey(engine, id) {
  const Item = engine.retrieveItem(id), reg = engine.registry.registry[id];
  const style = (reg && reg.sortkeys) || [];
  const names = namesFor(Item);
  return { group: (/[1-5]/.exec(style[0]) || ["5"])[0], names: names ? nameKeys(names) : [withoutThe(style[1] || Item.title)], title: withoutThe(Item.title), date: String(style[3] || "") };
}
function compareEntries(a, b) {
  let c = a.group.localeCompare(b.group);
  for (let i = 0; !c && i < Math.max(a.names.length, b.names.length); i++) {
    if (!a.names[i]) return -1; // the work with fewer authors comes first
    if (!b.names[i]) return 1;
    c = compareWords(a.names[i], b.names[i]);
  }
  return c || compareWords(a.title, b.title) || collator.compare(a.date, b.date);
}

function sortBibliography(engine, bib) {
  if (!bib || !bib[0] || !bib[1] || bib[0].entry_ids.length !== bib[1].length || bib[0].entry_ids.some(x => x.length !== 1)) return bib;
  const rows = bib[0].entry_ids.map((ids, i) => ({ ids, text: bib[1][i], key: entryKey(engine, ids[0]), i }));
  rows.sort((a, b) => compareEntries(a.key, b.key) || a.i - b.i);
  bib[0].entry_ids = rows.map(r => r.ids);
  bib[1] = rows.map(r => r.text);
  return bib;
}

// Headings are lettered in order, so a missing section leaves no gap. One section on its own gets no heading.
function addHeadings(engine, bib, format) {
  if (!bib || !bib[1] || (format !== "rtf" && format !== "html") || bib[0].entry_ids.length !== bib[1].length) return bib;
  const groups = bib[0].entry_ids.map(ids => entryKey(engine, ids[0]).group);
  if (new Set(groups).size < 2) return bib;
  let n = 0;
  const out = bib[1].map((text, i) => {
    if (groups[i] === groups[i - 1]) return text;
    const letter = String.fromCharCode(65 + n++), name = GROUPS[groups[i]] || GROUPS[5];
    // Zotero resets paragraph alignment in Word, so the heading is centred with an alignment tab, which is text.
    return format === "rtf" ? "{\\pmartabqc }" + letter + "  {\\i " + name + "}\\\r\n" + text
      : '  <div class="csl-entry">' + letter + "&#160;&#160;<i>" + name + "</i></div>\n" + text;
  });
  return [bib[0], out];
}

let updating = 0, undoBibliography = null;
function patchBibliography() {
  const S = Zotero.Integration.Session.prototype, B = Zotero.Integration.Bibliography.prototype;
  const update = S._updateDocument, get = B.getCiteprocBibliography;
  // Headings go in only while the document is being updated, never into the bibliography editor.
  const newUpdate = async function () { updating++; try { return await update.apply(this, arguments); } finally { updating--; } };
  const newGet = function (engine) {
    const bib = get.apply(this, arguments);
    if (!patched || !updating || !seen.has(engine)) return bib;
    try { return addHeadings(engine, bib, engine.opt.mode); } catch (e) { Zotero.logError(e); return bib; }
  };
  S._updateDocument = newUpdate; B.getCiteprocBibliography = newGet;
  undoBibliography = () => {
    if (S._updateDocument === newUpdate) S._updateDocument = update;
    if (B.getCiteprocBibliography === newGet) B.getCiteprocBibliography = get;
  };
}

// An open document keeps its engine in memory. Forget those, so the next refresh makes a fresh one.
function clearSessions() {
  const sessions = Zotero.Integration.sessions || {};
  for (const id of Object.keys(sessions)) {
    const data = sessions[id] && sessions[id].data;
    const busy = Zotero.Integration.currentDoc && sessions[id] === Zotero.Integration.currentSession;
    if (data && data.style && data.style.styleID === STYLE_ID && !busy) delete sessions[id];
  }
}

function patchEngine(engine) {
  if (!engine || seen.has(engine) || !engine.fun || !engine.fun.page_mangler) return engine;
  seen.add(engine);
  const mangler = engine.fun.page_mangler;
  engine.fun.page_mangler = text => {
    const out = mangler(text);
    try { return patched ? shorten(out) : out; } catch (e) { return out; }
  };
  const makeBibliography = engine.makeBibliography;
  engine.makeBibliography = function () {
    const bib = makeBibliography.apply(this, arguments);
    if (!patched) return bib;
    try { return sortBibliography(this, bib); } catch (e) { return bib; }
  };
  const processNumber = engine.processNumber;
  engine.processNumber = function (node, item, variable) {
    const typed = item && variable === "locator" && item.locator;
    let next = typed;
    if (patched && typeof typed === "string") {
      try { next = rewrite(typed, item.label || "page"); } catch (e) { next = typed; }
    }
    if (next === typed) return processNumber.apply(this, arguments);
    item.locator = next;
    try { return processNumber.apply(this, arguments); }
    finally { item.locator = typed; }
  };
  return engine;
}

function clearCache() {
  const style = Zotero.Styles.get(STYLE_ID);
  if (style && style.clearEngineCache) style.clearEngineCache();
}

async function startup() {
  await Zotero.initializationPromise;
  original = Zotero.Style.prototype.getCiteProc;
  patched = function () {
    const engine = original.apply(this, arguments);
    return this.styleID === STYLE_ID ? patchEngine(engine) : engine;
  };
  Zotero.Style.prototype.getCiteProc = patched;
  patchCluster(Zotero.CiteProc.CSL);
  try { patchBibliography(); } catch (e) { Zotero.logError(e); }
  try { await Zotero.Styles.init(); clearCache(); clearSessions(); } catch (e) { Zotero.logError(e); }
}

function shutdown() {
  if (original && Zotero.Style.prototype.getCiteProc === patched) Zotero.Style.prototype.getCiteProc = original;
  patched = null;
  if (originalCluster && Zotero.CiteProc.CSL.getCitationCluster === patchedCluster) Zotero.CiteProc.CSL.getCitationCluster = originalCluster;
  patchedCluster = null;
  if (undoBibliography) { undoBibliography(); undoBibliography = null; }
  try { clearCache(); clearSessions(); } catch (e) { Zotero.logError(e); }
}
function install() {}
function uninstall() {}

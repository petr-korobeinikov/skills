#!/usr/bin/env node
// SEO audit of a built Hugo site (part of the hugo-seo skill). No dependencies.
//
// usage: node audit.mjs --root <build dir> --base <baseURL>
//          [--default-lang en] [--lang ru=/ru/ ...] [--taxonomy tags,categories]
//          [--json <out.json>] [--top 8]
//
// Reads every *.html under --root, skips alias redirects (meta http-equiv=refresh),
// sorts each page into a kind (home, section, page, taxonomy, term, pager, 404) from its URL,
// and reports: <html lang> vs the language subtree, <title> and description duplicates by kind
// (pager sequences apart), description length, language and equality with the title, h1 count,
// canonical, hreflang reciprocity, robots meta, RSS link, JSON-LD (parse errors, @type),
// Open Graph / Twitter, icons/manifest, <img> without alt, <main> word count per kind,
// regular pages linked from each term page, and the sitemap(s): noindex entries,
// URLs outside the sitemap's own directory, alternates vs head hreflang.
// It reports facts only; references/rules.md says which of them are gaps.

import { readFileSync, readdirSync, statSync, writeFileSync, existsSync } from "node:fs";
import { join, relative, sep } from "node:path";

// ---------- args ----------
const args = process.argv.slice(2);
const USAGE = "usage: node audit.mjs --root <build dir> --base <baseURL> [--default-lang en] [--lang ru=/ru/ ...]\n" +
  "         [--taxonomy tags,categories] [--json out.json] [--top 8]";
const opt = { root: null, base: null, defaultLang: "en", langList: [], taxonomyList: ["tags", "categories"], json: null, top: 8 };
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === "-h" || a === "--help") { console.log(USAGE); process.exit(0); }
  if (!a.startsWith("--")) {
    console.error(`positional argument ${a}: the build dir is given as --root <dir>\n${USAGE}`);
    process.exit(2);
  }
  if ((i + 1 >= args.length || args[i + 1].startsWith("--"))) {
    console.error(`${a} needs a value\n${USAGE}`);
    process.exit(2);
  }
  if (a === "--root") opt.root = args[++i];
  else if (a === "--base") opt.base = args[++i];
  else if (a === "--default-lang") opt.defaultLang = args[++i];
  else if (a === "--lang") {
    const [lang, prefix] = args[++i].split("=");
    opt.langList.push({ lang, prefix });
  } else if (a === "--taxonomy") opt.taxonomyList = args[++i].split(",").map((t) => t.trim()).filter(Boolean);
  else if (a === "--json") opt.json = args[++i];
  else if (a === "--top") opt.top = Number(args[++i]);
  else {
    console.error(`unknown argument ${a}\n${USAGE}`);
    process.exit(2);
  }
}
if (!opt.root || !opt.base) {
  console.error(USAGE);
  process.exit(2);
}
const base = opt.base.replace(/\/+$/, "");
opt.langList.sort((a, b) => b.prefix.length - a.prefix.length);

// ---------- entities ----------
const NAMED = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", ndash: "–", mdash: "—",
  laquo: "«", raquo: "»", hellip: "…", middot: "·", rsquo: "’", lsquo: "‘",
  ldquo: "“", rdquo: "”", bdquo: "„", copy: "©", reg: "®", trade: "™",
  times: "×", larr: "←", rarr: "→", nearr: "↗", shy: "­", thinsp: " ",
  ensp: " ", emsp: " ", bull: "•", deg: "°", minus: "−", nbhy: "‑",
};
function decode(s) {
  return s.replace(/&(#x[0-9a-fA-F]+|#[0-9]+|[A-Za-z][A-Za-z0-9]*);/g, (m, body) => {
    if (body[0] === "#") {
      const cp = body[1] === "x" || body[1] === "X" ? parseInt(body.slice(2), 16) : parseInt(body.slice(1), 10);
      return Number.isFinite(cp) ? String.fromCodePoint(cp) : m;
    }
    return Object.hasOwn(NAMED, body) ? NAMED[body] : m;
  });
}
const cpLen = (s) => [...s].length;
const clip = (s, n = 110) => (cpLen(s) > n ? [...s].slice(0, n).join("") + "…" : s);

// ---------- tiny HTML tokenizer (handles unquoted attributes of minified output) ----------
const RAW = new Set(["script", "style", "textarea", "title"]);
function tokenize(html) {
  const lower = html.toLowerCase();
  const tokens = [];
  const n = html.length;
  let i = 0;
  while (i < n) {
    const lt = html.indexOf("<", i);
    if (lt < 0) { tokens.push({ type: "text", text: html.slice(i) }); break; }
    if (lt > i) tokens.push({ type: "text", text: html.slice(i, lt) });
    if (html.startsWith("<!--", lt)) { const e = html.indexOf("-->", lt + 4); i = e < 0 ? n : e + 3; continue; }
    if (html[lt + 1] === "!" || html[lt + 1] === "?") { const e = html.indexOf(">", lt); i = e < 0 ? n : e + 1; continue; }
    let j = lt + 1;
    let closing = false;
    if (html[j] === "/") { closing = true; j++; }
    const m = /^[A-Za-z][A-Za-z0-9:-]*/.exec(html.slice(j, j + 64));
    if (!m) { tokens.push({ type: "text", text: "<" }); i = lt + 1; continue; }
    const name = m[0].toLowerCase();
    j += m[0].length;
    const attrs = {};
    while (j < n) {
      while (j < n && /\s/.test(html[j])) j++;
      if (j >= n) break;
      if (html[j] === ">") { j++; break; }
      if (html[j] === "/") { j++; continue; }
      let k = j;
      while (k < n && !/[\s=>]/.test(html[k]) && !(html[k] === "/" && html[k + 1] === ">")) k++;
      const an = html.slice(j, k).toLowerCase();
      j = k;
      while (j < n && /\s/.test(html[j])) j++;
      let val = "";
      let hasVal = false;
      if (html[j] === "=") {
        hasVal = true;
        j++;
        while (j < n && /\s/.test(html[j])) j++;
        if (html[j] === '"' || html[j] === "'") {
          const q = html[j];
          const e = html.indexOf(q, j + 1);
          val = html.slice(j + 1, e < 0 ? n : e);
          j = e < 0 ? n : e + 1;
        } else {
          let e = j;
          while (e < n && !/[\s>]/.test(html[e])) e++;
          val = html.slice(j, e);
          j = e;
        }
      }
      if (an && !Object.hasOwn(attrs, an)) attrs[an] = hasVal ? decode(val) : "";
      if (k === j && !hasVal && an === "") j++; // safety
    }
    tokens.push({ type: closing ? "end" : "start", name, attrs });
    i = j;
    if (!closing && RAW.has(name)) {
      const e = lower.indexOf("</" + name, i);
      tokens.push({ type: "raw", name, text: html.slice(i, e < 0 ? n : e) });
      i = e < 0 ? n : e;
    }
  }
  return tokens;
}

function parsePage(html) {
  const tokens = tokenize(html);
  const page = {
    htmlLang: null, titleList: [], metaList: [], linkList: [], scriptList: [],
    h1List: [], imgList: [], isAlias: false, headH1: 0, mainText: "", mainHrefList: [],
  };
  let inHead = false, seenHead = false, svgDepth = 0, h1Depth = 0, h1Text = "", mainDepth = 0;
  let pendingScript = null;
  for (const t of tokens) {
    if (t.type === "text" && mainDepth > 0) page.mainText += t.text + " ";
    if (t.type === "start" && t.name === "main") mainDepth++;
    if (t.type === "end" && t.name === "main") mainDepth = Math.max(0, mainDepth - 1);
    if (t.type === "start") {
      if (t.name === "html" && page.htmlLang === null) page.htmlLang = Object.hasOwn(t.attrs, "lang") ? t.attrs.lang : "";
      else if (t.name === "head") { inHead = true; seenHead = true; }
      else if (t.name === "body") inHead = false;
      else if (t.name === "svg") svgDepth++;
      else if (t.name === "meta") {
        page.metaList.push({ ...t.attrs, inHead });
        if ((t.attrs["http-equiv"] || "").toLowerCase() === "refresh") page.isAlias = true;
      } else if (t.name === "link") page.linkList.push({ ...t.attrs, inHead });
      else if (t.name === "script") pendingScript = { ...t.attrs, inHead };
      else if (t.name === "h1") { if (h1Depth === 0) h1Text = ""; h1Depth++; page.h1List.push(null); }
      else if (t.name === "a" && mainDepth > 0 && t.attrs.href) page.mainHrefList.push(t.attrs.href);
      else if (t.name === "img") page.imgList.push({ src: t.attrs.src ?? "", hasAlt: Object.hasOwn(t.attrs, "alt"), alt: t.attrs.alt });
    } else if (t.type === "end") {
      if (t.name === "head") inHead = false;
      else if (t.name === "svg") svgDepth = Math.max(0, svgDepth - 1);
      else if (t.name === "h1" && h1Depth > 0) {
        h1Depth--;
        if (h1Depth === 0) page.h1List[page.h1List.length - 1] = decode(h1Text).replace(/[ \t\n\r\f]+/g, " ").trim();
      }
    } else if (t.type === "raw") {
      if (t.name === "title" && svgDepth === 0 && (inHead || !seenHead)) page.titleList.push(decode(t.text).replace(/[ \t\n\r\f]+/g, " ").trim());
      if (t.name === "script" && pendingScript) { page.scriptList.push({ ...pendingScript, rawLength: t.text.length, raw: t.text }); pendingScript = null; }
      if (h1Depth > 0) h1Text += t.text;
    } else if (t.type === "text") {
      if (h1Depth > 0) h1Text += t.text;
    }
  }
  return page;
}

// ---------- walk ----------
function walk(dir, out = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, entry.name);
    if (entry.isDirectory()) walk(p, out);
    else if (entry.isFile() && entry.name.endsWith(".html")) out.push(p);
  }
  return out;
}
const toPosix = (p) => p.split(sep).join("/");
function urlPathOf(rel) {
  if (rel === "index.html") return "/";
  if (rel.endsWith("/index.html")) return "/" + rel.slice(0, -"index.html".length);
  return "/" + rel;
}
function expectedLangOf(urlPath) {
  for (const { lang, prefix } of opt.langList) if (urlPath.startsWith(prefix)) return lang;
  return opt.defaultLang;
}
const primary = (code) => (code || "").toLowerCase().split(/[-_]/)[0];

const fileList = walk(opt.root).sort();
const pageList = [];
const aliasList = [];
for (const file of fileList) {
  const rel = toPosix(relative(opt.root, file));
  const html = readFileSync(file, "utf8");
  const p = parsePage(html);
  const urlPath = urlPathOf(rel);
  const rec = { rel, urlPath, url: base + urlPath, expectedLang: expectedLangOf(urlPath), ...p };
  if (p.isAlias) {
    const refresh = p.metaList.find((m) => (m["http-equiv"] || "").toLowerCase() === "refresh");
    aliasList.push({ rel, url: rec.url, target: (refresh?.content || "").replace(/^\s*\d+\s*;\s*url=/i, "") });
  } else pageList.push(rec);
}
const pageByUrl = new Map(pageList.map((p) => [p.url, p]));
const aliasByUrl = new Map(aliasList.map((a) => [a.url, a]));

// ---------- page kind, from the URL alone ----------
// Hugo writes no kind into the HTML. home: a language root; pager: /…/page/N/;
// taxonomy and term: under a --taxonomy segment; section: a page other built pages sit below;
// page: everything else (regular pages). seqRoot ties a pager sequence to its page 1.
const PAGER = /^(.*\/)page\/\d+\/$/;
const langRootOf = (urlPath) => opt.langList.find(({ prefix }) => urlPath.startsWith(prefix))?.prefix ?? "/";
const urlPathSet = new Set(pageList.map((p) => p.urlPath));
const hasChildren = (urlPath) => {
  for (const q of urlPathSet) if (q !== urlPath && q.startsWith(urlPath) && !PAGER.test(q.slice(urlPath.length - 1))) return true;
  return false;
};
for (const p of pageList) {
  const pager = PAGER.exec(p.urlPath);
  p.seqRoot = pager ? pager[1] : p.urlPath;
  const segList = p.seqRoot.slice(langRootOf(p.seqRoot).length).split("/").filter(Boolean);
  p.section = segList[0] ?? "";
  if (/(^|\/)404\.html$/.test(p.urlPath)) p.kind = "404";
  else if (pager) p.kind = "pager";
  else if (segList.length === 0) p.kind = "home";
  else if (opt.taxonomyList.includes(segList[0])) p.kind = segList.length === 1 ? "taxonomy" : "term";
  else if (p.urlPath.endsWith("/") && hasChildren(p.urlPath)) p.kind = "section";
  else p.kind = "page";
}
const kindLabel = (p) => (["page", "section", "term", "pager"].includes(p.kind) && p.section ? `${p.kind}(${p.section})` : p.kind);

// ---------- derive per-page fields ----------
const metaOf = (p, key, val) => p.metaList.filter((m) => m.inHead && (m[key] || "").toLowerCase() === val);
const relHas = (l, r) => (l.rel || "").toLowerCase().split(/\s+/).includes(r);
for (const p of pageList) {
  p.descList = metaOf(p, "name", "description").map((m) => m.content ?? "");
  p.desc = p.descList[0];
  p.ogDesc = metaOf(p, "property", "og:description")[0]?.content;
  p.ogTitle = metaOf(p, "property", "og:title")[0]?.content;
  p.ogUrl = metaOf(p, "property", "og:url")[0]?.content;
  p.ogImage = metaOf(p, "property", "og:image")[0]?.content;
  p.ogType = metaOf(p, "property", "og:type")[0]?.content;
  p.ogLocale = metaOf(p, "property", "og:locale")[0]?.content;
  p.twitterCard = metaOf(p, "name", "twitter:card")[0]?.content;
  p.robotsList = p.metaList.filter((m) => ["robots", "googlebot", "yandex"].includes((m.name || "").toLowerCase())).map((m) => `${m.name}=${m.content}`);
  p.canonicalList = p.linkList.filter((l) => l.inHead && relHas(l, "canonical")).map((l) => l.href);
  p.hreflangList = p.linkList.filter((l) => l.inHead && relHas(l, "alternate") && Object.hasOwn(l, "hreflang")).map((l) => ({ code: l.hreflang, href: l.href }));
  p.rssList = p.linkList.filter((l) => l.inHead && relHas(l, "alternate") && /rss|atom/i.test(l.type || "")).map((l) => l.href);
  p.iconList = p.linkList.filter((l) => l.inHead && (relHas(l, "icon") || relHas(l, "apple-touch-icon"))).map((l) => `${l.rel} ${l.href}`);
  p.manifestList = p.linkList.filter((l) => l.inHead && relHas(l, "manifest")).map((l) => l.href);
  p.jsonLdList = p.scriptList.filter((s) => (s.type || "").toLowerCase() === "application/ld+json");
  p.title = p.titleList[0];
  p.h1Count = p.h1List.length;
  p.mainWordCount = decode(p.mainText).split(/[\s ]+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
  delete p.mainText;
  p.imgNoAlt = p.imgList.filter((i) => !i.hasAlt);
}
// Regular pages a term page links to from <main> (page 1 of the term only; every <main> link counts).
for (const p of pageList.filter((q) => q.kind === "term")) {
  const targetSet = new Set();
  for (const href of p.mainHrefList) {
    let u;
    try { u = new URL(href, p.url); } catch { continue; }
    u.hash = ""; u.search = "";
    const q = pageByUrl.get(u.href);
    if (q && q.kind === "page") targetSet.add(q.url);
  }
  p.linkedPageCount = targetSet.size;
}
for (const p of pageList) delete p.mainHrefList;

// Dominant writing system of a text, for the description-language check (Yandex, rules.md B2).
const SCRIPT_LIST = ["Latin", "Cyrillic", "Greek", "Hebrew", "Arabic", "Armenian", "Georgian", "Thai", "Han", "Hangul"];
const SCRIPT_RE = Object.fromEntries(SCRIPT_LIST.map((sc) => [sc, new RegExp(`\\p{Script=${sc}}`, "gu")]));
const SCRIPT_OF_LANG = {
  Latin: "en de fr es it pt nl pl cs sk sl hr bs sv da no nb nn fi et lv lt ro hu tr az uz id ms vi sq ca eu gl ga cy is mt af sw tl",
  Cyrillic: "ru uk be bg mk kk ky tg mn",
  Greek: "el", Hebrew: "he", Arabic: "ar fa ur ps", Armenian: "hy", Georgian: "ka", Thai: "th", Han: "zh", Hangul: "ko",
};
const scriptOfLang = new Map(Object.entries(SCRIPT_OF_LANG).flatMap(([sc, l]) => l.split(" ").map((c) => [c, sc])));
function dominantScript(text) {
  let best = null, bestN = 0;
  for (const sc of SCRIPT_LIST) {
    const n = (text.match(SCRIPT_RE[sc]) || []).length;
    if (n > bestN) { best = sc; bestN = n; }
  }
  return best;
}

// ---------- report helpers ----------
const out = [];
const say = (s = "") => out.push(s);
function groupBy(list, keyFn) {
  const m = new Map();
  for (const x of list) {
    const k = keyFn(x);
    if (k === undefined) continue;
    if (!m.has(k)) m.set(k, []);
    m.get(k).push(x);
  }
  return [...m.entries()].sort((a, b) => b[1].length - a[1].length || String(a[0]).localeCompare(String(b[0])));
}
// Every example list goes through cut(): when it shows fewer items than it has, it says so,
// so a short list never reads as a count.
const urlOf = (x) => x.urlPath ?? x.url ?? x.loc ?? x;
function cut(list, n = 6, fmt = urlOf, sep = ", ") {
  const shown = list.slice(0, n).map(fmt).join(sep);
  return list.length > n ? `${shown}${sep}… (+${list.length - n})` : shown;
}
// "N" or "N -> examples".
const count = (list, n = 6, fmt = urlOf, sep = ", ") => `${list.length}${list.length ? " -> " + cut(list, n, fmt, sep) : ""}`;
// Duplicate groups of a page field. Pages of one pager sequence may share titles and descriptions
// (rules.md A2), so such groups are counted apart; the rest are summed by the kinds they mix.
function reportDuplicates(name, keyFn) {
  const groupList = groupBy(pageList, keyFn).filter(([, l]) => l.length > 1);
  const isSequence = ([, l]) => new Set(l.map((p) => p.seqRoot)).size === 1;
  const realList = groupList.filter((g) => !isSequence(g));
  const seqList = groupList.filter(isSequence);
  const pages = (gl) => gl.reduce((s, [, l]) => s + l.length, 0);
  say(`  duplicate ${name} groups: ${realList.length} (pages involved: ${pages(realList)})`);
  for (const [k, gl] of groupBy(realList, ([, l]) => [...new Set(l.map(kindLabel))].sort().join(" + "))) {
    say(`    ${k}: ${gl.length} groups, ${pages(gl)} pages`);
  }
  for (const [v, l] of realList.slice(0, opt.top)) say(`    ${l.length}× ${JSON.stringify(clip(v))}: ${cut(l)}`);
  if (realList.length > opt.top) say(`    … (+${realList.length - opt.top} groups)`);
  say(`  pager sequences sharing one ${name} (allowed, rules.md A2): ${count(seqList, opt.top, ([, l]) => `${l[0].seqRoot}(${l.length})`)}`);
}

say(`# audit ${opt.root}`);
say(`base ${base}; default lang ${opt.defaultLang}; lang prefixes ${opt.langList.map((l) => `${l.lang}=${l.prefix}`).join(" ") || "none"}`);
say(`html files ${fileList.length}; alias redirects (meta refresh) ${aliasList.length}; pages audited ${pageList.length}`);
for (const a of aliasList) say(`  alias ${a.rel} -> ${a.target}`);
say(`pages by kind (from the URL; taxonomies ${opt.taxonomyList.join(", ")}): ${groupBy(pageList, kindLabel).map(([k, l]) => `${k} ${l.length}`).join(", ")}`);

// html lang
say();
say("## <html lang>");
for (const [v, l] of groupBy(pageList, (p) => p.htmlLang ?? "(none)")) say(`  ${JSON.stringify(v)}: ${l.length}`);
const langMismatch = pageList.filter((p) => primary(p.htmlLang) !== primary(p.expectedLang));
say(`  disagreeing with subtree: ${count(langMismatch, 12, (p) => `${p.urlPath}(${p.htmlLang} vs ${p.expectedLang})`)}`);

// titles
say();
say("## <title>");
const noTitle = pageList.filter((p) => !p.title);
const multiTitle = pageList.filter((p) => p.titleList.length > 1);
say(`  missing/empty: ${count(noTitle)}`);
say(`  more than one in head: ${count(multiTitle)}`);
reportDuplicates("title", (p) => p.title || undefined);
const titleLen = pageList.filter((p) => p.title).map((p) => cpLen(p.title));
if (titleLen.length) say(`  length (code points): min ${Math.min(...titleLen)}, max ${Math.max(...titleLen)}; over 60: ${titleLen.filter((n) => n > 60).length}`);

// description
say();
say("## <meta name=description>");
const noDesc = pageList.filter((p) => p.descList.length === 0);
const emptyDesc = pageList.filter((p) => p.descList.length > 0 && !(p.desc || "").trim());
const multiDesc = pageList.filter((p) => p.descList.length > 1);
const longDesc = pageList.filter((p) => p.desc && cpLen(p.desc) > 160);
say(`  missing: ${count(noDesc, 12)}`);
say(`  empty: ${count(emptyDesc)}`);
say(`  more than one: ${multiDesc.length}`);
say(`  over 160 code points: ${count(longDesc, 12, (p) => `${p.urlPath}(${cpLen(p.desc)})`)}`);
const descLen = pageList.filter((p) => p.desc).map((p) => cpLen(p.desc));
if (descLen.length) say(`  length: min ${Math.min(...descLen)}, max ${Math.max(...descLen)}; under 50: ${descLen.filter((n) => n < 50).length}`);
reportDuplicates("description", (p) => (p.desc ? p.desc : undefined));
const descIsTitle = pageList.filter((p) => p.desc && p.title && p.desc.trim() === p.title.trim());
say(`  description equal to <title>: ${count(descIsTitle, 12)}`);
const descScriptList = [], noScriptLang = new Set();
for (const p of pageList.filter((q) => q.desc)) {
  const lang = primary(p.htmlLang || p.expectedLang);
  const want = scriptOfLang.get(lang);
  if (!want) { noScriptLang.add(lang); continue; }
  const got = dominantScript(p.desc);
  if (got && got !== want) descScriptList.push({ p, got, want });
}
say(`  description script differs from <html lang>: ${count(descScriptList, 8, (x) => `${x.p.urlPath}(${x.got}, lang ${x.p.htmlLang || x.p.expectedLang})`)}`);
if (noScriptLang.size) say(`  description script not checked for lang ${[...noScriptLang].join(", ")} (no script known)`);
const ogDiff = pageList.filter((p) => p.desc !== undefined && p.ogDesc !== undefined && p.desc !== p.ogDesc);
const ogOnly = pageList.filter((p) => p.desc === undefined && p.ogDesc !== undefined);
const descNoOg = pageList.filter((p) => p.desc !== undefined && p.ogDesc === undefined);
say(`  og:description differs from description: ${count(ogDiff)}`);
say(`  og:description without description: ${count(ogOnly)}`);
say(`  description without og:description: ${count(descNoOg)}`);

// h1
say();
say("## <h1>");
for (const [v, l] of groupBy(pageList, (p) => p.h1Count)) say(`  ${v} h1: ${v !== 1 ? count(l, 12) : l.length}`);

// canonical
say();
say("## canonical");
const noCanon = pageList.filter((p) => p.canonicalList.length === 0);
const multiCanon = pageList.filter((p) => p.canonicalList.length > 1);
const badCanon = pageList.filter((p) => p.canonicalList.length === 1 && p.canonicalList[0] !== p.url);
say(`  pages with none: ${noCanon.length && noCanon.length === pageList.length ? `${noCanon.length} (all)` : count(noCanon)}`);
say(`  more than one: ${multiCanon.length}`);
say(`  not equal to own URL: ${count(badCanon, 10, (p) => `${p.urlPath} -> ${p.canonicalList[0]}`)}`);
const aliasCanon = aliasList.filter((a) => /canonical/.test(readFileSync(join(opt.root, a.rel), "utf8")));
if (aliasList.length) say(`  alias pages carrying rel=canonical (Hugo alias template): ${aliasCanon.length}/${aliasList.length}`);

// hreflang
say();
say("## hreflang (<link rel=alternate hreflang> in head)");
const withHl = pageList.filter((p) => p.hreflangList.length > 0);
say(`  pages with any: ${withHl.length}/${pageList.length}`);
for (const [v, l] of groupBy(pageList.flatMap((p) => p.hreflangList.map((h) => ({ code: h.code, p }))), (x) => x.code)) say(`  code ${JSON.stringify(v)}: on ${l.length} pages`);
const sizeGroups = groupBy(withHl, (p) => p.hreflangList.map((h) => h.code).join("+"));
for (const [v, l] of sizeGroups) say(`  set [${v}]: ${l.length} pages`);
const noSelf = withHl.filter((p) => !p.hreflangList.some((h) => h.href === p.url));
say(`  sets without self-reference: ${count(noSelf)}`);
const withXd = withHl.filter((p) => p.hreflangList.some((h) => h.code === "x-default"));
say(`  pages with x-default: ${count(withXd, 12)}`);
// Primary subtags only: `en` and `en-US` name one language, and Google ignores <html lang> anyway (rules.md C1).
const selfCodeVsLang = withHl.filter((p) => {
  const self = p.hreflangList.find((h) => h.href === p.url && h.code !== "x-default");
  return self && primary(self.code) !== primary(p.htmlLang);
});
say(`  self hreflang language != <html lang> language: ${count(selfCodeVsLang, 6, (p) => `${p.urlPath}(${p.hreflangList.find((h) => h.href === p.url && h.code !== "x-default").code} vs ${p.htmlLang})`)}`);
const selfCodeWrong = withHl.filter((p) => {
  const self = p.hreflangList.find((h) => h.href === p.url && h.code !== "x-default");
  return self && primary(self.code) !== primary(p.expectedLang);
});
say(`  self hreflang language != subtree language: ${selfCodeWrong.length}`);
const missingTarget = [], aliasTarget = [], nonRecip = [];
for (const p of withHl) {
  for (const h of p.hreflangList) {
    if (h.href === p.url) continue;
    const q = pageByUrl.get(h.href);
    if (!q) { (aliasByUrl.has(h.href) ? aliasTarget : missingTarget).push(`${p.urlPath} -[${h.code}]-> ${h.href}`); continue; }
    if (h.code === "x-default" && q.hreflangList.length === 0) { nonRecip.push(`${p.urlPath} -[x-default]-> ${q.urlPath} (target has no hreflang)`); continue; }
    if (h.code === "x-default") continue;
    if (!q.hreflangList.some((k) => k.href === p.url)) nonRecip.push(`${p.urlPath} -[${h.code}]-> ${q.urlPath} (no link back)`);
  }
}
say(`  targets that are no built page: ${count(missingTarget, 8, String, "; ")}`);
say(`  targets that are alias redirects: ${count(aliasTarget, 8, String, "; ")}`);
say(`  non-reciprocal pairs: ${count(nonRecip, 10, String, "; ")}`);
const hlCodeMismatch = [];
for (const p of withHl) for (const h of p.hreflangList) {
  if (h.code === "x-default") continue;
  const q = pageByUrl.get(h.href);
  if (q && primary(h.code) !== primary(q.expectedLang)) hlCodeMismatch.push(`${p.urlPath} -[${h.code}]-> ${q.urlPath} (target subtree ${q.expectedLang})`);
}
say(`  code disagrees with target's subtree: ${count(hlCodeMismatch, 6, String, "; ")}`);

// robots / rss / json-ld
say();
say("## robots meta, RSS link, JSON-LD");
const withRobots = pageList.filter((p) => p.robotsList.length);
say(`  robots/googlebot/yandex meta: ${count(withRobots, 20, (p) => `${p.urlPath}[${p.robotsList.join(";")}]`)}`);
for (const [v, l] of groupBy(pageList, (p) => (p.rssList.length ? p.rssList.join(" ") : "(none)"))) say(`  rss/atom alternate ${v}: ${l.length}`);
say(`  application/ld+json: ${pageList.filter((p) => p.jsonLdList.length).length} pages`);
const ldBad = [], ldTypeList = [];
for (const p of pageList) {
  for (const s of p.jsonLdList) {
    try {
      const data = JSON.parse(s.raw);
      const nodeList = [data, ...(Array.isArray(data["@graph"]) ? data["@graph"] : [])].flat();
      for (const n of nodeList) if (n && n["@type"]) ldTypeList.push([].concat(n["@type"]).join("+"));
    } catch (e) {
      ldBad.push(`${p.urlPath}: ${e.message}`);
    }
  }
}
say(`  JSON-LD blocks that do not parse: ${count(ldBad, 6, String, "; ")}`);
if (ldTypeList.length) say(`  JSON-LD @type: ${groupBy(ldTypeList, (t) => t).map(([t, l]) => `${t}×${l.length}`).join(", ")}`);

// og / twitter
say();
say("## Open Graph / Twitter");
for (const prop of ["og:title", "og:description", "og:url", "og:type", "og:site_name", "og:locale", "og:locale:alternate", "og:image", "og:image:alt", "og:image:width", "article:published_time", "article:modified_time"]) {
  const n = pageList.filter((p) => metaOf(p, "property", prop).length).length;
  say(`  ${prop}: ${n}/${pageList.length}`);
}
say(`  twitter:card: ${pageList.filter((p) => p.twitterCard).length}/${pageList.length} (${groupBy(pageList, (p) => p.twitterCard ?? "(none)").map(([v, l]) => `${v} ${l.length}`).join(", ")})`);
for (const [v, l] of groupBy(pageList, (p) => p.ogType ?? "(none)")) say(`  og:type ${v}: ${l.length}`);
const ogUrlBad = pageList.filter((p) => p.ogUrl !== undefined && p.ogUrl !== p.url);
say(`  og:url != own URL: ${count(ogUrlBad, 6, (p) => `${p.urlPath}->${p.ogUrl}`)}`);
const ogTitleDiff = pageList.filter((p) => p.ogTitle !== undefined && p.title !== undefined && p.ogTitle !== p.title);
say(`  og:title != <title>: ${count(ogTitleDiff, 3, (p) => `${p.urlPath}: ${JSON.stringify(clip(p.ogTitle, 60))} vs ${JSON.stringify(clip(p.title, 60))}`, "; ")}`);
const ogImgMissingFile = pageList.filter((p) => p.ogImage && p.ogImage.startsWith(base + "/") && !existsSync(join(opt.root, decodeURIComponent(p.ogImage.slice(base.length + 1)))));
say(`  og:image naming a file not in the build: ${count(ogImgMissingFile)}`);
say(`  distinct og:image URLs: ${new Set(pageList.map((p) => p.ogImage).filter(Boolean)).size}`);

// icons / manifest
say();
say("## icons / manifest");
for (const [v, l] of groupBy(pageList, (p) => p.iconList.join(" | ") || "(none)")) say(`  ${v}: ${l.length}`);
for (const [v, l] of groupBy(pageList, (p) => p.manifestList.join(" ") || "(none)")) say(`  manifest ${v}: ${l.length}`);

// img alt
say();
say("## <img> without alt attribute");
const imgNoAltPages = pageList.filter((p) => p.imgNoAlt.length);
const imgTotal = pageList.reduce((s, p) => s + p.imgList.length, 0);
say(`  img tags ${imgTotal}; without alt ${pageList.reduce((s, p) => s + p.imgNoAlt.length, 0)} on ${imgNoAltPages.length} pages`);
for (const p of imgNoAltPages.slice(0, 12)) say(`    ${p.urlPath}: ${cut(p.imgNoAlt, 3, (i) => i.src)}`);
if (imgNoAltPages.length > 12) say(`    … (+${imgNoAltPages.length - 12} pages)`);
const emptyAlt = pageList.reduce((s, p) => s + p.imgList.filter((i) => i.hasAlt && i.alt === "").length, 0);
say(`  img with empty alt (decorative, fine): ${emptyAlt}`);

// sitemap
say();
say("## sitemap");
const localOf = (u) => (u.startsWith(base + "/") ? join(opt.root, decodeURIComponent(u.slice(base.length + 1))) : null);
const xmlDecode = (s) => s.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'");
const sitemapUrlList = [];
function readSitemap(path, label) {
  if (!existsSync(path)) { say(`  ${label}: missing`); return; }
  const xml = readFileSync(path, "utf8");
  if (/<sitemapindex/.test(xml)) {
    const locs = [...xml.matchAll(/<sitemap>([\s\S]*?)<\/sitemap>/g)].map((m) => xmlDecode((/<loc>([\s\S]*?)<\/loc>/.exec(m[1]) || [])[1] || ""));
    const hasLastmod = /<lastmod>/.test(xml);
    say(`  ${label}: sitemapindex of ${locs.length} (${locs.join(", ")})${hasLastmod ? "; index entries carry lastmod" : "; no lastmod in index"}`);
    for (const l of locs) { const lp = localOf(l); if (lp) readSitemap(lp, relative(opt.root, lp)); else say(`  ${l}: off-site`); }
    return;
  }
  const urls = [...xml.matchAll(/<url>([\s\S]*?)<\/url>/g)].map((m) => {
    const body = m[1];
    const loc = xmlDecode((/<loc>([\s\S]*?)<\/loc>/.exec(body) || [])[1] || "");
    const lastmod = (/<lastmod>([\s\S]*?)<\/lastmod>/.exec(body) || [])[1];
    const alt = [...body.matchAll(/<xhtml:link\b([^>]*)\/?>/g)].map((a) => {
      const at = Object.fromEntries([...a[1].matchAll(/([\w:-]+)\s*=\s*"([^"]*)"/g)].map((x) => [x[1], xmlDecode(x[2])]));
      return { code: at.hreflang, href: at.href };
    });
    return { loc, lastmod, alt, sitemap: label };
  });
  const codes = groupBy(urls.flatMap((u) => u.alt), (a) => a.code).map(([c, l]) => `${c}×${l.length}`).join(", ");
  say(`  ${label}: ${urls.length} <url>; with lastmod ${urls.filter((u) => u.lastmod).length}; xhtml:link codes ${codes || "none"}; changefreq ${/<changefreq>/.test(xml) ? "yes" : "no"}; priority ${/<priority>/.test(xml) ? "yes" : "no"}`);
  // Google (without Search Console submission) and Yandex scope a sitemap to its own directory and below.
  const scope = base + "/" + (label.includes("/") ? label.slice(0, label.lastIndexOf("/") + 1) : "");
  const outside = urls.filter((u) => !u.loc.startsWith(scope));
  say(`    URLs outside ${scope}: ${count(outside, 3)}`);
  sitemapUrlList.push(...urls);
}
readSitemap(join(opt.root, "sitemap.xml"), "sitemap.xml");
const smSet = new Set(sitemapUrlList.map((u) => u.loc));
const smDup = groupBy(sitemapUrlList, (u) => u.loc).filter(([, l]) => l.length > 1);
const smNotPage = sitemapUrlList.filter((u) => !pageByUrl.has(u.loc) && !aliasByUrl.has(u.loc));
const smAlias = sitemapUrlList.filter((u) => aliasByUrl.has(u.loc));
const sm404 = sitemapUrlList.filter((u) => /\/404\.html$/.test(u.loc));
const pagesNotInSm = pageList.filter((p) => !smSet.has(p.url) && !/\/404\.html$/.test(p.url));
say(`  total <url> ${sitemapUrlList.length}; distinct ${smSet.size}; duplicates ${smDup.length}`);
say(`  entries that are no built page: ${count(smNotPage, 8)}`);
say(`  entries that are alias redirects: ${count(smAlias, 8)}`);
say(`  entries that are 404 pages: ${sm404.length}`);
const smNoindex = sitemapUrlList.filter((u) => { const p = pageByUrl.get(u.loc); return p && p.robotsList.some((r) => /noindex|none/i.test(r)); });
say(`  entries whose page is noindex: ${count(smNoindex, 8)}`);
say(`  built pages (non-alias, non-404) missing from sitemap: ${count(pagesNotInSm, 12)}`);
// Sitemap xhtml:link vs head hreflang, for every entry of each sitemap file that carries xhtml:link at all
// (a sitemap with none leaves hreflang to <head>, which rules.md A5 allows). An entry with no alternates
// in such a file is compared too, so a page whose head drops (or keeps) hreflang can't pass silently.
// Language codes and x-default are compared separately, each on both sides,
// so a sitemap that writes x-default (or one that doesn't) skews neither check.
const altFileSet = new Set(sitemapUrlList.filter((u) => u.alt.length).map((u) => u.sitemap));
const smHrefDiff = [], smCodeDiff = [], smXdDiff = [], smHeadNone = [], smNoneHead = [];
for (const u of sitemapUrlList) {
  const p = pageByUrl.get(u.loc);
  if (!p || !altFileSet.has(u.sitemap)) continue;
  if (u.alt.length && p.hreflangList.length === 0) { smHeadNone.push(u); continue; }
  if (!u.alt.length && p.hreflangList.length) { smNoneHead.push(u); continue; }
  const smLang = u.alt.filter((x) => x.code !== "x-default");
  const headLang = p.hreflangList.filter((x) => x.code !== "x-default");
  const hrefA = smLang.map((x) => x.href).sort().join("|");
  const hrefB = headLang.map((x) => x.href).sort().join("|");
  if (hrefA !== hrefB) smHrefDiff.push({ url: u.loc, sitemap: hrefA, head: hrefB });
  const headCodeByHref = new Map(headLang.map((x) => [x.href, x.code]));
  const codePairList = smLang.filter((x) => headCodeByHref.has(x.href) && headCodeByHref.get(x.href).toLowerCase() !== (x.code || "").toLowerCase());
  if (codePairList.length) smCodeDiff.push({ url: u.loc, pair: codePairList.map((x) => `${x.code} vs ${headCodeByHref.get(x.href)}`).join(", ") });
  const xdA = u.alt.filter((x) => x.code === "x-default").map((x) => x.href).join("|");
  const xdB = p.hreflangList.filter((x) => x.code === "x-default").map((x) => x.href).join("|");
  if (xdA !== xdB) smXdDiff.push({ url: u.loc, sitemap: xdA || "(none)", head: xdB || "(none)" });
}
if (!altFileSet.size) say("  xhtml:link: none in any sitemap file; hreflang is in <head> only (nothing to compare)");
else {
  say(`  xhtml:link compared with head hreflang in: ${[...altFileSet].join(", ")}`);
  say(`  entries with xhtml:link whose page has no hreflang in head: ${count(smHeadNone, 6)}`);
  say(`  entries without xhtml:link whose page has hreflang in head: ${count(smNoneHead, 6)}`);
  say(`  xhtml:link hrefs differ from head hreflang hrefs (x-default aside): ${count(smHrefDiff, 2, (x) => `${x.url}: sitemap [${x.sitemap}] vs head [${x.head}]`, "; ")}`);
  say(`  same hrefs, different codes: ${count(smCodeDiff, 2, (x) => `${x.url}: sitemap vs head ${x.pair}`, "; ")}`);
  say(`  x-default differs between sitemap and head: ${count(smXdDiff, 2, (x) => `${x.url}: sitemap ${x.sitemap} vs head ${x.head}`, "; ")}`);
}

// Thin pages: words of visible text inside <main> (script/style excluded), per kind,
// so regular pages (where stubs hide, rules.md A4) don't drown among term pages.
say();
say("## <main> word count, by kind");
for (const [k, l] of groupBy(pageList, kindLabel)) {
  const under = (n) => l.filter((p) => p.mainWordCount < n).length;
  const thin = [...l].sort((a, b) => a.mainWordCount - b.mainWordCount || a.urlPath.localeCompare(b.urlPath));
  say(`  ${k}: ${l.length} pages; <50 ${under(50)}, <100 ${under(100)}, <200 ${under(200)}; thinnest ${cut(thin, 5, (p) => `${p.urlPath}(${p.mainWordCount})`)}`);
}

// Term pages: how many regular pages each one lists (rules.md G, thin taxonomy pages).
say();
say("## term pages: regular pages linked from <main> (page 1 only; any <main> link counts)");
const termList = pageList.filter((p) => p.kind === "term");
if (!termList.length) say(`  no term pages under ${opt.taxonomyList.join(", ")} (set --taxonomy to the config's plural names)`);
const bucketOf = (n) => (n >= 6 ? "6+" : n >= 3 ? "3–5" : String(n));
for (const [k, l] of groupBy(termList, kindLabel)) {
  const byBucket = new Map(["0", "1", "2", "3–5", "6+"].map((b) => [b, 0]));
  for (const p of l) byBucket.set(bucketOf(p.linkedPageCount), byBucket.get(bucketOf(p.linkedPageCount)) + 1);
  say(`  ${k}: ${l.length} terms; linking ${[...byBucket].map(([b, n]) => `${b}: ${n}`).join(", ")}`);
  const one = l.filter((p) => p.linkedPageCount <= 1);
  say(`    linking 0 or 1: ${count(one, 8, (p) => `${p.urlPath}(${p.linkedPageCount})`)}`);
}

// robots.txt
say();
say("## robots.txt");
const robotsPath = join(opt.root, "robots.txt");
say(existsSync(robotsPath) ? readFileSync(robotsPath, "utf8").trim().split("\n").map((l) => "  | " + l).join("\n") : "  (no robots.txt in build)");

console.log(out.join("\n"));
if (opt.json) {
  writeFileSync(opt.json, JSON.stringify({ base, aliasList, pageList: pageList.map(({ metaList, linkList, scriptList, ...rest }) => ({ ...rest, jsonLdList: rest.jsonLdList.map((s) => s.raw) })), sitemap: sitemapUrlList }, null, 1));
}

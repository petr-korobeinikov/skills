# Rules, with evidence

Sources were read on 2026-11-26:
the engines' own pages, apart from indexnow.org and the retired X Cards docs,
which were read from Internet Archive snapshots.
A rule carries the quote it rests on and the page,
with the page's "last updated" date where the page shows one
(Yandex help pages show none: `nd`).
**INFERENCE** marks a step from quoted rules that no engine states itself.
**UNVERIFIED** marks a point with no official statement behind it:
it is an owner decision, never a fact to plan on;
§G collects those.
Before a plan hinges on a rule,
open its URL again — the engines rewrite these pages.

`audit:` names the line of `scripts/audit.mjs` output that shows the rule's state.
`hugo:` points to `hugo.md`, which says how Hugo 0.170.0 behaves and how to fix it.

Short forms:
`GS` = `https://developers.google.com/search/docs`,
`GC` = `https://developers.google.com/crawling/docs`,
`GB` = `https://developers.google.com/search/blog`,
`GH` = `https://support.google.com/webmasters/answer`,
`YW` = `https://yandex.ru/support/webmaster/ru`.

## A. Indexing

### A1. A self-referencing canonical on every indexable page

- One `<link rel="canonical">` per page, absolute, in `<head>`, pointing at the page itself.
  The 404 page gets none.
- Google: "Do include a rel="canonical" link on the canonical page itself" /
  "Use absolute paths rather than relative paths" /
  "only accepted if it appears in the <head> section" —
  `GS/crawling-indexing/consolidate-duplicate-urls` (2026-07-10).
  It is "a hint, not a rule" — `GS/crawling-indexing/canonicalization` (2026-08-20).
  "When more than one is specified, all rel=canonical links will be ignored." —
  `GB/2013/04/5-common-mistakes-with-relcanonical`.
- Yandex: «Если на странице атрибут rel="canonical" указывает на эту же страницу, робот посчитает ее канонической»;
  absolute URL; several canonicals or a chain are ignored —
  `YW/robot-workings/canonical` (nd).
- Don't let methods disagree:
  "don't specify one URL in a sitemap, but a different URL for that same page using rel="canonical"" —
  `GS/crawling-indexing/consolidate-duplicate-urls`.
- `audit:` `## canonical` — pages with none, more than one, not equal to own URL.
- `hugo:` §Pagination (`.Permalink` on pager N is page 1), §Snippets `baseof.html`.

### A2. Paginated lists: each page its own canonical

- Google: "Don't use the first page of a paginated sequence as the canonical page.
  Instead, give each page its own canonical URL." /
  "Google no longer uses these tags" (`rel=next/prev`) /
  "You can use the same titles and descriptions for all pages in the sequence." —
  `GS/specialty/ecommerce/pagination-and-incremental-page-loading` (2025-12-10).
- `audit:` `## canonical` "not equal to own URL" lists `/page/N/` pages;
  `## hreflang` "non-reciprocal pairs" lists their hreflang;
  `## <title>` and `## <meta name=description>` count "pager sequences sharing one title / description"
  apart from the duplicate groups: those are allowed.
- `hugo:` §Pagination — the pager canonical and the hreflang on pager N.

### A3. noindex: crawlable, out of the sitemap, never beside a foreign canonical

- noindex works only when the robot can fetch the page.
  Google: "For the noindex rule to be effective, the page or resource must not be blocked by a robots.txt file" —
  `GS/crawling-indexing/block-indexing` (2025-12-10).
  Yandex: «Если страница запрещена в файле robots.txt, то директива метатега или заголовка не действует» —
  `YW/controlling-robot/metatags` (nd).
- The sitemap lists only pages meant for results.
  Google: "Include the URLs in your sitemap that you want to see in Google's search results." —
  `GS/crawling-indexing/sitemaps/build-sitemap` (2026-07-08);
  noindex URLs in a submitted sitemap surface as errors — `GH/7440203`.
  Bing: "List only canonical URLs" —
  `https://www.bing.com/webmasters/help/webmasters-guidelines-30fba23a`.
  Yandex states no rule on this (UNVERIFIED); it asks for «все значимые страницы» —
  `YW/controlling-robot/sitemap`.
- Don't combine noindex with a canonical to another page:
  "No, since those pages would not be equivalent with regards to indexing" —
  `GB/2009/12/handling-legitimate-cross-domain`.
  Don't use noindex to pick a canonical inside one site:
  "rel="canonical" link annotations are the preferred solution" —
  `GS/crawling-indexing/consolidate-duplicate-urls`.
- Google has no `follow` rule; links on a noindex page are usable by default —
  `GS/crawling-indexing/robots-meta-tag` (2026-03-24).
  Write `noindex`, not `noindex, follow`.
- `audit:` `## robots meta` lists noindex pages;
  `## sitemap` "entries whose page is noindex" must be 0.
- `hugo:` §Excluding pages — `sitemap.disable` keeps the page in `.AllTranslations`.

### A4. Stub pages for an article published on another domain

A stub is a local page that only links to the original elsewhere
(a repost notice, a "read it on X" page).

- Make it `noindex` and keep it out of the sitemap.
  A cross-domain canonical to the original is the wrong tool for it:
  - Google (INFERENCE: neither quote names stub pages;
    they cover a canonical to a page that is not similar, and syndicated copies):
    "If the user-declared canonical is not similar to the current page,
    then Google won't ever choose that URL as canonical." — `GH/7440203`;
    and for syndicated copies
    "The canonical link element is not recommended … The most effective solution is for partners to block indexing" —
    `GS/crawling-indexing/canonicalization-troubleshooting` (2026-08-21).
  - Yandex ignores any cross-domain canonical: «В качестве канонического адреса указан URL в другом домене или поддомене» —
    `YW/robot-workings/canonical` (nd).
- A page with no main content risks a soft 404:
  "In some cases, it might be a page with no main content or empty page." —
  `GS/crawling-indexing/troubleshoot-crawling-errors` (2026-11-16).
- A full local translation of an article published elsewhere in another language
  is not a duplicate and keeps its self canonical:
  "Localized versions of a page are only considered duplicates if the main content of the page remains untranslated." —
  `GS/specialty/international/localized-versions` (2026-09-21).
  It gets no hreflang to the foreign original:
  "If two pages don't both point to each other, the tags will be ignored." — same page.
- Keep stubs out of feeds too (the feed is a discovery channel, A8).
- `audit:` `## <main> word count, by kind` — the thinnest `page(…)` rows are the stub candidates;
  confirm each in its front matter. After the fix, `## robots meta` lists them as noindex.

### A5. hreflang in `<head>`, reciprocal, indexable versions only

- Each version lists itself and every other version, with absolute URLs.
  Google: "Each language version must list itself as well as all other language versions." /
  "If two pages don't both point to each other, the tags will be ignored." /
  "Alternate URLs must be fully-qualified" —
  `GS/specialty/international/localized-versions` (2026-09-21).
- `<head>` is the one place both engines read.
  Yandex: «Яндекс больше не поддерживает файл Sitemap для языковых версий» —
  `YW/yandex-indexing/locale-pages` (nd).
  Google: the HTML, HTTP-header and sitemap methods "are equivalent …
  there's no benefit in Search" in using several — same Google page.
  Yandex contradicts itself: its sitemap page still says
  «Также с помощью Sitemap вы можете передать информацию о локализованных страницах сайта» —
  `YW/controlling-robot/sitemap` — and links from that line to the page above;
  the explicit "no longer supported" is taken as current (INFERENCE).
  A sitemap copy is optional; if one is kept, it must match `<head>` (UNVERIFIED how Google resolves a mismatch:
  a 2020 third-party report says conflicting pairs are dropped).
- Codes: ISO 639-1, optionally `-` and an ISO 3166-1 alpha-2 region.
  `en` alone is valid; case does not matter; `es-419` and region-only codes are not —
  same Google page; Yandex: «двухбуквенные коды языков согласно стандарту ISO 639-1» —
  `YW/yandex-indexing/locale-pages`.
  Use one form per URL in every place it appears.
- `x-default` is optional.
  Google: "recommended … it was designed for language selector pages and so it will work best with those." —
  same Google page.
  Yandex supports it «или язык сайта можно выбрать на страницах» — `YW/yandex-indexing/locale-pages`.
- Leave noindex versions out of the set (INFERENCE).
  Neither the Google page nor the Yandex page above says anything on hreflang and noindex;
  the step rests on A3: a noindex page is dropped from results, so it cannot be the version shown.
- `audit:` `## hreflang` — self-reference, x-default, non-reciprocal pairs, codes vs subtree;
  `## sitemap` — xhtml:link against head hreflang, entries without alternates included,
  and "same hrefs, different codes".
- `hugo:` §Sitemap (codes come from `locale`), §Snippets `seo/head.html`.

### A6. Sitemap: canonical URLs only, in scope, honest lastmod

- Limits: "50MB (uncompressed) or 50,000 URLs" —
  `GS/crawling-indexing/sitemaps/build-sitemap`;
  Yandex: 50 000 URLs, 50 MB, same domain, HTTP 200 — `YW/controlling-robot/sitemap`.
  An index can't list another index — `GH/7451001`; `YW/error-dictionary/sitemap`.
- **Scope.** A sitemap covers its own directory and below.
  Google: "unless you submit your sitemap through Search Console,
  a sitemap affects only descendants of the parent directory." —
  `GS/crawling-indexing/sitemaps/build-sitemap`.
  Yandex lists it as an error:
  «Файл, расположенный в некотором каталоге, должен содержать URL, который размещен в этом же каталоге, либо в его подкаталогах» —
  `YW/error-dictionary/sitemap`.
  Hugo breaks this on a multilingual site whose default language is not in a subdirectory:
  it writes `/en/sitemap.xml` listing root URLs.
  What Yandex then does with the file is UNVERIFIED;
  check «Анализ файлов Sitemap» in Webmaster.
  `hugo:` §Sitemap and the verified single-root-sitemap snippet.
- **lastmod.** Google: "uses the <lastmod> value if it's consistently and verifiably … accurate" /
  "The <lastmod> value should reflect the date and time of the last significant update to the page." /
  "an update to the main content, the structured data, or links on the page is generally considered significant,
  however an update to the copyright date is not." —
  `GS/crawling-indexing/sitemaps/build-sitemap` (the last two re-read 2026-11-27);
  "it's fine to leave out lastmod" on aggregate pages —
  `GB/2023/06/sitemaps-lastmod-ping`.
  Google stops trusting a false one (so none beats a false one — INFERENCE):
  "eventually we're not going to believe you anymore" — same post.
  Check it against git: `SKILL.md` §2 "Is `lastmod` honest?".
  `hugo:` §lastmod — `enableGitInfo` needs `.git` at build time.
- **changefreq, priority.** Google ignores both — `GS/crawling-indexing/sitemaps/build-sitemap`.
  Yandex uses `priority` for crawl order — `YW/controlling-robot/sitemap`.
- **Ping.** Google's sitemap ping is gone:
  "The sitemaps ping endpoint deprecation is complete." — `GB/2023/06/sitemaps-lastmod-ping`.
- A site of about 500 pages or fewer that links every page may not need a sitemap at all —
  `GS/crawling-indexing/sitemaps/overview` (2025-12-10).
- `audit:` `## sitemap` — per-file count, lastmod, "URLs outside", noindex, alias and 404 entries,
  pages missing from the sitemap.

### A7. robots.txt: present, 200, absolute `Sitemap:` line

- Google: the `Sitemap:` line "must be a fully qualified URL" —
  `GC/robots-txt/robots-txt-spec` (2026-10-23).
- Yandex: at the root, ≤ 500 KB, HTTP 200,
  «Если файл не соответствует требованиям, сайт считается открытым для индексирования»;
  no Cyrillic; no blank line inside a group —
  `YW/controlling-robot/robots-txt`, `YW/robot-workings/allow-disallow`.
  An empty `Disallow:` equals `Allow: /`.
  `Host` is ignored (since 2018-03-20,
  `https://webmaster.yandex.ru/blog/301-y-redirekt-polnostyu-zamenil-direktivu-host`),
  and so is `Crawl-delay` (since 2018-02-22, `YW/robot-workings/crawl-delay`): don't add them.
- Never block a page in robots.txt to keep it out of results (A3):
  "it is not a mechanism for keeping a web page out of Google" —
  `GS/crawling-indexing/robots/intro` (2025-12-10).
- Optional: `User-agent: YandexAdditional` / `YandexAdditionalBot` with `Disallow: /`
  keeps the site out of Yandex's Alice AI answers — `YW/adding-site/indexing-prohibition`.
- `audit:` `## robots.txt`; production check in `SKILL.md` §3.
- `hugo:` §robots.txt — off by default, and the embedded file has no `Sitemap:` line.

### A8. Feed discovery link (optional)

- Google accepts RSS 2.0 and Atom 1.0 as sitemaps, but "this feed only provides information on recent URLs" —
  `GS/crawling-indexing/sitemaps/build-sitemap`;
  Google's 2014 advice is both a sitemap and a feed —
  `GB/2014/10/best-practices-for-xml-sitemaps-rssatom`.
- Yandex does not accept feeds as sitemaps:
  «Поиск Яндекса не поддерживает передачу RSS и Atom-фидов с помощью файла Sitemap» —
  `YW/controlling-robot/sitemap`.
- None of the sources read for this skill mention `<link rel="alternate" type="application/rss+xml">`
  (an absence, not a search for it: UNVERIFIED);
  treat it as readers' feed discovery.
- `audit:` `## robots meta, RSS link, JSON-LD` — rss/atom alternate.
- `hugo:` §RSS — Hugo never adds the link.

## B. Snippet text

### B1. Titles: unique, descriptive, brand at one end, page language

- Google: "Avoid repeated or boilerplate text in <title> elements" /
  site name "at the beginning or end of each <title> element,
  separated from the rest of the text with a delimiter such as a hyphen, colon, or pipe" /
  "Use the same language and writing system … as the primary content" —
  `GS/appearance/title-link` (2025-12-10).
- Yandex: «Лучше всего использовать бренд в конце или начале заголовка,
  отделяя от остального текста двоеточием, дефисом или вертикальной чертой» —
  `YW/search-results/title` (nd);
  duplicate titles «ухудшает видимость сайта» — `YW/indexing-options/title-description-doubles`.
- Whether another delimiter (`·`, `—`) works as well is UNVERIFIED:
  both engines list only hyphen, colon and pipe, Google as examples ("such as").
  An existing separator is the owner's call; don't change it on SEO grounds alone.
- The 404 page's title is English in every language unless set (Hugo, see `hugo.md` §404).
- `audit:` `## <title>` — duplicate groups summed by the page kinds they mix
  (`page(posts) + term(tags)`), pager sequences apart (A2), lengths.

### B2. Meta description: unique per page, page language, differs from the title

- Google: "Identical or similar descriptions on every page of a site aren't helpful …
  Use site-level descriptions on the main home page or other aggregation pages,
  and use page-level descriptions everywhere else." /
  "There's no limit on how long a meta description can be" /
  "programmatic generation of the descriptions can be appropriate and are encouraged" —
  `GS/appearance/snippet` (2026-04-20).
  It is not a ranking input: "still don't use the description meta tag in our ranking" —
  `GB/2009/09/google-does-not-use-keywords-meta-tag`.
- Yandex: «Создавайте уникальное описание для каждой страницы» /
  «Проверьте, что описание соответствует языку страницы» /
  «Убедитесь, что description отличается от содержимого элемента title» —
  `YW/indexing-options/description` (nd);
  length is bounded only by the screen width — same page.
- Use one fallback chain for `description`, `og:description` and `twitter:description`,
  and cut it on a word boundary, rune-safe.
- `audit:` `## <meta name=description>` — missing, duplicate groups by kind, "description equal to <title>",
  "description script differs from <html lang>" (the dominant writing system against the language's;
  a Latin description on a Russian page is the usual case), "og:description differs".
- `hugo:` §Description chain.

## C. Language and URLs

### C1. One language per URL, no redirect by language

- Google: "Avoid automatically redirecting users from one language version of a site to a different language version" /
  "the crawler sends HTTP requests without setting Accept-Language" /
  "using a single language for content and navigation on each page" —
  `GS/specialty/international/managing-multi-regional-sites` (2025-12-10).
- Yandex: «Вместо редиректа используйте на сайте переключатель языка или региона …
  обе версии отвечали HTTP-кодом 200 OK» — `YW/robot-workings/managing-redirects`.
- Google ignores `<html lang>` for language detection:
  "We don't use any code-level language information such as lang attributes, or the URL." — same Google page.
  Yandex documents nothing on it (UNVERIFIED).
  Keep `lang` correct anyway; it is not an SEO lever.
- `audit:` `## <html lang>` "disagreeing with subtree";
  `## hreflang` "self hreflang language != <html lang> language" compares primary subtags only:
  `en` against `en-US` is one language and no gap.
- Subdirectories (`/ru/`) are a listed, valid layout — same Google page.
  A subdirectory gets no site name of its own:
  "Google Search does not support site names at the subdirectory level." —
  `GS/appearance/site-names` (2025-12-10).

## D. HTTP

### D1. Real status codes

- A missing URL returns 404, never 200.
  "make sure the server returns a 404 HTTP status code" —
  `GS/crawling-indexing/troubleshoot-crawling-errors` (2026-11-16).
  "All 4xx errors, except 429, are treated the same" —
  `GC/troubleshooting/http-status-codes` (2026-02-04).
- No stock server pages left in the docroot (`/50x.html` from the base image answering 200).
- `audit:` production probe (`SKILL.md` §3).

### D2. Redirects

- 301 and 308 are equivalent for Google:
  "The 301 and 308 status codes mean that a page has permanently moved to a new location." —
  `GS/crawling-indexing/301-redirects` (2026-11-16);
  Yandex: «301/308 — постоянное перенаправление» — `YW/robot-workings/managing-redirects`.
- Trailing slash: pick one form and 301 the other.
  Yandex: «Не рекомендуем в этом случае использовать атрибут rel=canonical, так как он может игнорироваться» —
  `YW/robot-workings/double`.
- Client-side alias pages (Hugo `aliases`, an instant meta refresh):
  Google treats them as permanent — "Google Search interprets instant meta refresh redirects as permanent redirects" —
  `GS/crawling-indexing/301-redirects`;
  Yandex counts it as temporary:
  «перенаправление с использованием метатега refresh при небольших задержках считается временным перенаправлением» —
  `YW/robot-workings/managing-redirects`;
  «Это аналогично серверным редиректам с HTTP-кодом 302/303/307» — `YW/controlling-robot/metatags`.
  For a URL that moved for good, prefer a server-side 301; keep it "at least 1 year" —
  `GS/crawling-indexing/site-move-with-url-changes` (2026-08-20).
- HTTPS: redirect `http://` to `https://`.
  Yandex: the canonical is not the tool for it, use a redirect — `YW/robot-workings/canonical`.

### D3. Compression and caching (performance, not a ranking rule)

- No engine documents compression or cache headers as a ranking input (UNVERIFIED either way).
  Google uses Core Web Vitals in ranking —
  "Core Web Vitals are used by our ranking systems" — `GS/appearance/page-experience` (2026-09-22) —
  so any effect runs through page speed.
- Googlebot accepts "gzip, deflate, and Brotli (br)" —
  `GC/crawlers-fetchers/overview-google-crawlers` (2026-06-12);
  its 2 MB HTML limit counts uncompressed bytes — `GS/crawling-indexing/googlebot` (2026-02-03).
- Googlebot honours ETag and Last-Modified and prefers ETag — `GC/crawlers-fetchers/overview-google-crawlers`.
- `server.md` holds the verified nginx and Traefik facts.
  Probe compression with a GET: neither nginx nor Traefik compresses a HEAD answer,
  so `curl -I` shows a false gap (`server.md` §Production probe).

### D4. HSTS

- Google lists HSTS among the ways to make the HTTPS URL the canonical one,
  beside the redirect and a canonical link —
  `GS/crawling-indexing/consolidate-duplicate-urls`.
  It is one option, not a requirement.
- Infrastructure owners often decide this outside the site repo.
  Look for that decision (`SKILL.md` §Context) and never reopen a recorded "no".

## E. Structured data and link previews

Details, required properties and per-site-type tables are in `structured-data.md`.

### E1. General rules

- JSON-LD is recommended; it may sit in `<head>` or `<body>`; several blocks are fine —
  `GS/appearance/structured-data/intro-structured-data` (2025-12-10),
  `GS/appearance/structured-data/sd-policies` (2026-07-10).
- Mark up only what the page shows:
  "Don't mark up content that is not visible to readers of the page." — sd-policies;
  Yandex: «следует размечать только контент, видимый посетителям сайта» —
  `YW/schema-org/intro-schema-org`.
- Markup is not a ranking input in Yandex:
  «напрямую семантическая разметка не влияет на ранжирование» — `YW/schema-org/semantic-faq`.
  Google states it for manual actions only:
  "A structured data manual action means that a page loses eligibility for appearance as a rich result;
  it doesn't affect how the page ranks" — sd-policies.
- Don't add types Google retired:
  FAQ, gone from 2026-05-07 — `https://developers.google.com/search/updates`;
  HowTo, deprecated 2023-09-13 — `GB/2023/08/howto-faq-changes`;
  sitelinks search box, removed from 2024-11-21 — `GB/2024/10/sitelinks-search-box`.
- Validators are online (no official offline mode or CLI was found — an absence, UNVERIFIED):
  Rich Results Test `https://search.google.com/test/rich-results` (URL or pasted code),
  Schema Markup Validator `https://validator.schema.org/`,
  Yandex `https://webmaster.yandex.ru/site/tools/microtest/`.
- `audit:` `JSON-LD blocks that do not parse`, `JSON-LD @type`.
- `hugo:` §JSON-LD — pass a dict, never `jsonify` alone.

### E2. Open Graph

- Required: `og:title`, `og:type`, `og:image`, `og:url` — `https://ogp.me/`.
  `og:url` is "The canonical URL", so it follows A1 and A2.
  `og:locale` is `language_TERRITORY` (`en_US`, `ru_RU`), plus `og:locale:alternate`;
  "If the page specifies an og:image it should specify og:image:alt." — ogp.me.
- Image: at least 1200×630, about 1.91:1, ≤ 8 MB (Facebook,
  `https://developers.facebook.com/docs/sharing/webmasters/images/`);
  1200×627, 1.91:1, ≤ 5 MB (LinkedIn, `https://www.linkedin.com/help/linkedin/answer/a521928`);
  X falls back to OG tags when `twitter:*` is absent (archived X docs).
  Telegram publishes no spec (UNVERIFIED).
- Google uses `og:image` for Search and Discover thumbnails, `og:title` among title-link sources,
  `og:site_name` for site names — `GS/appearance/google-images` (2026-03-02),
  `GS/appearance/title-link`, `GS/appearance/site-names`.
  No engine states OG affects ranking (UNVERIFIED).
- Yandex documents OG for video search only —
  «В Яндексе Open Graph используется для передачи данных в поиск Яндекса по видео» —
  `YW/open-graph/intro-open-graph`;
  the snippet date comes from the URL or a `<meta name='article:published_time'>` —
  `YW/search-results/date`;
  whether Yandex also reads Open Graph's `property="article:published_time"` is UNVERIFIED.
- `audit:` `## Open Graph / Twitter`.

## F. Webmaster consoles (operator actions, not code)

### F1. Google Search Console

- A Domain property is verified only by DNS:
  "is the only way to verify a Domain property" — `GH/9008080`.
  Keep the token: "Search Console periodically checks" — same page.
- A Domain property aggregates every path;
  for separate data on `/ru/`, add a URL-prefix property — `GH/34592`.
- Submit the sitemap in the Sitemaps report; a robots.txt reference alone is not listed there — `GH/7451001`.
- Ask for a recrawl with URL Inspection (few URLs) or a sitemap (many) —
  `GS/crawling-indexing/ask-google-to-recrawl` (2025-12-10).
  Google documents no IndexNow support.

### F2. Yandex Webmaster

- Add the exact main address (scheme, `www` or not).
  Verify by HTML file (recommended), `yandex-verification` meta in the home `<head>`, or DNS TXT;
  the proof is re-checked, so keep it — `YW/service/rights`.
- Submit the sitemap («Файлы Sitemap») and check «Анализ файлов Sitemap» (A6).
- Region: for a general article site, «Нет региона» — `YW/site-geography/site-region`.
- «Переобход страниц» for new or changed pages, with a daily limit — `YW/robot-workings/site-reindex`.
- Duplicate titles and descriptions are reported there — `YW/indexing-options/title-description-doubles`.

### F3. Bing Webmaster Tools

- Import sites from Google Search Console: they are auto-verified and their sitemaps come along —
  `https://www.bing.com/webmasters/help/add-and-verify-site-12184f8b`.

### F4. IndexNow (optional)

- One submission reaches every participant (Bing, Yandex, Seznam, Naver, Yep) —
  `https://www.indexnow.org/documentation`; Google is not a participant
  (absent from `https://www.indexnow.org/searchengines.json`).
- Key: 8–128 characters `[a-zA-Z0-9-]`, served as UTF-8 text at `/<key>.txt`;
  POST `host`, `key`, `keyLocation`, `urlList` (≤ 10 000) —
  `YW/indexnow/key`, `YW/indexnow/reference`.
- Send only changed URLs: «Сообщайте только о новых, изменившихся или удаленных страницах» —
  `YW/indexing-options/index-now`.
- For a small site Yandex points to «Переобход» instead — same page;
  indexnow.org says it helps small sites too.
  It is an owner decision.

## G. Not supported by any official source — owner decisions

- Thin taxonomy pages (a tag with one post): no rule in either engine.
  The nearest: empty category → noindex or 404 —
  `GS/specialty/ecommerce/designing-a-url-structure-for-ecommerce-sites`;
  Yandex excludes low-value and low-demand pages without penalty —
  «Если у сайта есть такие страницы, это не означает, что у него есть нарушения и ограничения в ранжировании» —
  `YW/site-indexing/low-demand`.
  `audit:` `## term pages` — how many regular pages each term lists.
- The title separator beyond hyphen, colon and pipe.
- hreflang codes with or without region, as long as each URL uses one form everywhere.
- ProfilePage on a personal home page (as opposed to an About or CV page): not addressed.
- Whether a messenger "order" button counts as purchase for Google merchant listings.
- IndexNow on a small site.

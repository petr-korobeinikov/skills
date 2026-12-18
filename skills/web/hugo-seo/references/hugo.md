# Hugo: how it behaves, verified on 0.170.0

Verified 2026-11-26 against Hugo v0.170.0
(binary and tag are the same commit, `f7aa05f0`),
its source at `https://github.com/gohugoio/hugo/tree/v0.170.0`
(embedded templates under `tpl/tplimpl/embedded/templates/`),
its `docs/` subtree,
and builds of throwaway lab sites.
Where docs and source disagree, the entry says **DISCREPANCY**; the source and the build win.

On another Hugo version, re-read the embedded templates named here at that tag
and rebuild the snippets with `--panicOnWarning` before relying on any entry.

`snippets/` holds the files these entries point to.
They built with exit 0 and no warning under
`hugo --printPathWarnings --panicOnWarning`, with and without `--minify`,
in a bilingual lab site (EN default at `/`, RU under `/ru/`, paginated sections, tags),
both on their own and all together with the root sitemap.

## Sitemap

- The embedded `sitemap.xml` writes `<lastmod>` from `.Lastmod` (omitted when zero),
  `changefreq` and `priority` only when set,
  and `xhtml:link` alternates only `if .IsTranslated`, from `.AllTranslations` (since v0.162.0).
  It never writes `x-default`.
- The hreflang code is `.Language.Locale`:
  `locale`, else the deprecated `languageCode`, else the language key.
  `locale = 'en-US'` gives `en-US`; no `locale` gives `en`.
  Hugo does not validate it: `locale = 'en_US'` is emitted as is, also into `<html lang>`.
  A root-level `locale` applies only to the default language.
- **Multilingual layout.**
  `/sitemap.xml` is a `<sitemapindex>`;
  every language, the default one included, gets `/<lang>/sitemap.xml`,
  even with `defaultContentLanguageInSubdir = false`
  (`hugolib/page__paths.go`: `alwaysInSubDir := p.Kind() == kinds.KindSitemap`).
  So default-language pages at `/…` are listed in `/en/sitemap.xml`:
  outside that file's directory (`rules.md` A6).
  A monolingual site gets one `/sitemap.xml` `<urlset>`.
- The index `<lastmod>` is the newest date of any page in that language,
  counting sitemap-disabled and never-rendered pages.
- Never listed: pagers (`/page/N/`), alias pages, the `/en/` → `/` redirect, 404, robots.
  Listed even when empty: taxonomy list pages (`/tags/`, `/categories/`).

### One root sitemap for every language (verified)

`snippets/root-sitemap/`: `disableKinds = ['sitemap']` (at the top of the config, before any table),
a home output format `sitemapall` with `root = true`,
and `layouts/home.sitemapall.xml` that ranges over `hugo.Sites`.
Result: one `/sitemap.xml` `<urlset>` with every language's URLs, no index, no `/<lang>/sitemap.xml`;
`xmllint --noout` clean; robots.txt's `{{ "sitemap.xml" | absURL }}` still points at it.

- Keep the template's `{{ if .Language.IsDefault }}` guard.
  Without it every language writes `/sitemap.xml`.
  Only `--printPathWarnings` reports it (`WARN Duplicate target paths: /sitemap.xml (2)`,
  and with `--panicOnWarning` the build then fails);
  with `--panicOnWarning` alone the build passes silently.
  So ship the root sitemap together with `--printPathWarnings --panicOnWarning` in the production build:
  without both, a dropped guard fails nowhere.
- It writes no `xhtml:link`; hreflang stays in `<head>` (`rules.md` A5).
- A TOML key written after a `[table]` header belongs to that table:
  a `disableKinds` appended at the end of a config lands inside `[languages.ru]`
  and disables only that language's sitemap;
  the `/sitemap.xml` index then collides with the root sitemap
  (`WARN Duplicate target paths: /sitemap.xml (2)` under `--printPathWarnings`).

## Excluding pages

| Front matter | Rendered | In `site.RegularPages`, RSS | Own sitemap | Still in the other language's `.AllTranslations` |
| --- | --- | --- | --- | --- |
| `sitemap: {disable: true}` (since v0.125.0) | yes | yes | no | **yes** |
| `build: {list: never}` | yes | no | no | yes |
| `build: {render: never}` | no | **yes, with an empty link** | no | no |
| `build: {render: link}` | no | yes | **yes, at a URL that 404s** | yes |

- **DISCREPANCY.** The docs say `render: never` excludes the page "from all page collections";
  in 0.170.0 it stays in `site.RegularPages` and in the embedded RSS feed with `<link></link>`
  unless `list: never` is set too.
- Because a sitemap-disabled page stays in `.AllTranslations`,
  both the head hreflang and the sitemap alternates must filter it out
  (`snippets/layouts/_partials/seo/alternates.html`, `snippets/layouts/sitemap.xml`).
- **DISCREPANCY.** The docs say `.Sitemap` is readable only in sitemap templates;
  in 0.170.0 `.Sitemap.Disable` works in HTML templates.
  The snippets use it to drive `noindex`, so a later Hugo may break them: re-test on upgrade.
- By kind, from config:

  ```toml
  [[cascade]]
    [cascade.sitemap]
      disable = true
    [cascade.target]
      kind = '{taxonomy,term}'
  ```

  Taxonomy and term pages leave the sitemap and still render
  (`cascade._target` is deprecated since v0.156.0; use `cascade.target`).

## lastmod

- Default chain: `[":git", "lastmod", "modified", "date", "publishdate", "pubdate", "published"]`.
  `:git` is skipped while `enableGitInfo` is off.
- With `enableGitInfo = true` the git author date wins over front matter `lastmod`;
  `_index.md` commit dates pin the home and section dates.
  `[frontmatter] lastmod = ['lastmod', ':git', ':default']` puts front matter first.
- It needs a `git` binary and a work tree with `.git` at build time.
  Without `.git` the build fails, with no fallback:
  `failed to load Git data: fatal: not a git repository`.
  A build context that excludes `.git` (a `.dockerignore`, a `git archive` export) creates that condition —
  inferred from the identical no-`.git` experiment; Docker itself was not run.
- A shallow clone (`--depth 1`) builds silently with every file dated at HEAD — wrong `lastmod` everywhere.
- `:fileModTime` after `git clone` is the checkout time, not the commit time.
- So for an honest `lastmod` (`rules.md` A6) the options are:
  front matter `lastmod` kept by hand,
  git dates with a full clone and `.git` in the build,
  or no `lastmod` on pages whose date can't be trusted.

## robots.txt

- Off by default: without `enableRobotsTXT = true` even `layouts/robots.txt` is ignored.
- The embedded file is `User-agent: *` only — no `Sitemap:` line.
- One file at the root (multihost: one per host).
- `snippets/layouts/robots.txt` adds `Disallow:` and `Sitemap: {{ "sitemap.xml" | absURL }}`.

## Aliases and redirect pages

- The embedded `alias.html` has `<link rel="canonical">` to the target and an instant meta refresh;
  `noindex` was removed in v0.149.1.
- Hugo writes alias pages for front matter `aliases`, for `/<section>/page/1/`
  (even with one pager), and `/en/` → `/` when the default language is not in a subdirectory.
- Switches: `disableAliases` (front matter aliases only),
  `[pagination] disableAliases` (`/page/1/` only),
  `disableDefaultSiteRedirect` (the `/en/` page; since v0.154.5).
- An alias that collides with a real page loses silently; `--printPathWarnings` doesn't report it.

## Pagination

- On pager N, `.Permalink` is page 1's URL; `.Paginator.URL | absURL` is pager N's.
- `.AllTranslations` on pager N points at page 1 of each language; Hugo has no pager-aware translations.
- `.Paginate` and `.Paginator` share one cached call per page.
  Calling `.Paginator` from a shared head partial:
  silently overrides the list template's own `.Paginate` arguments,
  creates `/page/N/` copies for templates that never paginate (the home page, for one),
  and errors on the 404 page.
- Verified pattern (`snippets/layouts/baseof.html`, `snippets/layouts/list.html`):
  baseof has `{{ block "alternates" . }}{{ partial "seo/alternates.html" . }}{{ end }}`;
  only templates that paginate override it —
  pager N > 1 gets a self canonical and no hreflang, page 1 gets the shared partial.
  The override must use the same pagination call as the template body.
- `og:url` uses `.Permalink` too: give it the same pager-aware URL.

## Description chain

`snippets/layouts/_partials/seo/head.html`:

```go-html-template
{{- $desc := "" }}
{{- with .Description }}{{ $desc = . }}{{ else }}{{ if .IsPage }}{{ $desc = .Summary }}{{ end }}{{ end }}
{{- if not $desc }}{{ $desc = site.Params.description }}{{ end }}
{{- $desc = $desc | replaceRE `(?s)<sup id="fnref[^"]*">.*?</sup>|<div class="footnotes".*?</div>` "" }}
{{- $desc = $desc | plainify | htmlUnescape | replaceRE `\s+` " " | strings.TrimSpace }}
{{- with $desc }}<meta name="description" content="{{ . | truncate 158 }}">{{ end }}
```

- **Footnotes.** Goldmark writes a reference as `<sup id="fnref:1"><a href="#fn:1" …>1</a></sup>`
  right after the word, so `plainify` glues the digit to it (`WWDC 20141`).
  When the whole page is shorter than `summaryLength`, `.Summary` also carries
  the `<div class="footnotes">` list, and the description ends in the footnote text and `↩︎`.
  Strip both before `plainify` (lab build, both cases, with and without `--minify`).

- `truncate` counts runes, cuts at the last word boundary, then adds ` …`, escapes plain input (rewritten in 0.170.0):
  `truncate 158` keeps the result within 160 code points; `truncate 160` gave 161 on a long Russian paragraph.
  Cyrillic is cut safely.
- **`truncate` into JSON.** Its output is already escaped HTML.
  In an attribute that is right (`&` renders once as `&amp;`),
  but a value that goes on into `jsonify` or a JSON-LD dict keeps the entities as text:
  `Tom \u0026amp; Jerry`, `\u0026#34;quoted\u0026#34;` (lab build).
  For a web manifest or JSON-LD, pipe it through `htmlUnescape` after `truncate`:
  `{{ dict "description" ($desc | truncate 158 | htmlUnescape) }}` gives `Tom \u0026 Jerry`, `\"quoted\"`.
- `.Summary` is HTML: whole paragraphs, at least `summaryLength` words (default 70);
  `<!--more-->` and front matter `summary` take precedence.
- `{{ .Plain }}` in an attribute double-escapes (`&amp;amp;`); pipe it through `htmlUnescape`.
- Test for emptiness after the cleaning pipe, not before:
  markup-only content gives a non-empty `.Summary` that plainifies to nothing
  (seen in a production template's comment; not lab-tested).
- Feed the same `$desc` to `og:description` and `twitter:description` (`rules.md` B2).
  A shared fallback such as `site.Params.description` repeats on every page without its own text:
  the audit's duplicate groups show where pages need their own `description`.

## The embedded SEO partials

`{{ partial "opengraph.html" . }}`, `"twitter_cards.html"`, `"schema.html"`
(`template "_internal/…"` still works; `partial "_internal/…"` errors).

- `opengraph.html`: `og:url` (`.Permalink`, so page 1 on pagers), `og:title`, `og:description`
  (`.Description` → `.Summary` → `site.Params.description`, not truncated), `og:locale` with `_`,
  `og:type` article/website, `article:*`, up to 6 `og:image`.
  It emits no `og:locale:alternate`, `og:image:alt`, `og:image:width` or `og:image:height`.
  `plainify` drops a literal `<…>` from titles.
- `twitter_cards.html`: `summary_large_image` when an image exists, no `twitter:image:alt`.
- `schema.html`: `<meta itemprop>` only — no `itemscope`, no JSON-LD.
- None emits a canonical or hreflang.

## Language API (0.170.0)

- Use `.Language.Locale`, `.Language.Name`, `.Language.Label`, `.Language.IsDefault`, `hugo.Sites`.
- Deprecated with a WARN (fails under `--panicOnWarning`):
  `.Language.LanguageCode`, `.Site.LanguageCode`, `.Language.LanguageName`,
  `.Site.Languages`, `.Sites`, `.Site.AllPages`, `.IsNode`, config `languageCode`.
- Deprecated in the docs since 0.158.0 (`docs/content/en/methods/site/Language.md`), with no WARN in 0.170.0
  (a lab build calling both passed `--panicOnWarning`): `.Language.Lang` (use `.Language.Name`), `.Language.Weight`.
  Replace them when porting a project's templates; a later Hugo may start warning.
- A deprecation becomes a build error 15 minor versions after it was made.
- `.Translations` excludes the current page, `.AllTranslations` includes it; both sort by weight.

## 404

- One `layouts/404.html` gives `/404.html` and `/<lang>/404.html`
  (with `defaultContentLanguageInSubdir = true`: `/en/404.html`, no `/404.html`).
- Not in the sitemap.
- Its title is "404 Page not found" in every language unless the template sets one.
- It has translations and a permalink, so a naive head emits a canonical and hreflang on it;
  the snippets emit neither, plus `noindex`.
- The server must answer 404 for it (`rules.md` D1; `server.md`).

## RSS discovery link

- Hugo never adds it. Verified form:

  ```go-html-template
  {{ with .OutputFormats.Get "rss" }}
  {{ printf `<link rel=%q type=%q href=%q title=%q>` .Rel .MediaType.Type .Permalink site.Title | safeHTML }}
  {{ end }}
  ```

  A plain `type="{{ .MediaType.Type }}"` attribute comes out as `application/rss&#43;xml`.
- The embedded `rss.xml` uses `<language>{{ site.Language.Locale }}</language>`,
  English channel text in every language, `.Summary` as the item description,
  and includes `render: never` pages with an empty link.

## JSON-LD and dates in attributes

- `<script type="application/ld+json">{{ $dict }}</script>` gives valid JSON with `<`, `>`, `&` escaped.
  `{{ $dict | jsonify }}` gives a quoted JS string — broken; `{{ $dict | jsonify | safeJS }}` is valid too.
- A date in an attribute escapes `+`: `2026-03-03T09:00:00&#43;03:00`.
  `{{ .Date.Format "2006-01-02T15:04:05-07:00" | printf "content=%q" | safeHTMLAttr }}` keeps it literal.

## URLs

- `.Permalink` is only as absolute as `baseURL`: built with `-b /`, canonicals, `og:url` and sitemap `<loc>` become relative.
  Audit a build made with the production `baseURL`.
- `relativeURLs` and `canonifyURLs` leave `.Permalink` absolute (`canonifyURLs` is legacy).

## Build flags for checks

- `--panicOnWarning`: any WARN (a deprecation, a duplicate path under `--printPathWarnings`) fails the build.
- `--printPathWarnings`: duplicate target paths (not alias collisions).
  Needed in the production build whenever it carries the root sitemap (§Sitemap).
- `--printUnusedTemplates`: unused templates.
- `hugo config --format json`: the effective config (`frontmatter.lastmod`, `sitemap`, `languages.*.locale`) for CI assertions.
- `--minify` unquotes attributes (`<link rel=canonical href=…>`): checks need an HTML tokenizer, not `href="…"` regexes.
  `scripts/audit.mjs` has one.
- The generator meta (`<meta name="generator">`) is injected on home pages only; `disableHugoGeneratorInject` removes it.

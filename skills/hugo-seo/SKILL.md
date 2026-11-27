---
name: hugo-seo
description: >-
  Audits a Hugo site for search-engine readiness and turns the gaps into
  small, separately plannable changes. Rules cite Google, Yandex or Bing
  documentation with a quote, and say where none exists; Hugo and nginx
  behaviour was checked by lab builds, Traefik by its docs and source; a
  dependency-free audit script measures the built site against them.
when_to_use: >-
  Use when SEO, indexing, sitemaps, robots.txt, canonical, hreflang, meta
  descriptions, titles, structured data (JSON-LD, schema.org), Open Graph
  previews, Search Console or Yandex Webmaster come up for a Hugo site, or
  when the same SEO work must be repeated across several Hugo sites.
  Triggers: «что нужно по SEO», «сделай SEO», «аудит SEO», «проверь
  индексацию», «sitemap», «robots.txt», «canonical», «hreflang», «мета
  описания», «микроразметка», «структурированные данные», «Open Graph»,
  «превью ссылок», «Яндекс Вебмастер», «Search Console», «почему страница
  не в индексе», «план SEO для соседних сайтов»; «SEO audit», «what do we
  need for SEO», «check indexing», «fix the sitemap», «add structured data»,
  «JSON-LD», «hreflang for a bilingual Hugo site», «meta descriptions»,
  «link previews», «reuse the SEO plan on other Hugo sites». Also when a repo
  has `hugo.toml` / `hugo.yaml` / `config.toml` and the task touches `<head>`
  metadata, `layouts/robots.txt` or `layouts/**/sitemap.xml`.
---

# hugo-seo

Find what a Hugo site lacks for Google, Yandex and Bing,
prove each gap from the built site,
and hand back a list of small changes, each tied to a documented rule.

The skill holds facts, not opinions:

- [`references/rules.md`](references/rules.md) —
  the rules, each with the engine's quote, URL and page date,
  and the audit line that shows its state.
  Rules no engine documents are marked UNVERIFIED and are owner decisions.
- [`references/hugo.md`](references/hugo.md) —
  how Hugo 0.170.0 actually behaves (source at the tag plus lab builds),
  including where its docs are wrong.
- [`references/snippets/`](references/snippets/) —
  layouts and config that built clean under `--panicOnWarning`, with and without `--minify`.
- [`references/server.md`](references/server.md) —
  nginx (official alpine image) and Traefik v3.7 facts, and a read-only production probe.
- [`references/structured-data.md`](references/structured-data.md) —
  which schema.org type goes on which page, per site type.
- [`scripts/audit.mjs`](scripts/audit.mjs) —
  Node, no dependencies: reads a built site and prints facts per check.

## Ground rules

- **State nothing these files don't back.**
  A claim about engine behaviour cites `rules.md`;
  a claim about the site cites an audit line, a `path:line` or a probe output.
  Anything else is UNVERIFIED until checked — say so, don't plan on it.
- **The facts are dated.**
  Sources were read 2026-11-26 on Hugo 0.170.0, nginx 1.30.7 and Traefik v3.7.19.
  On another Hugo version, re-read the embedded templates `hugo.md` names at that tag
  and rebuild the snippets before relying on them.
  Before a plan hinges on an engine rule, open its URL again.
- **Audit read-only.**
  Build into a temporary directory, keep Hugo's caches there,
  run no task that regenerates tracked files, deploys or pushes.
- **Never reopen an owner's recorded decision** (HSTS, `www`, a title separator, a CDN):
  look for it in §1 and work around it.
- **Ask, don't decide**, wherever `rules.md` §G or a fix's trade-off leaves a choice.

## 1. Context

Collect before auditing; each item changes what a gap means or how a fix must look.

- **Hugo version** (`mise.toml`, `.tool-versions`, CI image or `hugo version`)
  and the effective config: `hugo config --format json`
  — languages and their `locale`, `defaultContentLanguageInSubdir`,
  `enableRobotsTXT`, `enableGitInfo`, `frontmatter.lastmod`, `outputs`, `disableKinds`, taxonomies.
  The JSON keys are all lowercase (`defaultcontentlanguageinsubdir`, `enablegitinfo`),
  and a key left at its default may be missing, so jq prints `null`:

  ```sh
  hugo config --format json | jq '{defaultcontentlanguage, defaultcontentlanguageinsubdir,
    enablerobotstxt, enablegitinfo, lastmod: .frontmatter.lastmod, outputs, disablekinds,
    taxonomies, languages: (.languages | map_values({locale, weight}))}'
  ```

  The plural names under `taxonomies` are the audit's `--taxonomy` values.
- **The production build command** (Dockerfile, CI, task runner):
  its flags (`--minify`, `--panicOnWarning`, `--printPathWarnings`), the `baseURL`,
  and whether `.git` reaches the build (`.dockerignore`, `git archive`) — it decides the `lastmod` options.
- **What is deployed:** the release or tag in production,
  and whether it matches the commit you build in §2.
- **What already fixes metadata.**
  Search the project's specs and docs (for example `openspec/specs/`)
  for `canonical`, `hreflang`, `description`, `og:`, `sitemap`, `robots`, `lastmod`.
  A fix must change those specs too, and some pin exact counts (files, tags, `<loc>` entries).
- **Tooling that reads the built HTML.**
  Release checks that scan the whole page, `<head>` and JSON-LD included, for forbidden strings or placeholders;
  page-weight checks with a `<link rel>` allowlist or raw-byte budgets;
  link-image or typography checks.
  A new `<link>`, `<meta>` or JSON-LD block can trip them.
- **Owner decisions outside the repo:**
  the infrastructure repo's docs for the proxy (HSTS, `www`, compression, CDN),
  the project's `CLAUDE.md`, saved preferences.
- **Audience languages.** A Russian-speaking audience makes the Yandex column of `rules.md` binding.

## 2. Build and audit

Build exactly as production does, with the production `baseURL`,
but into a temporary directory and with Hugo's caches outside the repo:

```sh
tmp="$(mktemp -d)"
HUGO_CACHEDIR="$tmp/cache" HUGO_RESOURCEDIR="$tmp/resources" \
  mise exec -- hugo --minify --noBuildLock -d "$tmp/site"
node <this skill>/scripts/audit.mjs --root "$tmp/site" --base https://example.com/ \
  --default-lang en --lang ru=/ru/ --taxonomy tags --json "$tmp/audit.json" > "$tmp/audit.txt"
```

- Add the production build's own flags.
  Drop `mise exec --` if the project pins Hugo another way.
- The build directory is `--root <dir>`; the script takes no positional argument.
- One `--lang <code>=/<prefix>/` per non-default language;
  a monolingual site takes only `--default-lang`.
- `--taxonomy` lists the taxonomy URL segments, comma-separated (default `tags,categories`).
  The script sorts pages into kinds from the URL alone —
  `home`, `section` (other pages sit below it), `page`, `taxonomy`, `term`, `pager` (`/page/N/`), `404` —
  and labels them with their first path segment, such as `page(posts)` or `term(tags)`.
- The script reports facts.
  `rules.md` says which of them are gaps:
  each rule's `audit:` line names the report section to read.
- The build is the working tree you check out, not production.
  Note the commit you built and the release §3 probes;
  when they differ, a gap may already be fixed or not yet deployed.

### The `--json` dump

For questions the text report doesn't answer.
The shape is `{ base, aliasList, pageList, sitemap }`:

- `aliasList[]`: `rel`, `url`, `target`.
- `pageList[]`, one per audited page:
  `urlPath`, `url`, `rel`, `kind`, `section`, `seqRoot` (page 1 of its pager sequence),
  `expectedLang`, `htmlLang`, `title`, `titleList`, `desc`, `descList`,
  `ogTitle`, `ogDesc`, `ogUrl`, `ogImage`, `ogType`, `ogLocale`, `twitterCard`,
  `robotsList`, `canonicalList`, `hreflangList[]` (`code`, `href`), `rssList`, `iconList`, `manifestList`,
  `jsonLdList` (raw text), `h1List`, `h1Count`, `imgList`, `imgNoAlt`, `mainWordCount`,
  and `linkedPageCount` on term pages.
- `sitemap[]`: `loc`, `lastmod`, `alt[]` (`code`, `href`), `sitemap` (the file it came from).

Thin regular pages, where stubs hide (`rules.md` A4):

```sh
jq -r '.pageList[] | select(.kind == "page" and .mainWordCount < 100)
  | "\(.mainWordCount)\t\(.urlPath)"' "$tmp/audit.json" | sort -n
```

### Is `lastmod` honest?

`rules.md` A6 wants `<lastmod>` to follow the last significant update.
For a few old and a few recent pages, put three dates side by side:
the sitemap's, the source's front matter (`date`, `lastmod`), and git's:

```sh
jq -r '.sitemap[] | "\(.lastmod // "-")\t\(.loc)"' "$tmp/audit.json" | sort -r > "$tmp/lastmod.tsv"
git log -1 --format='%aI' -- <source file>       # last commit touching the page's source
git log --format='%aI %h %s' -- <source file>    # what each commit changed
```

A sitemap date that always equals the front matter `date` is the publish date, not a `lastmod`.
A later git date is a gap only when that commit changed what A6 counts as significant
(the main content, structured data, links), not a typo fix, a front matter tweak or a template change.

## 3. Probe production

Run the read-only `curl` checks in `server.md` §Production probe
for every domain the site serves.
They cover what no build shows:
status codes, redirects, stray base-image pages, compression and cache headers.
They measure the deployed release, which may differ from the commit audited in §2.

## 4. Gaps

Write one row per gap:

| Rule | Evidence | Engines | Fix | Decision needed |
| --- | --- | --- | --- | --- |
| `rules.md` id | audit line, `path:line` or probe output, with counts, and whether it was measured on the build or in production | Google / Yandex / Bing | `hugo.md` or `server.md` entry, snippet | the open choice, if any |

Order the list by what it costs to leave the gap open.
This order is a recommendation, not an engine rule:

1. Signals that mislead the index:
   canonicals to the wrong page (A1, A2), noindex pages in the sitemap (A3),
   a sitemap listing URLs outside its directory (A6), a missing or broken robots.txt (A7),
   soft 200s and stray pages (D1).
2. Language versions (A5) and stub pages (A4).
3. Snippet text: duplicate titles and descriptions (B1, B2).
4. Structured data and link previews (E).
5. Serving performance (D3).
6. Webmaster consoles (F) — the operator's actions, not code.

## 5. Owner decisions

Ask about each before planning the change that depends on it,
with the facts for each side from `rules.md`:

- thin taxonomy pages: index, `noindex`, or out of the sitemap (G);
  the audit's `## term pages` section counts how many regular pages each term lists;
- stub pages for articles published elsewhere: `noindex` (A4; the Google half is an inference) — confirm;
  find them among the thinnest `page(…)` rows of `## <main> word count, by kind`
  and confirm each in its front matter;
- hreflang codes with or without region, and `x-default` (A5);
- `lastmod` source: front matter, git dates (needs `.git` and a full clone in the build), or none (A6, `hugo.md` §lastmod);
- one root sitemap or the per-language index (A6, `hugo.md` §Sitemap);
- compression: build-time `.gz` with `gzip_static`, nginx on the fly, or the proxy (`server.md`) —
  and how it changes any byte-measuring tooling;
- HSTS, only if no decision is recorded (D4);
- IndexNow (F4); `ProfilePage` on the home page or an About page (`structured-data.md`).

## 6. Turn gaps into changes

- **One change per rule**, or per pair of rules that touch the same template.
  Each must be verifiable alone: name the audit line and the value it must show.
- If the project is spec-driven (an `openspec/` directory, a planning workflow in `CLAUDE.md`),
  plan each change through it and follow its rules for sessions, branches and commits.
  The change's specs carry the rule as a requirement
  and the audit line as the scenario's check against the minified build.
- Fit the project, not the snippet:
  its partials directory (`layouts/partials/` or `layouts/_partials/`), its partial names,
  its description sources (front matter, i18n, body text), its title separator.
  The snippets show a verified mechanism; port the mechanism.
- Account for §1: update specs that pin counts;
  extend a page-weight `<link rel>` allowlist with `canonical` and `alternate` if it lacks them;
  run the release checks over new JSON-LD text.
- A root sitemap (`hugo.md` §Sitemap) is guarded only under `--printPathWarnings --panicOnWarning`:
  add `--printPathWarnings` to the production build if it lacks it,
  or a dropped guard fails nowhere.
- Done when the production build passes with its own flags
  and the audit line shows the target state.

## 7. After deploy

- Re-run §3.
- Validate structured data online (`structured-data.md` §Check after deploy);
  no official offline validator was found.
- In Search Console and Yandex Webmaster (`rules.md` F):
  submit the sitemap, read the Sitemaps report and «Анализ файлов Sitemap»,
  and watch the page-indexing and duplicate-title reports.

## Reusing across sites

Steps 1–3 are per site; the rules, the Hugo facts and the snippets are shared.
Keep each site's decisions (§5) in that site's repository — its specs or proposals —
not in this skill.
When a new fact is verified on one site (a newer Hugo, another proxy),
update the reference file it belongs to, with its source and date,
so the next site starts from it.

# Serving layer: nginx and Traefik, verified

Verified 2026-11-26 on the official `nginx:1.30.7-alpine` image
(`nginx -V` and config labs run offline in a container of that image)
and on Traefik v3.7.19 (docs at `doc.traefik.io/traefik/v3.7/` plus source at the tag).
On other versions, re-run `nginx -V` and re-read the docs for that version.
SEO weight of everything here: `rules.md` D1–D4 — status codes and redirects matter to indexing;
compression and caching are page-speed work, not a documented ranking rule.

## Before changing anything

- Find who owns the proxy layer and what they decided.
  Traefik middlewares usually live in an infrastructure repo, not the site repo;
  its docs may record decisions such as "no HSTS" or "no `www`". Never reopen a recorded decision.
- Find tooling that measures bytes: a page-weight check that reports raw sizes
  changes meaning once responses are compressed.

## Production probe (read-only)

```sh
d=example.com
# one line per URL: status, type, URL, redirect target
for u in "https://$d/" "https://$d/robots.txt" "https://$d/sitemap.xml" \
  "https://$d/no-such-page-$RANDOM/" "https://$d/50x.html" \
  "http://$d/" "https://$d/<section>"; do
  curl -s -o /dev/null -w '%{http_code} %{content_type} %{url_effective} -> %{redirect_url}\n' "$u"
done
# headers of a GET, not a HEAD: nginx and Traefik compress no HEAD answer
curl -s -o /dev/null -D - -H 'Accept-Encoding: gzip, br, zstd' "https://$d/"
# www: only when it resolves; without a DNS record curl prints 000, which is no server answer
if [ -n "$(dig +short "www.$d")" ]; then
  curl -s -o /dev/null -w '%{http_code} %{url_effective} -> %{redirect_url}\n' "https://www.$d/"
else
  echo "www.$d: no DNS record"
fi
```

Check: unknown path → 404 (not 200);
no stock page from the base image (`/50x.html` → 404);
`robots.txt` and the sitemap → 200;
`http://` → permanent redirect to `https://`, absolute `Location`;
`/<section>` → 301 to the trailing-slash form;
`Content-Encoding`, `Vary`, `Cache-Control`, `ETag`, `Content-Type` with or without `charset`.

Check compression with a GET (`-D -` dumps the headers, `-o /dev/null` drops the body), never `curl -I`:
nginx's gzip filter passes header-only answers through untouched
(`ngx_http_gzip_filter_module.c` at `release-1.30.7`, line 238: `|| r->header_only)`),
and Traefik's `compress` skips HEAD,
so a HEAD shows no `Content-Encoding` even on a server that compresses.

## nginx (official alpine image)

- `nginx -V` of 1.30.7-alpine shows `--with-http_gzip_static_module`;
  the gzip module is built by default (no `--without-http_gzip_module`).
- No brotli or zstd module is shipped, prebuilt or in nginx.org's Alpine repo;
  brotli needs a third-party module build (docker-nginx `modules/`, which it does not support) and a `load_module`.
- Stock `mime.types` maps `.xml` to **`text/xml`**:
  `gzip_types application/xml application/rss+xml` never matches Hugo's `sitemap.xml` or `index.xml`.
  It maps no `webmanifest`; add `types { application/manifest+json webmanifest; }`.
- **Precompressed files** (`gzip_static on;` plus `.gz` written at build):
  works without `gzip on`; sends the `.gz` with `Content-Length` and a strong ETag.
  "It is recommended that the modification date and time of original and compressed files be the same." —
  `https://nginx.org/en/docs/http/ngx_http_gzip_static_module.html`.
  Hugo writes no `.gz`; a build step must.
- **On-the-fly** (`gzip on;`): chunked output, the ETag becomes weak (`W/"…"`);
  `text/html` is always compressed, other types need `gzip_types`; `gzip_vary on` adds `Vary: Accept-Encoding`.
  HEAD answers are never compressed (`r->header_only` in the filter's skip list), so probe with GET.
  `gzip_proxied off` (default) keys on a `Via` request header, which Traefik v3.7.19 does not add,
  so it does not block gzip behind it.
  "When using the SSL/TLS protocol, compressed responses may be subject to BREACH attacks." —
  `https://nginx.org/en/docs/http/ngx_http_gzip_module.html`.
- **Cache headers.** `expires -1` gives `Cache-Control: no-cache`; `expires 7d` gives `max-age=604800`;
  `expires` applies to 200/3xx, not to 404.
  "These directives are inherited from the previous configuration level if and only if there are no add_header directives defined on the current level." —
  `https://nginx.org/en/docs/http/ngx_http_headers_module.html`:
  one `add_header` in a nested `location` drops every server-level header there.
  `add_header_inherit merge;` (since 1.29.3) keeps them; verified in 1.30.7.
  Without `always`, an `add_header` is missing on 404 responses.
- **Fingerprinted assets.** Hugo's `resources.Fingerprint` names files `<name>.min.<64 hex>.<ext>` (sha256 default).
  Only they are safe for `Cache-Control: max-age=31536000, immutable` (RFC 8246).
  A regex with `{64}` must be quoted: `location ~ "\.[0-9a-f]{64}\.(css|js)$"`.
  Fonts, icons, the manifest, link images, content images, PDFs, XML and robots.txt keep stable URLs: no `immutable` for them.
  Whether Hugo's processed-image names (`_hu_<hash>`) change with content is UNVERIFIED.
- HTML: `no-cache` (revalidate every use, cheap with ETag) or a short `max-age`; nothing official mandates either.
- `charset utf-8;` adds the charset to `text/html`, `text/xml`, `text/plain`, `application/javascript`, `application/rss+xml`
  (default `charset_types`); not to `text/css`.
  HTML with `<meta charset>` first in `<head>` already declares it; a plain-text download in a non-Latin script has no such fallback.
- **ETag after a rebuild.** nginx's ETag is `"<hex mtime>-<hex size>"`;
  every file Hugo renders gets the build time as its mtime (files copied from `static/` may keep theirs),
  so revalidation after a deploy returns 200, not 304, even for unchanged bytes (derived from the ETag format and observed mtimes).
- Remove the base image's docroot (`rm -r /usr/share/nginx/html` before copying the site)
  or its `50x.html` and `index.html` stay reachable.

## Traefik v3.7 `compress` middleware

From `https://doc.traefik.io/traefik/v3.7/reference/routing-configuration/http/middlewares/compress/` and the v3.7.19 source:

- Encodings `gzip`, `br`, `zstd`; default order `gzip, br, zstd`, and at equal q-values the first wins,
  so a browser sending `gzip, br, zstd` gets **gzip** unless `encodings` is reordered.
- `minResponseBodyBytes` default 1024.
- Never re-compresses a response that already has `Content-Encoding`; skips HEAD; adds `Vary: Accept-Encoding`.
- Only `application/grpc` is excluded by default: fonts and images ≥ 1024 B are compressed too
  unless `includedContentTypes` (or `excludedContentTypes`) is set.
- Combined with nginx `gzip_static`, the `.gz` passes through and Traefik compresses only what nginx left plain.

## Redirects

- Traefik's entrypoint redirect (`--entrypoints.web.http.redirections.entrypoint.to=websecure`,
  `permanent` default `true`) answers GET with 301 and every other method (HEAD included) with 308
  (`pkg/middlewares/redirect/redirect.go`); both are permanent for Google (`rules.md` D2).
- nginx answers a directory without its slash with 301;
  `absolute_redirect off` makes the `Location` relative, which RFC 9110 allows.

## HSTS

Facts only; apply `rules.md` D4 first.

- Traefik headers middleware: `stsSeconds`, `stsIncludeSubdomains`, `stsPreload`, `forceSTSHeader`;
  the header is sent only over TLS unless `forceSTSHeader`.
- `includeSubDomains` and preload bind every subdomain of the domain, including ones other parties use.
  "inclusion in the preload list cannot easily be undone" — `https://hstspreload.org/`.
  With HSTS, a certificate failure has no click-through.

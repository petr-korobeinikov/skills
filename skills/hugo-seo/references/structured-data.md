# Structured data per site type, verified

Read 2026-11-26 on Google Search Central (each type's page, with its update date),
schema.org release 30.1 (2026-09-15),
Yandex Webmaster (no dates shown) and ogp.me.
General rules — visible content only, JSON-LD, validators, retired types — are in `rules.md` E1.
Required properties gate eligibility; recommended ones only add to it:
"You must include all the required properties for an object to be eligible" —
`https://developers.google.com/search/docs/appearance/structured-data/intro-structured-data`.
Google's docs, not schema.org, define what Google does — same page.

## Which page gets which type

| Page | Personal site | Company or services site | Catalog of items |
| --- | --- | --- | --- |
| Root home `/` only | `WebSite` | `WebSite` + `Organization` | `WebSite` + `Organization` (`OnlineStore` if it sells online) |
| A language home (`/ru/`) | no site name of its own | same | same |
| About / CV / team member | `ProfilePage` → `Person` | `ProfilePage` → `Person` | — |
| Article | `BlogPosting` | `BlogPosting` | — |
| Inner pages | `BreadcrumbList` | `BreadcrumbList` | `BreadcrumbList` |
| One item per page | — | — | `Product` with `Offer` |

## WebSite (site name)

- Root home only: "The WebSite structured data must be on the home page of the site …
  https://example.com/de/index.html isn't the home page." —
  `https://developers.google.com/search/docs/appearance/site-names` (2025-12-10).
- Required `name`, `url` (the canonical home); recommended `alternateName`.
  One `WebSite` node per home page.
- A subdirectory gets no site name: "Google Search does not support site names at the subdirectory level." — same page.
- The Rich Results Test does not check it; use the Schema Markup Validator — same page.
- A Cyrillic variant of the name as `alternateName`: undocumented (UNVERIFIED).

## ProfilePage + Person

- Required: `mainEntity` (`Person` or `Organization`) and its `name`.
  Recommended: `dateCreated`, `dateModified`; on the entity `alternateName`, `description`, `image`, `sameAs` —
  `https://developers.google.com/search/docs/appearance/structured-data/profile-page` (2026-09-08).
- Valid pages listed by Google include "An "About Me" page on a blog site" and "An employee page on a company website";
  invalid: "The main home page of a store". A personal home page is not addressed (UNVERIFIED):
  an About or CV page is the safe target.
- "If there are no images, don't include a default image, icon, or placeholder image" — same page.
- It is the target of `BlogPosting.author.url` (next section).

## BlogPosting

- `Article`, `NewsArticle` or `BlogPosting`; no required properties.
  Recommended: `headline`, `image`, `datePublished`, `dateModified`, `author` with `name` and `url` —
  `https://developers.google.com/search/docs/appearance/structured-data/article` (2026-09-08).
- Dates in ISO 8601 with a timezone. Images: at least 50 000 pixels (width × height), ideally 16x9, 4x3 and 1x1.
- "In the author.name property, only specify the name of the author." /
  "If the URL is an internal profile page, we recommend marking up that author using profile page structured data." — same page.
- Yandex documents no Article type.

## BreadcrumbList

- At least two `ListItem`s, each with `position`, `name`, `item` (`item` optional on the last) —
  `https://developers.google.com/search/docs/appearance/structured-data/breadcrumb` (2026-09-08).
  Model the user's path, not the URL; the root and the page itself may be left out.
- Google shows breadcrumbs on desktop only since 2025-01-23 —
  `https://developers.google.com/search/blog/2025/01/simplifying-breadcrumbs`.
- Yandex: JSON-LD only, URLs on the same domain, «Рекомендуем включать в цепочку до трех элементов» —
  `https://yandex.ru/support/webmaster/ru/supported-schemas/navigation-links`.

## Organization

- Home page or one about page, not every page; no required properties —
  `https://developers.google.com/search/docs/appearance/structured-data/organization` (2026-09-08).
- `name` and `alternateName` match the site name; `logo` at least 112×112 and readable on white; several `sameAs` allowed;
  add real-world presence (address, telephone) and online presence (url, logo).
- Use the most specific subtype; a `LocalBusiness` subtype only with a physical location (`name` and `address` required) —
  `https://developers.google.com/search/docs/appearance/structured-data/local-business`.
- `ProfessionalService` is deprecated in schema.org; Google has no rich result for `Service`.
- Reviews of your own organization get no stars —
  `https://developers.google.com/search/docs/appearance/structured-data/review-snippet`.
- Yandex Business requires `name`, `url`, `address`, `telephone`,
  and the marked pages must be linked from the start page —
  `https://yandex.ru/support/webmaster/ru/supported-schemas/address-organization`.

## Product

- One product per page; list and category pages are not eligible —
  `https://developers.google.com/search/docs/appearance/structured-data/product-snippet` (2026-09-08).
- **Product snippets** ("For product pages where people can't directly purchase the product" —
  `https://developers.google.com/search/docs/appearance/structured-data/product`, 2025-12-10):
  `name` plus one of `offers`, `review`, `aggregateRating`; in `Offer`, `price` is required and `priceCurrency` recommended.
- **Merchant listings**: "Only pages where a shopper can purchase a product are eligible" /
  "merchant listing experiences require a price greater than zero" —
  `https://developers.google.com/search/docs/appearance/structured-data/merchant-listing` (2026-09-08).
  Whether an order button that opens a messenger counts as purchase: UNVERIFIED.
- An item that is not for sale has no price, so no `Offer` to mark up:
  markup must be "a true representation of the page content" —
  `https://developers.google.com/search/docs/appearance/structured-data/sd-policies`.
  It can still qualify for a product snippet through real on-page `review` or `aggregateRating` (INFERENCE from the line above).
- Yandex: `Product` with `name`, `description`, `brand`, `image` (a URL);
  `Offer` with `availability`, `price`, `priceCurrency` (`RUB`); one `OfferCatalog` per list page —
  `https://yandex.ru/support/webmaster/ru/supported-schemas/goods-prices`.
  Whether Yandex Search reads JSON-LD (not microdata) for products: the docs conflict (UNVERIFIED).

## Not to add

- `FAQPage`: gone from Google for every site since 2026-05-07, docs removed 2026-06-15.
  Source: `https://developers.google.com/search/updates`.
- `HowTo`: deprecated 2023-09-13 —
  `https://developers.google.com/search/blog/2023/08/howto-faq-changes`.
- Sitelinks search box (`potentialAction` on `WebSite`): removed from 2024-11-21.
  Leftover markup is harmless — "Unsupported structured data like this won't cause issues in Search" —
  `https://developers.google.com/search/blog/2024/10/sitelinks-search-box`.

## Language

- No page says outright that markup on a Russian page must be in Russian (UNVERIFIED);
  it follows from marking up the text the page shows.
  `inLanguage` takes BCP 47 codes — `https://schema.org/inLanguage`.

## Check after deploy

- Rich Results Test (URL, or code mode for an unpublished page) — Google features.
- Schema Markup Validator — generic schema.org, site names.
- Yandex validator `https://webmaster.yandex.ru/site/tools/microtest/` — Yandex requirements.
- Locally, `scripts/audit.mjs` only proves the JSON parses and lists `@type`s.

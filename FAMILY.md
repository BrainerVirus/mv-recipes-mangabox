# MangaBox family — site knobs

This family documents the knobs that differ between MangaBox-family sites. The
first (and currently only) provider is `recipes/mangagoku.recipe.json`, so every
site-specific value lives in one JSON document plus the table below.

## Template knobs (change these per site)

| Knob | mangagoku value | How it was verified live |
| --- | --- | --- |
| `source` / origin | `https://www.mangagoku.com` | `www` is canonical; the apex answers 200 on bare routes but is not used; every operation URL is on `www`. Client-rendered Astro/Next app behind Cloudflare. |
| `domains` | `www.mangagoku.com`, `*.2xstorage.com`, `*.waitst.com` | Cover and page images rotate across `img-r1.2xstorage.com`, `img-r2.2xstorage.com`, `imgs-2.2xstorage.com`, `storage.waitst.com` and `storage4.waitst.com`; wildcards cover the numbered subdomains. Apex `mangagoku.com` is not declared. |
| `languages` / operation `language` | `["en"]`; every operation `{"mode": "none"}` | English-only UI and titles; no language parameter. `capabilities` equals operation names. |
| `contentFlags` | `nsfw: true`, `suggestive: true`, `violence: true` | Genre pages `adult`, `hentai`, `pornographic`, `smut`, `erotica` exist with 24 series each; action/violence titles exist; search hits include `solo-sex`. |
| Search route | `GET /search?q={query}&page={page}` (28 cards/page) | `/search?q=solo` → 28 cards, `&page=2` → 28 disjoint cards, `&page=3` → 20, `&page=4`/`100` → 200 with 0 cards; `q=` empty → 0 cards; `/search/story/{q}` is Cloudflare 403. The Madara `?s=…&post_type=wp-manga` query is ignored (returns the home page). |
| Browse routes | `browseLatest`: `GET /manga-list/latest-manga?page={page}`; `browsePopular`: `GET /manga-list/hot-manga?page={page}` (24 cards/page) | Pages 1 and 2 disjoint for both; `?m_orderby=latest|views|rating|trending` on `/` returns the latest home page (ignored); `/page/2/` → 308/404; `/manga-list/latest-manga?page=4180` is last, `page=0` and `4200` → 404. |
| Search/browse cards | `items: "div.grid > div.group"`; `mangaId` `h3 > a[href]` (`path-segment` 1), `title` `h3 > a` (`strip-html`), `coverUrl` `img[src]` (`absolute-url`) | 28 cards on search, 24 on browse; one `.grid` with direct `.group` children; `h3 > a` text is the title; cover is a direct absolute `img src`. |
| Series path | `GET /manga/{mangaId}` (no trailing slash) | Live 200; slugs up to ~240 chars observed (declared `maxLength: 400`). |
| Detail selectors | `items: "body"`; `mangaId` `a[href^="/manga/"][href*="/chapter-"]` (`path-segment` 1), `title` `h1`, `description` `.prose-summary`, `coverUrl` `img[class*="bg-stone-800"]`, `tags` `a.max-w-full[href^="/genre/"]` | First `/manga/…/chapter-…` link in body is the Start Reading button (`/manga/{slug}/chapter-0` or `-1`); `h1` is the series title; `.prose-summary` is the summary; exactly one `img` carries `bg-stone-800`; the first `.max-w-full` genre anchor is the first chip. `<head>` canonical/`og:image` are outside a `body` item. |
| Tags cardinality | First genre chip only | v2 HTML map selectors resolve to the first matching element for every field, so `tags` yields one label (e.g. `Drama`). |
| Chapter list | JSON API `GET /api/manga/{mangaId}/chapters?limit={limit}&offset={offset}`; `items: "json.data.chapters[]"`; `chapterId: chapter_slug`, `title: chapter_name`, `index: chapter_num` (`number`), `publishedAt: updated_at` (`date-iso`) | API returns `success: true`, newest first, 50 default / 100 max per page (`pagination.total`, `has_more`); solo-leveling 260 chapters across 3 requests (`complete: true`), sorted ascending `chapter-0` … `chapter-200`, `chapter-164-5` keeps numeric 164.5; `date-iso` converts `"YYYY-MM-DD HH:MM:SS"` to ISO. |
| Chapter feed budget | offset pagination, `limit` default 100, `totalPath: json.data.pagination.total` | Long series exceed the engine's 20-request / 2,000-row feed budget: martial-peak `total: 3877`; the feed then returns `complete: false` + continuation. |
| Pages | `GET /manga/{mangaId}/{chapterId}`; `items: "div[data-page] > img"`; `imageUrl` `src` (`absolute-url`); `imageReferer: "origin"` | Reader HTML has `<div data-reader-pages><div data-page="N"><img src="…"></div>…`; solo-leveling chapter 200 → 117 pages 0..116; the-tutorial-is-too-tough chapter 1 → 93 pages on `storage.waitst.com`. Trailing-slash URL redirects, so the recipe uses no trailing slash. |
| Image Referer | Root `imageReferer: "origin"` and `pages.imageReferer: "origin"` | `img-r1`, `img-r2`, `imgs-2` and `storage.waitst.com` images: no Referer → 403; chapter-page Referer → 403; exact `Referer: https://www.mangagoku.com/` → 200 `image/webp`. `origin` derives `https://www.mangagoku.com/` (trailing slash required). `pages.imageReferer` landed in `mangaverse@adae00aa` (PR #738) for chapter pages; root `imageReferer` landed in `mangaverse@dce364f4` (PR #741) for search/browse/detail cover thumbs. |

## Porting checklist for the next MangaBox site

1. Measure the route shapes before copying: the family name does not imply
   classic Madara markup. Check the search form/route, list route(s), pagination
   query style (`?page=` vs `/page/N/`), card markup, chapter source (HTML or
   JSON API) and reader container.
2. Check image host rotation over many chapters and covers (numbered
   `*.2xstorage.com`/`*.waitst.com` subdomains here); declare only observed
   host classes, wildcarding only where subdomains rotate, and add the root
   origin Referer test (no ref / chapter ref / root ref) before using
   `imageReferer: "origin"`.
3. Prefer single-compound or child (`>`) selectors. The SDK selector matcher
   crashes on descendant (` `) chains when an unmatched element's ancestor walk
   reaches the parser's document wrapper (`tagName === null`); keep that rule.
4. Bump the family `revision` in `family.json` on every changed release and
   commit recipe + docs together. Never fork the shared scripts, `index.html`
   or the CI workflow per site.

## Grammar and runtime limits hit

- **HTML `tags` is scalar.** Only the first matching element is mapped.
- **Descendant selector crash.** Same SDK selector root-null behaviour noted in
  the Madara family; child/single-compound selectors and attribute-anchored
  selectors avoid it. For `img[class*="bg-stone-800"]` the attribute value is
  quoted.
- **Chapter feed caps.** 20 requests / 2,000 raw rows per pass; series with
  3,877 chapters (martial-peak) cannot finish in one pass and return a
  continuation.
- **Response byte cap.** 2 MiB per response; the largest sampled chapter HTML
  (solo-leveling chapter 200) was ~296 KB, search/browse pages ~90–185 KB.
- **Selector node budget.** 20,000 nodes per walk; page HTML is server-rendered
  with the reader/grid content present (no client-only hydration needed).
- **Cover Referer.** Search/browse/detail covers sit behind the same hotlink gate
  as pages; the recipe declares root `imageReferer: "origin"` (PR #741) alongside
  `pages.imageReferer: "origin"` (PR #738).
- **GET-only.** All operations are direct GETs of server-rendered pages or the
  public chapters JSON API; no cookies, session state or POST endpoints.

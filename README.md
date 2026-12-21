# MangaVerse MangaBox-family recipes

Signed MangaVerse recipe registry for the MangaBox-family source
**MangaGoku** (`www.mangagoku.com`). This registry publishes one real provider.

- Registry: <https://brainervirus.github.io/mv-recipes-mangabox/index.json>
- Provider: `mangagoku` v1.0.1 — [`recipes/mangagoku.recipe.json`](recipes/mangagoku.recipe.json)
- Publisher fingerprint: `YHER sKHD LDx3 4Fqq Goz2 yg` (`publisherId` `brainervirus`, key `mangabox-key-1`)
- Domains: `www.mangagoku.com`, `*.2xstorage.com`, `*.waitst.com`
- Languages: `en` · Content flags: `nsfw: true`, `suggestive: true`, `violence: true`
- Operations (all GET): `search`, `browseLatest`, `browsePopular`, `detail`, `chapters`, `pages`
- Platform support: **Web (official gateway) + Desktop** (desktop fetches directly with no account required; web routes through the shared Cloudflare Worker gateway, which supplies the policy-derived `Referer: https://www.mangagoku.com/` — verified 200 for search, chapters API and `*.2xstorage.com` images in the 2026-12-20 live egress spike)

Verify the checked-in signed bundle and registry locally with
`node scripts/sign.mjs --verify` (after `npm ci --ignore-scripts`). Compare the
fingerprint with the publisher through a separate channel before confirming an
install in the app.

## Recipe notes and upstream limits

- **Custom Next.js theme, not classic Madara markup.** The live site serves a
  server-rendered Next.js app behind Cloudflare. The query-string Madara archive
  knobs (`?s=…&post_type=wp-manga`, `?m_orderby=latest|views|rating|trending`)
  are ignored server-side (they return the latest-updates home page), and
  `/page/N/` is a 404 (`/page/2/?m_orderby=latest` answers 308). The measured
  live routes used by the recipe are:
  - **Search** — `GET /search?q={query}&page={page}`; 28 cards per page.
    `/search/story/{term}` is Cloudflare-challenged (403) and `/search?q=`
    renders the empty search page. Out-of-range pages return the same empty
    search page (0 cards → `hasMore: false`).
  - **Browse latest** — `GET /manga-list/latest-manga?page={page}`; 24 cards
    per page (`page=0` and past the end answer 404).
  - **Browse popular** — `GET /manga-list/hot-manga?page={page}`; 24 cards per
    page.
- **Card selectors.** Result cards are direct children of one grid:
  `items: "div.grid > div.group"`. Title and slug come from `h3 > a`
  (`strip-html` and `path-segment` index 1 on the relative `/manga/{slug}` href);
  the cover is the direct `src` on `img` (no lazy `data-src`).
- **Detail.** `GET /manga/{slug}` (no trailing slash). `items: "body"`; the slug
  is read from the first `/manga/{slug}/chapter-…` link (the Start Reading
  button), title from `h1`, description from `.prose-summary`, cover from
  `img[class*="bg-stone-800"]`. The `og:image`/canonical tags live in `<head>`
  and are not reachable from a `body` item.
- **Tags are single-valued here.** The v2 HTML map resolves each field to its
  first matching element (scalar semantics), so `tags` yields the first genre
  chip only (`a.max-w-full[href^="/genre/"]`). The site lists four to eight
  chips per series.
- **Selector guard.** The SDK selector matcher walks ancestors for descendant
  (` `) combinators up to the parser document wrapper, whose `tagName` is
  `null`, and throws on a page that has a matching element outside the ancestor
  chain. The recipe therefore avoids descendant chains whose left compound is a
  tag (for example `main a`); it uses single compounds or child (`>`)/combinator
  selectors only (`div.grid > div.group`, `div[data-page] > img`,
  `a[href^="/manga/"][href*="/chapter-"]`). Keep that rule when editing.
- **Chapters JSON API.**
  `GET /api/manga/{slug}/chapters?limit={limit}&offset={offset}` returns
  `{"success":true,"data":{"chapters":[{"chapter_name","chapter_slug","chapter_num","updated_at","view"}],"pagination":{"total","limit","offset","has_more"}}}`.
  Newest first in the payload; the engine sorts ascending by the mapped numeric
  `chapter_num`. `limit` is capped at 100 server-side; this recipe declares
  `limit` default/max 100 and `mode: "offset"` pagination with
  `totalPath: json.data.pagination.total`, so the v2 chapter feed spans pages
  (solo-leveling: 260 chapters across 3 requests, `complete: true`,
  including the `chapter-0` prologue and half chapters such as `chapter-164-5`).
  Very long series exceed the engine's 20-request / 2,000-row feed budget
  (martial-peak reports 3,877 chapters), in which case the feed returns
  `complete: false` with a continuation token.
- **Pages and `imageReferer: "origin"`.** Chapter HTML is
  `GET /manga/{slug}/{chapter_slug}` (no trailing slash; the trailing-slash URL
  redirects). The reader server-renders
  `<div data-reader-pages><div data-page="N"><img src="…"></div></div>` and the
  recipe selects `div[data-page] > img` (`src`, `absolute-url`), yielding all
  pages in document order (solo-leveling chapter 200: 117 pages; sample
  chapters range from ~20 to ~130 pages). Images are `.webp` on rotating host
  classes: `img-r1/img-r2.2xstorage.com`, `imgs-2.2xstorage.com`,
  `storage/storage4.waitst.com`.
- **Hotlink protection (the reason for `imageReferer: "origin"`).** Image hosts
  answer **403** without a `Referer`, **403** with the chapter-page URL as
  `Referer`, and **200 `image/webp`** only with the exact site root
  `Referer: https://www.mangagoku.com/` (trailing slash required). The recipe
  declares `"imageReferer": "origin"` on the `pages` operation; the engine
  derives `https://www.mangagoku.com/` from the operation origin and puts it on
  every returned page. This is the first live consumer of that field.
- **Cover images share the same hotlink gate.** Cover thumbs on the same CDN
  (both `*.2xstorage.com` and `*.waitst.com`) also answer 403 without
  `https://www.mangagoku.com/`. The recipe sets root `"imageReferer": "origin"`
  (landed in MangaVerse `dce364f4` / PR #741) so search/browse/detail cover
  fetches carry the host-derived `Referer: https://www.mangagoku.com/`.
- **Domains are minimal and wildcarded where the CDN rotates.**
  `www.mangagoku.com` is the canonical host (`source`); the apex redirects to
  `www`, so it is not declared. Image/cover hosts rotate across numbered
  subdomains, so `*.2xstorage.com` (covers `img-r1`, `img-r2`, `imgs-2`) and
  `*.waitst.com` (covers `storage`, `storage4`) are declared. Any new host
  class observed later is refused by the engine and requires a domain add plus
  a family `revision` bump.
- **Content flags.** The catalogue includes explicit adult genres (`adult`,
  `hentai`, `pornographic`, `smut`, `erotica`, plus `solo-sex`-type titles) and
  action/violence series, so all three flags are `true`. The source is English.
- **Headers and methods.** All operations are direct `GET`s. HTML operations
  send `accept: text/html,application/xhtml+xml`; the chapters API sends
  `accept: application/json`. No `contextHeaders`, cookies or credentials are
  declared or used.

## Publish

1. Fork or copy the template, rename it and use `main`. In `family.json` set
   `name`, stable unique registry, publisher and key IDs, and the exact public
   HTTPS Pages `baseUrl` including the trailing slash.
2. Add SDK v1/v2 JSON recipes under `recipes/`. Use unique provider IDs and
   simple filenames. Remove `signed/<id>.json` when dropping a provider.
   Increase the family-wide `revision` on each changed release, including
   reverts; clients reject rollback and conflicting digests at the same
   revision.
3. [Generate keys and set the Actions secret](keys/README.md). Commit the
   public key.
4. With Node 24, run `npm ci --ignore-scripts` and `node scripts/validate.mjs`.
   Pull requests validate without secrets. Enable **Settings → Pages → GitHub
   Actions**, protect main, then merge or run the workflow on main. It signs,
   verifies and uploads a Pages artifact. The deployed `index.json` is
   authoritative; CI rewrites the checked-in `signed/` and `index.json` in the
   working tree before staging `dist/`.
5. Check the deployed registry and publish its fingerprint independently. Share
   the Pages URL. Users can choose **Add to web app** or **Add to desktop app**,
   compare fingerprints and review permissions before confirming. To import the
   family in a registry-capable client, use the absolute Pages `index.json` URL.
   App versions without link support can import a `signed/<id>.json` URL manually.

## Wire format

`registry-import.ts` reads `name`, `registryUrl`, `publisherKeys`, and `entries`.
Each entry has `name`, `manifestUrl` and a v2 descriptor. `manifestUrl` equals
`artifactLocator` and serves the raw recipe. For individual installs,
`recipe-install.ts` accepts `{descriptor, recipe, publisherKeys}`. The app derives
the provider manifest itself. `installUrl` (bundle), `fingerprint` (full) and
`displayFingerprint` (grouped, also used for `fp`) are Pages conventions outside
the signed descriptor. The links assume client route support. A same-site
fingerprint alone cannot establish publisher identity.

`scripts/sdk.mjs` is a generated ESM snapshot from MangaVerse
`ad9d73c737228af5093d5ca4f2961e5343275a46` (esbuild 0.28.2, Node platform,
external `zod` and `tldts`). It includes the SDK recipe schema **with
`imageReferer: z.literal("origin")` on both the recipe root** (landed in
`dce364f4` / PR #741 for cover fetches) **and the `pages` operation** (landed
in `adae00aa` / PR #738 for chapter pages), the canonical SHA-256 digest, plus
descriptor parsing, agreement, signing bytes and fingerprint helpers from
`registry-signatures.ts`. Verify the checked-in registry with
`node scripts/sign.mjs --verify`. CI runs `node scripts/sign.mjs` with the
secret before verifying. Verification checks the local public key, signatures,
recipe digests, bundles and index; device trust and revocation remain client
decisions.

## Source policy

The 2026-12-20 policy guidance calls for declaring clearance needs where
supported, GET-only web access for approved sources, and user-assisted desktop
clearance once per domain. The checked-out `docs/overhaul/05-providers.md`
excludes circumvention and spoofing. The current strict schema has no generic
clearance field. Document requirements in the family README until supported;
never distribute cookies, credentials or bypass code. Signing does not grant
web approval. The recipe does not bypass Cloudflare or any access control: all
operations are direct GETs of publicly served pages and the image Referer is
the host-derived origin the CDN requires.

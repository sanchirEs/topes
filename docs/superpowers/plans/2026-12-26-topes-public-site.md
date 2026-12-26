# Topes Public Site Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A complete, fast, static www.topes.mn: catalog, product pages, quote list and the approved alarm home page.

**Architecture:** Astro builds plain files from JSON data and one photo per product. Small vanilla TypeScript modules add search, the quote list and the home page scenes. A check script stops the build on bad data. Nothing on the public site needs a server.

**Tech Stack:** Node 22, Astro 7, TypeScript, sharp, Vitest, Playwright, Fontsource fonts. No UI framework on public pages.

**Spec:** `docs/superpowers/specs/2026-12-26-topes-new-site-design.md`. Look and behavior: `docs/redesign/prototype/`. Text: `docs/redesign/content-and-colors.md`.

The second plan, `2026-12-26-topes-dashboard-and-launch.md`, builds on this one.

## Global Constraints

- Code goes in a new **private** repository, `topes-web`. Paths below are relative to it. "Old repo" means `sanchirEs/topes`.
- Never commit the old SQL dump or customer questions to it.
- Colors: `#f8e32d` `#141417` `#26282e` `#2d2f32` `#6e6e6e` `#808080` `#e5e5e5` `#ffffff`. No others, except inside photos.
- Fonts: Fira Sans Extra Condensed 800/900, Golos Text 400/500/600, Handjet 600, served from our own site.
- Site language `mn`. Prices as `110,000₮`.
- No VAT claim, no "90 projects / 35 engineers / 18 years", no unit on cables, until the owner confirms them.
- 320 to 2560 px wide, touch, mouse, keyboard, reduced motion. Contrast 4.5:1, except the company name in the dark opening. Touch targets 44 px, except lamps.
- A phone's first load is under 1 MB. Largest content visible within 2.5 s on mid-range phone and 4G settings.
- Products are never redrawn by AI. Only real photos and cutouts.
- Every task with visible UI uses the seven skills in the old repo's `CLAUDE.md`. Copy that file and `.claude/skills/` over in Task 1. Never run impeccable's launcher or hooks.
- The prototype is a reference. Rewrite its code, do not paste it.

## Review Focus

1. Someone types `C2000` with Latin letters: they find `С2000` written in Cyrillic. (Task 2)
2. A saved quote list holds a product that is now hidden or has a new price: the item leaves quietly or shows today's price, and the page still works. (Task 2)
3. An old Google link with Cyrillic in it, `/болид/product/656`: lands on `/product/656`. (Tasks 4 and 10)
4. JavaScript fails or is blocked: every product, price and phone number is still readable and linked. (Tasks 5 and 7)
5. The browser blocks storage or clipboard (Messenger's built-in browser often does): the list works for the visit, and copy shows the phone number instead. (Task 3)

## Files

| Path | Job |
|---|---|
| `data/*.json`, `photos/`, `cutouts/` | All content |
| `src/lib/types.ts`, `check.ts`, `catalog.ts`, `format.ts`, `list.ts` | Pure logic, shared with the dashboard later |
| `src/components/` | `Photo`, `Header`, `Footer`, `QuoteList`, `CatalogPanel`, `ProductCard` |
| `src/home/` | `Alarm`, `Scenes`, `Room`, `Services` components, with `signal.ts`, `scenes.ts`, `room.ts` |
| `src/pages/` | One file for each address |
| `scripts/` | `import-old.ts`, `check-data.ts`, `compare-live.ts`, `make-tugrik.py` |
| `tests/unit`, `tests/e2e` | Vitest, Playwright |

---

### Task 1: Project and data

**Files:** Create `package.json`, `astro.config.mjs`, `vercel.json`, `src/lib/types.ts`, `src/lib/check.ts`, `scripts/import-old.ts`, `scripts/check-data.ts`, `scripts/compare-live.ts`, `data/*.json`, `photos/`, `cutouts/`. Test `tests/unit/check.test.ts`, `tests/unit/data.test.ts`.

**Interfaces (produces):**

```ts
type Step = 'detect'|'control'|'alarm'|'kill'|'exit'|'power';
type PlaceId = 'shop'|'office'|'home'|'store';
interface Product { id:number; name:string; description:string; price:number; unit:string|null;
  step:Step; category:number; photo:string|null; hidden:boolean; order:number }
interface Category { id:number; name:string; order:number }
interface Kit { id:PlaceId; name:string; ask:string; ready:boolean; items:{id:number; qty:number}[] }
interface Site { emergencyPhone:string; officePhone:string; email:string; address:string; facebook:string }
interface Content { products:Product[]; categories:Category[]; kits:Kit[]; site:Site }
interface Problem { path:string; message:string }   // message in Mongolian, shown in the dashboard
checkContent(c:Content, photos:Set<string>): Problem[]   // [] means good
```

- [ ] **Step 1:** Scaffold Astro with `site:'https://www.topes.mn'`, `trailingSlash:'never'`, `build:{format:'file'}`. `vercel.json`: `cleanUrls:true`, `trailingSlash:false`. Scripts: `check` = `node scripts/check-data.ts`, `build` = `npm run check && astro build`, `test` = `vitest run`, `e2e` = `playwright test`.
- [ ] **Step 2: Write failing tests** for `checkContent`. Start from one good fixture. Each change gives exactly one problem at the named path:

| Change | `path` |
|---|---|
| name `"  "` | `products.560.name` |
| price `0`, `-5`, `10.5` or `"100"` (four cases) | `products.560.price` |
| category `99` | `products.560.category` |
| photo `nope.png` | `products.560.photo` |
| two products with id 560 | `products.560.id` |
| kit item with id 9999 | `kits.shop.items` |
| kit item that is hidden | `kits.shop.items` |
| kit item qty `0` | `kits.shop.items` |
| `ready:true` with no items | `kits.shop.items` |

  Photo `null` is allowed: the page shows the plain drawing.
- [ ] **Step 3:** Run `npx vitest run tests/unit/check.test.ts`. Expected: FAIL, `checkContent` missing.
- [ ] **Step 4:** Implement `checkContent`. Run again. Expected: PASS.
- [ ] **Step 5:** Write `scripts/import-old.ts <old-repo-path>`. It reads the old `products.json` and `product_categories.json`, takes `step` from `docs/redesign/prototype/data.js`, copies photos to `photos/{id}-{first 8 of sha256}.{ext}`, and copies `prototype/c/` to `cutouts/{id}.webp`. Rules:
  - Trim names. `price` is the old `price` field, not `total`.
  - `unit` is `null` for all.
  - `photo` is `null` for 663, 680, 682, 683 and 696 (other shops' marks). Do not copy those files.
  - `hidden:false` for all 133. 589 (БЗЛ) has status off in the old data, but the old site ignores that field and shows it today. Keep it visible.
  - Drop the quotes around `"Рубеж"`. Keep HIKVISION.
  - Kits come from `KITS` in the prototype's `app.js`, all `ready:false`.
- [ ] **Step 6: Write `data.test.ts`:** 133 products; ids unique, 560 to 697; steps count `{detect:24, control:43, alarm:9, kill:9, exit:32, power:16}`; id 560 costs 110000; `checkContent` returns `[]`.
- [ ] **Step 7:** Run the import, then `npm run check && npm test`. Expected: PASS. Set one price to 0 and run `npm run build`. Expected: it stops and names the product. Undo.
- [ ] **Step 8:** Write `scripts/compare-live.ts`: fetch `https://www.topes.mn/shopcategory/{1..10}`, read name and price of each product, print differences, exit 1 on any. Run it. Expected: 0 differences.
- [ ] **Step 9:** Commit `Add project, product data and data checks`.

### Task 2: Prices, search and the quote list

**Files:** Create `src/lib/format.ts`, `src/lib/catalog.ts`, `src/lib/list.ts`. Test `tests/unit/{format,catalog,list}.test.ts`.

**Interfaces (produces):**

```ts
money(n:number): string
fold(s:string): string        // for matching: lower case, look-alike Latin to Cyrillic, no spaces or - – . /
search(products:Product[], q:string, step:Step|''): Product[]
shown(products:Product[]): Product[]                    // not hidden, by category order then product order
STEPS: {id:Step; label:string}[]                        // labels from the prototype
type List = Record<string, number>                      // product id to quantity
readList(raw:string|null): List                         // never throws
priced(list:List, products:Product[]): {rows:{product:Product; qty:number; sum:number}[]; total:number}
listText(list:List, products:Product[]): string
mailLink(list:List, products:Product[], email:string): string
```

- [ ] **Step 1: Write failing tests:**

```ts
money(110000) === '110,000₮'
fold('C2000-USB') === fold('С2000 usb')            // Latin C and Cyrillic С
search(all,'c2000','').length === 18
search(all,'тунгус','').every(p => p.step === 'kill')
search(all,'','detect').length === 24
search(all,'zzzz','') equals []
readList(null), readList('{bad'), readList('[1]') each equal {}
readList('{"560":2,"561":-1,"x":3,"563":1.5,"564":1e9}') equals {'560':2,'564':999}
priced({'560':2,'9999':1}, all) → one row, total 220000
priced with 560 hidden → no rows, total 0
listText({'560':2}, all) contains 'Хаягладаг утаа мэдрэгч ИП-212-64', '№560', 'x 2', '110,000₮', '220,000₮'
decodeURIComponent(mailLink(…)) starts with 'mailto:info@topes.mn?subject=' and contains the same lines
mailLink for 133 products is under 2000 characters: it keeps the total and the first rows, then 'Бусад: N бүтээгдэхүүн'
```

- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement. `fold` maps `aceopxkmtbh` to `асеорхкмтвн`. Quantities are whole numbers from 1 to 999.
- [ ] **Step 4:** Run `npm test`. Expected: PASS. Commit `Add prices, search and quote list logic`.

### Task 3: Frame of every page

**Files:** Create `src/layouts/Page.astro`, `src/styles/base.css`, `src/components/{Header,Footer,QuoteList,Photo}.astro`, `src/components/quote-list.ts`, `scripts/make-tugrik.py`, `public/fonts/tugrik-*.woff2`. Test `tests/e2e/frame.spec.ts`, `tests/unit/fonts.test.ts`.

**Interfaces:**
- Consumes: Task 2 `list.ts`, `money`.
- Produces: `<Page title description image? noindex?>` with a default slot. `<Photo product size sizes />`: responsive webp, or a plain line drawing when `photo` is null. Any `<button data-add="560">` adds to the list. Event `list:change` on `document` with `detail: List`. Export `addMany(items:{id:number;qty:number}[])`, which raises each quantity to at least `qty`, so adding a kit twice does not double it.

- [ ] **Step 1: The ₮ sign.** None of the three fonts has it, Google's own files included. Without a fix each phone draws its own. `make-tugrik.py` (fontTools) takes the Cyrillic `Т` of Fira 800, Fira 900, Golos 400, 500, 600 and Handjet 600, adds two slanted strokes matched to that weight's stem, and saves one-glyph fonts named `Topes Tugrik`. Use `unicode-range:U+20AE`, first in each font stack. Commit the output and the fonts' OFL license text.
- [ ] **Step 2: Write failing `fonts.test.ts`:** each `tugrik-*.woff2` exists, is under 3 KB, and maps U+20AE. Implement, run, expect PASS. Look at `110,000₮` at 16, 40 and 120 px in all three fonts.
- [ ] **Step 3: Write failing `frame.spec.ts`** against `/contact` (a stub page for now), at 320, 390, 820 and 1440 px:
  - all of Бүтээгдэхүүн, Үйлчилгээ, Тухай, Холбоо барих can be reached, through the menu button on narrow screens. Өрөөгөө хамгаал appears only when some kit is `ready`;
  - Escape closes the menu and focus returns to its button;
  - `scrollWidth <= innerWidth`;
  - no request leaves our own site;
  - add 560 twice, reload: the count is 2 and the total is `220,000₮`;
  - with `localStorage` throwing, adding still works and nothing is logged as an error;
  - with the clipboard refused, copy shows `7717 4532`;
  - phone links are `tel:+97699114532` and `tel:+97677174532`.
- [ ] **Step 4:** Implement. The list dialog has four actions: Имэйлээр илгээх, Хуваалцах (only if `navigator.share` exists), Хуулах, Залгах. Preload only the fonts used on the first screen.
- [ ] **Step 5:** Run `npm run build && npm run e2e -- frame`. Expected: PASS. Commit `Add page frame, fonts and quote list`.

### Task 4: Product and category pages, old links

**Files:** Create `src/pages/product/[id].astro`, `src/pages/category/[id].astro`, `src/components/ProductCard.astro`. Modify `vercel.json`. Test `tests/e2e/product.spec.ts`, `tests/unit/redirects.test.ts`.

**Interfaces (produces):** `<ProductCard product />`, a real link to `/product/{id}` plus an add button.

- [ ] **Step 1: Write failing tests:**
  - `dist/product/{id}.html` exists for all 133 ids, and `dist/category/{1..10}.html` exist;
  - 560's page shows the name, `110,000₮`, an add button, a call link, and up to 4 other products from its category;
  - the description is left out when it only repeats part of the name (560's is `ИП-212-64`);
  - with 589 set to hidden in a test copy of the data, its page sends to `/category/8`. The empty category 4 sends to `/shop`;
  - 663, which has no photo, shows the drawing and still looks complete;
  - `vercel.json` has these permanent redirects and nothing more: `/:cat/product/:id(\\d+)` to `/product/:id`, and `/shopcategory/:id(\\d+)` to `/category/:id`.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement. Hidden and empty pages use `Astro.redirect(to, 301)` in the page. In a static build that writes a small redirect file, checked in a trial build, and it works on any host. The five longest names are the layout test.
- [ ] **Step 4:** Run. Expected: PASS. Commit `Add product and category pages and old links`.

### Task 5: Catalog panel

**Files:** Create `src/components/CatalogPanel.astro`, `src/components/catalog-panel.ts`, `src/pages/shop.astro`. Test `tests/e2e/catalog.spec.ts`.

**Interfaces (produces):** `<CatalogPanel />`, and an event `catalog:show` with `detail:{step:Step|''}` that sets the filter and scrolls to the panel.

Behavior as in the prototype: LCD search field, seven filters with counts, one lamp for each shown product, wires from lamps to cards when the matches fit one row, pointing at a lamp reads it out, clicking finds it, 20 cards then "Бусдыг харах".

- [ ] **Step 1: Write failing tests:**
  - with JavaScript off, `/shop` has a link for every shown product, with price;
  - lamps equal the number of shown products, not a fixed 133;
  - `c2000` gives 18; the detector filter gives 24; `zzzz` shows the full "not found" text at 320 px;
  - `/shop?q=тунгус&step=kill` opens filtered, and Back from a product returns to the same results;
  - clicking a lamp gives one product and one wire;
  - keyboard only: search, filter, open a product, add it. Focus is never lost after a filter;
  - lamps are hidden from screen readers, and the result count is announced.
- [ ] **Step 2:** Run. Expected: FAIL. **Step 3:** Implement: all cards are in the HTML, the script hides and shows them. **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit `Add catalog panel`.

### Task 6: About, contact, not found, search engines

**Files:** Create `src/pages/{about,contact,404}.astro`, `src/pages/robots.txt.ts`, `src/pages/sitemap.xml.ts`, `src/pages/share/[id].jpg.ts`, `src/lib/seo.ts`. Test `tests/e2e/seo.spec.ts`.

**Interfaces (produces):** `productLd(p:Product, site:Site): object`.

- [ ] **Step 1: Write failing tests:**
  - the built site contains none of: `Easton`, `Modesto`, `Lorem`, `infomain@gmail.com`, `2.6m`, `appointment.html`, `НӨАТ`;
  - `уггал` appears nowhere: that sentence uses `үзлэг`, which the same page already says;
  - titles and descriptions are unique on all pages, and each page has a canonical address on `https://www.topes.mn`;
  - the sitemap lists shown products, non-empty categories, `/`, `/shop`, `/about`, `/contact`, and nothing hidden;
  - a product page has `Product` data with an `Offer`, price `110000`, currency `MNT`, and no stock claim;
  - the share image is 1200 x 630 and under 200 KB;
  - without `SITE_LIVE=1`, every page is `noindex` and robots.txt disallows everything. With it, neither.
- [ ] **Step 2:** Run. Expected: FAIL. **Step 3:** Implement, with text from `content-and-colors.md`. Leave out the insurance and license answers and the "100% guarantee" line, and list them for the owner: they are legal claims. **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit `Add about, contact, 404 and search engine data`.

### Task 7: Home page, alarm and five scenes

**Files:** Create `src/pages/index.astro`, `src/home/{Alarm,Scenes,Services}.astro`, `src/home/{signal,scenes}.ts`, `src/assets/home/` (smoke, powder and wall from the prototype). Test `tests/e2e/home.spec.ts`.

**Interfaces:** Consumes `catalog:show`. Produces `route(id:SceneId, w:number, h:number): [number,number][]` in `signal.ts`, and page order Alarm, Scenes, Room slot, CatalogPanel, Services, Footer.

- [ ] **Step 1: Write failing tests:**
  - pressing the call point sets `aria-pressed` true, pressing again sets false;
  - untouched, scrolling past 30% of the first scene starts the alarm;
  - the first screen has a visible link Бүтээгдэхүүн at 320 x 568, 844 x 390 and 1440 x 810, and it reaches the catalog in one press;
  - each wire leaves a scene at the same x where the next one enters;
  - the door scene shows the number of shown products from the data;
  - "Мэдрэгч үзэх" opens the catalog on detectors;
  - reduced motion: no pinned scenes, everything readable;
  - JavaScript off: every heading, paragraph and link is visible;
  - an error thrown inside one scene leaves the rest of the page working;
  - sound plays only after its own button is pressed;
  - no page errors while scrolling top to bottom and back.
- [ ] **Step 2:** Run. Expected: FAIL. **Step 3:** Implement from the prototype. Stop the animation loop when no scene is on screen. Load scene images one screen ahead. **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Compare with the prototype side by side at 1440 and 390 px, for every scene. Fix differences that are not in the spec's change list.
- [ ] **Step 6:** Commit `Add home page alarm and scenes`.

### Task 8: The room

**Files:** Create `src/home/Room.astro`, `src/home/room.ts`, `src/lib/slots.ts`, `src/assets/home/r-*.webp`. Test `tests/unit/slots.test.ts`, `tests/e2e/room.spec.ts`.

**Interfaces (produces):**

```ts
type SlotKind = 'ceiling'|'panel'|'siren'|'callpoint'|'sign'|'door'|'extinguisher'|'wall';
CUTOUTS: Record<number, {kind:SlotKind; file?:number}>          // 650 uses the picture of 649
SLOTS: Record<PlaceId, Partial<Record<SlotKind, [x:number,y:number,w:number][]>>>   // from the prototype's KITS
place(kit:Kit): {id:number; at:[number,number,number]}[]        // pieces past the last free slot are not drawn
```

- [ ] **Step 1: Write failing tests:**
  - `place` for the shop kit gives the prototype's positions;
  - 9 ceiling detectors draw as many as there are slots, while the list and total count all 9;
  - a product without a cutout is in the list and total, and not drawn;
  - with every kit `ready:false`, the home page has no room and no link to it. With `SHOW_DRAFT_KITS=1` it does, marked Жишээ багц;
  - with drafts shown, totals are shop `608,100₮`, office `675,100₮`, home `692,000₮`, warehouse `2,749,100₮`;
  - switching places fast ends on the right total, and adding a kit twice does not double it;
  - ceiling devices are not under the header at 844 x 390.
- [ ] **Step 2:** Run. Expected: FAIL. **Step 3:** Implement. **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit `Add the room`.

### Task 9: Speed, other browsers, worst cases

**Files:** Create `.github/workflows/check.yml`, `tests/e2e/{speed,worst}.spec.ts`. Modify what fails.

- [ ] **Step 1:** Workflow: unit tests, build and e2e in Chromium, Firefox and WebKit. Skip it when only `data/` or `photos/` changed. This container has only Chromium, so the other two run on GitHub.
- [ ] **Step 2: Write `speed.spec.ts`:** at 390 px, `/` loads under 1 MB before any scroll. With 4x slower CPU and 4G settings, the largest content shows within 2.5 s on `/`, `/shop` and `/product/560`.
- [ ] **Step 3: Write `worst.spec.ts`** with a data fixture: 200-character name, name with no spaces, price 999,999,999, 1 product, 600 products, no kits. Check 320, 390, 820, 1440 and 2560 px: nothing overflows and nothing overlaps.
- [ ] **Step 4:** Run the impeccable critique by hand, then `break-ui`. Fix what they find.
- [ ] **Step 5:** All three browsers pass on GitHub. Commit `Check speed, browsers and worst cases`.

### Task 10: First preview

- [ ] **Step 1:** The owner connects `topes-web` to Vercel, or allows our Vercel connection to reach their team. Set `SHOW_DRAFT_KITS=1`. Leave `SITE_LIVE` unset.
- [ ] **Step 2:** On the preview address check: `/болид/product/656` answers 308 to `/product/656`; `/shopcategory/8` to `/category/8`; `/shop/a/b0210.phtml` and `/products-search-detail-C67200190111.shtm` answer 404; pages are `noindex`. (Old spam in the form `/?view/item/1` shows the home page, whose canonical address is `/`. A static site cannot refuse it.)
- [ ] **Step 3:** The owner opens it on a real Android phone and an iPhone: press the alarm, find a product, send a list by Messenger.
- [ ] **Step 4:** Fix what they report, then start the second plan.

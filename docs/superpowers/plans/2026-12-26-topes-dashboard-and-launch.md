# Topes Dashboard and Launch Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Someone who does not code can change prices, products, photos, kits and contacts from a phone. Then the new site replaces the old one.

**Architecture:** `/admin` is a static Preact page. It talks to three small Vercel functions that check a Google login and read or write the site's JSON files as GitHub commits. Each commit rebuilds the site. Drafts live in the editor's browser until published.

**Tech Stack:** Everything in the first plan, plus Preact, `jose`, Google Identity Services and the GitHub REST API. No database.

**Spec:** `docs/superpowers/specs/2026-12-26-topes-new-site-design.md`

**Needs first:** `2026-12-26-topes-public-site.md`, Tasks 1 to 10.

## Global Constraints

- All constraints of the first plan. The dashboard is in Mongolian and works at 320 px.
- Secrets exist only as Vercel environment variables: `GITHUB_TOKEN`, `SESSION_SECRET`. Settings: `GOOGLE_CLIENT_ID`, `ADMIN_EMAILS`, `GITHUB_REPO`, `GITHUB_BRANCH`. Never in the browser, code or logs. The owner enters them in Vercel, never in chat.
- `GITHUB_TOKEN`: fine-grained, only `topes-web`, Contents read and write, Commit statuses read.
- The login list is checked on every request, not only at login.
- Commits carry the owner's GitHub identity, because the free Vercel plan deploys nothing else. The editor is in the message, as a last line `Edited-by: name@example.com`.
- Uploads are under 4.5 MB for each request. Photos are shrunk to at most 1600 px and 1 MB first.
- Hide, never delete. New ids start at 1000 and are never used again.

## Review Focus

1. Two people publish at the same time: the second sees what changed and keeps their draft. Nothing is overwritten. (Task 2)
2. An iPhone photo (HEIC, 5 MB, sideways): it uploads the right way up, or says plainly why not. (Task 4)
3. A price typed as `110,000`, `110 000₮` or `110000.`: all mean 110000. `1.5сая` is refused. (Task 3)
4. The login ends in the middle of editing: the draft is still there after logging in again. (Task 3)
5. The connection drops during publish: the person learns whether it was saved, and trying again does not save twice. (Task 2)

---

### Task 1: Login

**Files:** Create `api/session.ts`, `server/session.ts`, `src/pages/admin.astro`. Test `tests/unit/session.test.ts`.

**Interfaces (produces):**

```ts
allowed(email:string, list:string): boolean                       // list is comma separated
makeSession(email:string, secret:string, now:Date): Promise<string>     // signed, 7 days
readSession(req:Request, env:Env, now:Date): Promise<{email:string}|null>   // signature, date and list
sameOrigin(req:Request): boolean
```

`GET /api/session` returns the email or 401. `POST` takes Google's `credential`. `DELETE` logs out.

- [ ] **Step 1: Write failing tests** with a locally made key in place of Google's:
  - an address on the list gets in, also with other letter case or spaces around it; one not on the list gets 403;
  - an empty `ADMIN_EMAILS` lets nobody in;
  - refused with 401: wrong audience, wrong issuer, expired token, `email_verified:false`, bad signature;
  - a changed cookie, an 8-day-old cookie, and an address removed from the list after login each read as `null`;
  - a POST or DELETE from another origin, or with no Origin, gets 403;
  - the cookie is `HttpOnly; Secure; SameSite=Strict; Path=/api`.
- [ ] **Step 2:** Run. Expected: FAIL. **Step 3:** Implement with `jose` and Google's published keys. `/admin` is `noindex`, absent from the sitemap and not linked. **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit `Add dashboard login`.

### Task 2: Reading and publishing

**Files:** Create `api/content.ts`, `server/github.ts`, `src/lib/changes.ts`. Test `tests/unit/{github,changes,publish}.test.ts`.

**Interfaces (produces):**

```ts
interface Change { path:string; from:unknown; to:unknown }        // path 'products.560.price', 'kits.shop.items', 'site.email'
diff(a:Content, b:Content): Change[]
apply(c:Content, changes:Change[]): Content
clashes(mine:Change[], theirs:Change[]): Change[]                 // same path, different result
interface Store { read(ref?:string): Promise<{sha:string; content:Content; photos:string[]}>;
  putBlob(base64:string): Promise<string>;
  commit(baseSha:string, content:Content, photos:{path:string; blob:string}[], message:string): Promise<string>;   // throws Moved
  status(sha:string): Promise<'building'|'live'|'failed'>;
  history(page:number): Promise<{sha:string; at:string; email:string; summary:string}[]> }
```

One function serves all of this. `GET /api/content` returns `{sha, content}`. `GET /api/content?status={sha}` returns the build state. `PUT /api/content?photo={id}` returns `{blob, path}`. `POST /api/content` takes `{baseSha, publishId, changes, photos}` and returns `200 {sha}`, `409 {sha, theirs}` or `422 {problems}`.

- [ ] **Step 1: Write failing tests** against a fake GitHub kept in memory:
  - `apply(a, diff(a,b))` equals `b`, for an edited price, a new product, a hidden product, a changed kit and a new email;
  - a publish makes one commit with only the changed files, message `Үнэ: ИП-212-64 110,000₮ → 120,000₮`, last line `Edited-by: …`. Five or more changes give `12 өөрчлөлт`;
  - someone else published first: 409, with their changes, and no commit;
  - GitHub refuses the branch update because it moved between read and write: also 409;
  - bad data: 422 with the problems from `checkContent`, and no commit;
  - the same `publishId` sent twice makes one commit and returns the same `sha`. The id is a line in the message, looked up in the last 20 commits;
  - a photo that is not really a JPEG, PNG or WebP by its first bytes gets 422, and so does a path outside `photos/`;
  - every route without a session gets 401;
  - GitHub down gives 502 with a Mongolian message and no token in it.
- [ ] **Step 2:** Run. Expected: FAIL. **Step 3:** Implement with GitHub's blob, tree, commit and ref calls, `force:false`. The state comes from the commit status that Vercel writes. Photo names are `{id}-{first 8 of sha256}.webp`, so an old photo is never replaced. **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit `Add publishing through GitHub`.

### Task 3: Products screen, draft and publish

**Files:** Create `src/admin/{App,Products,ProductForm,PublishBar}.tsx`, `src/admin/draft.ts`, `src/lib/price.ts`. Test `tests/unit/{draft,price}.test.ts`, `tests/e2e/admin.spec.ts`.

**Interfaces (produces):** `parsePrice(s:string): number|null`. `useDraft(): {content; changes; set(path, value); drop(path); clear()}`, kept in `localStorage` with its `baseSha`. `nextId(products): number`, which is `max(999, ...ids) + 1`.

- [ ] **Step 1: Write failing tests:**
  - `parsePrice` as in Review Focus 3, and `0`, `-5` and empty give null;
  - e2e with the API faked: change a price in the list, reload, the draft is still there, publish, see "Нийтэлж байна", then "Сайтад гарлаа";
  - a price change over 50% asks before it goes into the draft;
  - on 409 the screen lists both values for each clash, and the person picks one for each. Everything else in the draft stays;
  - on a failed build it says the old version is still online, and the draft can be opened again;
  - on 401 the login appears, and the draft is still there after it;
  - offline: the publish button says so and keeps the draft;
  - at 320 px: find a product, change its price and publish, with a number keyboard on the price.
- [ ] **Step 2:** Run. Expected: FAIL. **Step 3:** Implement, using the seven skills. Same colors and fonts as the site, white ground, no scenes. The publish bar always shows the number of waiting changes, and lists them before publishing. **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit `Add products screen and publishing`.

### Task 4: Photos

**Files:** Create `src/admin/photo.ts`, `src/admin/PhotoField.tsx`. Test `tests/e2e/admin-photo.spec.ts`.

**Interfaces (produces):** `shrink(file:File): Promise<Blob>`: webp, at most 1600 px and 1 MB, right way up, location data removed. Throws an error with a Mongolian message.

- [ ] **Step 1: Write failing tests:** a 6000 x 4000 JPEG gives at most 1600 px and 1 MB; a sideways phone photo comes out upright; the result has no EXIF; HEIC in a browser that cannot open it says to save it as JPEG; a PDF renamed `.jpg` is refused; a waiting photo survives a reload.
- [ ] **Step 2:** Run. Expected: FAIL. **Step 3:** Implement with `createImageBitmap` and a canvas. If the browser cannot write webp, use JPEG. Keep waiting photos in IndexedDB and upload them one by one when publishing. **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit `Add product photos to the dashboard`.

### Task 5: Kits, contacts and history

**Files:** Create `src/admin/{Kits,Contacts,History}.tsx`, `api/history.ts`. Test `tests/e2e/admin-more.spec.ts`, `tests/unit/undo.test.ts`.

**Interfaces:** Consumes `diff` and `Store.history` from Task 2, and `place`, `SLOTS`, `CUTOUTS` from the first plan. Produces `undoChanges(before:Content, after:Content): Change[]`.

- [ ] **Step 1: Write failing tests:**
  - a kit shows the room picture, the pieces that will be drawn, the total, and which products have no cutout;
  - "Сайтад харуулах" cannot be switched on for an empty kit;
  - hiding a product that is in a kit says which kit, and does not let it publish until the kit is fixed;
  - contacts: a phone with letters or an email with no `@` is refused, and the new number reaches the header, footer, list and `tel:` links;
  - history shows time in Ulaanbaatar, who and what;
  - undo of an old publish puts its old values into the draft and leaves later changes to other fields alone. If a later publish changed the same field, it says so first.
- [ ] **Step 2:** Run. Expected: FAIL. **Step 3:** Implement. **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit `Add kits, contacts and history`.

### Task 6: Real run on the preview address

- [ ] **Step 1:** The owner makes a Google sign-in client and the GitHub key, and types both into Vercel with a generated `SESSION_SECRET`. Send them a one-page guide.
- [ ] **Step 2:** On the preview address: log in with a listed account and with another one (refused). Change a price and time it until it is live. Expected: under 3 minutes. Undo it.
- [ ] **Step 3:** Publish from two browsers at once. Break the data on a test branch and see the failure shown while the site stays up.
- [ ] **Step 4:** Run the `security-review` skill on `api/` and `server/`. Fix findings.
- [ ] **Step 5:** The person who will edit changes one price on their own phone without help. Fix whatever stops them.

### Task 7: Going live

Do not start before the owner says go. Before that they give: checked kits, or a decision to launch without the room; the VAT answer; the cable unit; the Hobby or Pro decision; dns.mn access.

- [ ] **Step 1:** Put those answers in through the dashboard. Add the VAT line and units if confirmed.
- [ ] **Step 2:** The owner exports the old database and keeps it outside GitHub.
- [ ] **Step 3:** Run `scripts/compare-live.ts`. Expected: 0 differences, or only ones the owner made on purpose.
- [ ] **Step 4:** Write down the current `www` record and its TTL. Look up and write down the MX record too. Expected: `mail.topes.mn`.
- [ ] **Step 5:** Set `SITE_LIVE=1`, unset `SHOW_DRAFT_KITS`, add `www.topes.mn` in Vercel, and redeploy. The owner changes only the `www` record at dns.mn.
- [ ] **Step 6:** Check: `https://www.topes.mn` shows the new site with a valid certificate; robots.txt allows; the sitemap opens; every old product and category address lands right; MX is unchanged; an email sent to info@topes.mn arrives.
- [ ] **Step 7:** If any of these fail and cannot be fixed within 30 minutes, put the old `www` record back.
- [ ] **Step 8:** The owner sends the sitemap to Google Search Console. After two quiet weeks they shut the old site down.

# Topes: new site and dashboard, design

Date: 2026-12-26. Status: waiting for approval.
Look and behavior reference: `docs/redesign/prototype/`. Content reference: `docs/redesign/content-and-colors.md`.

## What we are building, and why

A new www.topes.mn for "Топ Электро Сигнал" ХХК, plus a small dashboard to run it. It replaces the Laravel site completely.
The old site is a template with filler text, and it needs a server and a database to show 133 products.

The visitor should remember the site, understand what they need, and ask for a quote.

Goals:
- The look and feel of the approved prototype.
- The company's own products, prices, text and colors.
- A person who does not code can change a price or add a product.
- No monthly cost. All data lives in the project, with no database.
- Old Google links keep working.

Not in this version: online payment, customer accounts, product questions, a blog, a second language, stock counts.

This fails, even if it runs, if:
- a price on the site is wrong or old;
- the room suggests equipment that does not work together;
- the opening gets in the way of someone who came to look up one part number;
- changing a price needs a developer.

## Approaches

| | How it works | Trade-off |
|---|---|---|
| **A. Static site, own small dashboard (chosen)** | Pages are built ahead of time from product files. The dashboard saves to those files and the site rebuilds. | Free and fast, nothing to hack on the public site. A change takes a minute or two to appear. |
| B. Static site, ready-made editor | An open source editor on top of the same files. | Less to build. Everyone who edits needs a GitHub account, and the screens are generic. |
| C. Site with a database | Changes appear at once. | More to run, secure and back up, and it breaks "all data in the project". |

A was picked in conversation, together with "small dashboard" and "save all data in the project".

### Hosting

Vercel, chosen by the owner, who already runs other projects there.

Known risk, accepted by that choice: Vercel's terms allow the free Hobby plan only for "personal or non-commercial use", and let
Vercel remove a Hobby project without notice. This is a company site. The Pro plan ($20 a month when checked) removes the risk.
Which plan the account is on is not confirmed.

To keep that risk small, the public site is plain files with nothing that only works on Vercel. If the project is ever paused, the
same files go to another host and only the `www` record changes. The dashboard would need its three server functions moved too.

| Free limit | What we need |
|---|---|
| 100 deployments a day | One for each publish |
| 100 GB of traffic a month | About 50,000 full visits at 2 MB each |
| 1,000,000 function calls a month | A few thousand, from the dashboard only |
| 4.5 MB for each upload | Photos are shrunk to under 1 MB first |

Checked on 2026-12-26 in Vercel's terms and docs.

## The parts

```
 owner ── login with Google ──> dashboard ── saves ──> private GitHub repo
                                                             │ rebuild, 1 to 2 minutes
 visitor <──────────── www.topes.mn, plain files <───────────┘
```

1. **Repository.** New and private. This one is public and holds the old code. The old one stays as an archive.
2. **Public site.** Built with Astro into plain HTML, CSS and a little JavaScript. No server code runs for visitors.
3. **Dashboard.** At `/admin` in the same Vercel project, with a few small server functions. It is not linked from the public site and is hidden from search engines.
4. **Data files** in the repository:
   - `data/products.json`: id, name, description, price, unit, step (detector, control, alarm...), category, photo, shown or hidden, order
   - `data/categories.json`, `data/kits.json`, `data/site.json` (phones, address, email, Facebook, hours)
   - `photos/`: one original for each product. Smaller sizes are made at build time.

## Public site

### Home page

In the order of the prototype:

1. **Alarm.** Dark screen, press the call point, the signal starts. Scrolling starts it too.
2. **Five scenes.** Detect, control, alarm, extinguish, exit.
3. **Room.** Shop, office, apartment, warehouse. Kit, total, one button to the quote list.
4. **Catalog panel.** Search, seven filters, lamps, products.
5. **Services, contact.**

Changes from the prototype:
- Two plain links on the first screen, "Бүтээгдэхүүн" and "Өрөөгөө хамгаал", on every screen size. The room was hard to find.
- A phone menu with all links. The prototype hides some of them.
- The filters stay grouped by what the product does. The old brand categories keep their own pages.

### Other pages

- **Product page**, one for each product: photo, name, price, description, add to list, call, and other products from the same category. Most descriptions are under 40 characters, so the page is laid out to look complete with only a name, a price and a photo.
- **Catalog page** `/shop`: the same panel without the opening, for people who know what they want. Every product is a real link in the HTML, so it works without JavaScript.
- **Category pages**, one for each category that has products.
- **About** and **Contact**: the real text from the current site, without the template filler.
- **404 page** with the search.

### Quote list

Kept in the visitor's browser. They can send it by email to info@topes.mn with the text filled in, share it from the phone to
Messenger or Viber, copy it, or call. We store no customer data, so there is nothing to leak.
The list and every message carry product names, numbers, quantities, unit prices and the total.

### Old addresses

| Old | New |
|---|---|
| `/{anything}/product/{id}` | `/product/{id}` |
| `/shopcategory/{id}` | `/category/{id}`, or `/shop` if that category is empty |
| `/shop`, `/about`, `/contact` | same |

Product ids do not change, and an id is never used again for another product. The spam pages left by the old hack return "not found".
We add a sitemap, page titles and descriptions, share images, and product data that search engines read.

### Quality bar

- Works at 320 to 2560 px wide, by touch, mouse and keyboard, and with reduced motion.
- A phone's first load is under 1 MB. Later scenes load as they come near.
- Largest content visible within 2.5 s on a mid-range phone on 4G.
- Text contrast at least 4.5:1. The company name in the dark opening is the one exception, because the logo and the text under it say who we are.
- Fonts are served from our own site and include Ү, Ө and ₮.
- If an animation fails, all text, products and prices are still there.

## Dashboard

In Mongolian, and usable on a phone.

1. **Products.** Search, add, edit, hide, upload a photo. Prices can be edited right in the list.
2. **Room kits.** For each place, pick products and quantities. The photo has fixed spots: ceiling, panel, siren, call point, sign and door. A product with a prepared cutout is drawn there. Any other product still appears in the list and in the total.
3. **Contact details.**
4. **History.** Who changed what and when, with undo.

How it behaves:
- **Login.** Google sign-in, for listed email addresses only. The server checks the list on every request. No passwords to store and no GitHub accounts. Vercel has no free email-code login like the first draft used.
- **Publish.** Changes collect as a draft, then one button publishes them together. The screen shows "publishing", then "live", or what went wrong.
- **Two people editing.** If someone else published first, the dashboard says so, shows the difference and keeps your draft. It never overwrites silently.
- **Checks before saving.** Name present, price a whole number above 0, photo a real image, category exists. A price change over 50% asks "are you sure?".
- **Photos** are shrunk in the browser before upload.
- **Hiding, not deleting.** A hidden product leaves the site, and its old link goes to its category.
- **A failed build changes nothing.** The last good version stays online, and the dashboard shows the failure.

The dashboard's key to GitHub covers only the new repository, is stored as a Vercel secret and never reaches the browser.
On the free plan Vercel only deploys commits made by the account owner, so every publish is saved under the owner's GitHub identity. The editor's
email goes in the commit message, which is where History reads it from.

## Going live

1. Build on a Vercel preview address, hidden from search engines. The owner checks it on a real phone.
2. Export the old database one last time and keep it outside any public repository.
3. Compare all prices with the live site again, on the day.
4. Change only the `www` record at the current domain provider (dns.mn). The rest of the domain stays where it is, so **email is not touched**.
5. If anything is wrong, put the old `www` record back.
6. After two quiet weeks, shut the old site down.

`topes.mn` without `www` shows a mail server's default page today. Sending it to `www` is a setting at that provider. It is worth asking for, but does not block launch.

## Testing

- **Data:** every product has a name, price, category and photo. No duplicate ids. Kits only use products that exist and are shown. A build with bad data stops.
- **Prices:** all 133 compared with the old site.
- **Old links:** every old product and category address lands on the right page.
- **Site:** the prototype's worst cases, run in Chromium, Firefox and Safari's engine, plus one real Android phone and one iPhone.
- **Dashboard:** login refused for strangers, two people editing, failed build, bad photo, undo.

## Build order

1. Data files, product, catalog, category, about and contact pages, and old links. This is already a usable site.
2. The home page from the prototype.
3. The dashboard.
4. Checks and going live.

The prototype is throwaway code. Its design is kept and its code is rewritten.

## Needed from the owner

Blocks launch:

| What | Why | Until then |
|---|---|---|
| Real kits for the four places, checked by an engineer | The current ones are invented | The room stays switched off |
| Do prices include VAT? | Saved VAT amounts contradict each other: 55 of 133 fit "included" | The site says nothing about VAT |
| Are cable prices for one metre? | Four cables cost 990 to 4,950₮ with no unit | Those four show no unit |
| New photos for five products | They carry other shops' marks: 663, 680, 682, 683, 696 | Those five show a plain drawing |
| Google emails of the people who edit | For the login list | Only the owner's |
| The Vercel plan: Hobby or Pro | Decides if the site can be removed without notice | We build the same way on either |
| Access to the dns.mn account | To change the `www` record | The site stays on the preview address |

Can come later: whether "90 projects, 35 engineers, 18 years" is right (left out until confirmed), whether HIKVISION returns
(the category is empty), and a check of the new Mongolian lines.

## Decisions made here, to correct if wrong

- A new private repository.
- Astro for the site.
- Quote lists go out by email, share, copy or phone, with no form that stores data.
- No product questions at launch.
- Google sign-in for the dashboard.

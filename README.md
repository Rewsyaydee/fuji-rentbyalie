# Fuji.rentbyAlie

Mobile-first rental site for one Fujifilm X-M5 kit, run by Aliya in Bandar
Bukit Puchong 2. Straight-out-of-camera photos, honest daily rates, a live
availability calendar and a booking bag that builds a pre-filled WhatsApp
message — no accounts, no database, no payment gateway.

- **Owner:** Nur Aliya Batrisya Binti Mohd Nasrul
- **WhatsApp:** +60 12-370 9024 · **Instagram:** @fuji.rentbyalie
- **Pickup:** Bandar Bukit Puchong 2, Selangor
- **Disclaimer:** Not affiliated with FUJIFILM Corporation.

## Stack

- Next.js 16 (App Router, Cache Components) · React 19 · TypeScript
- Tailwind CSS 4 (via `@tailwindcss/turbopack`)
- GSAP + ScrollTrigger, Lenis, Framer Motion for scroll-driven motion
- React Three Fiber + Three.js for the procedural X-M5 hero (falls back to a
  static hero image on reduced-motion, low-power or no-WebGL devices)
- Vitest for the pricing, date, ICS and bag logic

## Getting started

```bash
npm install
cp .env.example .env.local   # optional — the site runs without any env vars
npm run dev                  # http://localhost:3000
```

| Script | What it does |
| --- | --- |
| `npm run dev` | Local dev server |
| `npm run build` | Production build |
| `npm run start` | Serve the production build |
| `npm run lint` | ESLint |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Vitest suite (pricing, dates, ICS, storage, WhatsApp) |

## Environment variables

All optional — documented in `.env.example`.

| Variable | Purpose |
| --- | --- |
| `GCAL_ICS_URL` | Private `.ics` link to the rental calendar. Powers live busy dates in the date picker through `/api/availability` (cached 5 minutes, only date ranges are returned). |
| `NEXT_PUBLIC_GCAL_EMBED_URL` | Public Google Calendar embed URL, used only when `GCAL_ICS_URL` is empty. |
| `NEXT_PUBLIC_SITE_URL` | Canonical URL for metadata, sitemap and robots. |

## Where things live

| File | What to edit |
| --- | --- |
| `src/data/site.ts` | Business facts, WhatsApp number, socials, hero copy, manifesto, gallery captions, rate tiers, logistics, T&Cs, FAQ, PDPA wording, `SITE.heroMode` (`auto` / `3d` / `static`). |
| `src/data/cameras.ts` | The X-M5 kit: name, price reference, `units`, the five kit rows and their hotspot coordinates on the flat-lay (`%` x/y), kit image paths. |
| `src/app/globals.css` | Brand tokens — cream `#F5F0E6`, ink `#4A382C`, beige `#C8B69A`, mustard `#E8CF69`. |
| `src/lib/pricing.ts` | Rate tiers and quote maths (RM65 / RM60 / RM55 per day, RM50 deposit per item). |
| `src/components/` | Page sections (`Hero*`, `FleetSection`, `ArchiveCarousel`, `SoocSlider`, `RatesSection`, `AvailabilitySection`, `BookingSteps`, `TermsSection`, `FaqSection`, `Footer`) and the booking bag. |

## Photo drop-in paths

Best results: JPEG or WebP, 2400 px on the long edge, quality ~82, sRGB.
Keep the same filenames and the site picks the new photo up with no code change.

```
public/images/gallery/winter/   winter-01.webp … winter-04.webp   (portrait: winter-03)
public/images/gallery/sunset/   sunset-01.webp … sunset-04.webp   (sunset-01 = hero, sunset-02 = hero LCD swap)
public/images/gallery/greens/   greens-01.webp … greens-07.webp
public/images/extras/           extra-city.webp, extra-museum.webp
public/og.jpg                   1200 × 630 social share card
```

Real kit photos replace the placeholders in `public/images/kit/`:

```
public/images/kit/kit-flatlay.webp   1600 × 1000 — the five-item flat-lay
public/images/kit/camera-body.webp   1200 × 900
public/images/kit/kit-lens.webp      1200 × 900
public/images/kit/flash.webp         1200 × 900
public/images/kit/batteries.webp     1200 × 900
public/images/kit/charger.webp       1200 × 900
public/images/kit/sd-card.webp       1200 × 900
public/images/kit/bag-strap.webp     1200 × 900
```

When the real flat-lay arrives, nudge the hotspot positions (`hotspot.x`,
`hotspot.y` in `src/data/cameras.ts`) so the numbered dots sit on the items.

**Never commit IC / MyKad / passport images or PDFs.** They are not part of the
site and the repo ignores nothing that would need them — keep them out of
`public/` entirely.

## How booking works

1. Pick a start and end date on the Availability calendar — rental days are
   inclusive (10–12 = 3 days), busy dates come from the ICS feed.
2. Choose Self-Pickup or Lalamove, add the kit to the **Booking Bag**
   (persisted in `localStorage`).
3. The drawer formats the dates, days, rate, deposit, total and pickup method
   into a WhatsApp message → `https://wa.me/60123709024?text=…`.
4. Nothing is charged online. Aliya confirms the dates on WhatsApp and sends a
   DuitNow QR for the RM50 deposit.

## Deploy

1. Push this repo to GitHub (private).
2. Vercel → **Add New… → Project** → import the repo. Framework preset: Next.js.
   No build settings to change (`npm run build`).
3. Add `GCAL_ICS_URL` (and optionally `NEXT_PUBLIC_SITE_URL`,
   `NEXT_PUBLIC_GCAL_EMBED_URL`) in Vercel → Settings → Environment Variables,
   then redeploy once so the cached `/api/availability` route picks them up.
4. Point `NEXT_PUBLIC_SITE_URL` at the final domain and redeploy.

# Version B v2: "Strategy in motion"

Branch: `redesign/aviation-v2`, cut from the v1 redesign branch `claude/project-thread-c701gm`.
Production (Version A) is `main` at `e3a870d` and is untouched.

## Safety / rollback
- Local backup branch `backup/production-e3a870d` and tag `production-backup-2026-12-01` point at `e3a870d`
  (created locally; push them to GitHub only with the owner's OK).
- Nothing reaches rahulmehra.co.in until this branch is merged into `main`.
- After a merge, roll back with Cloudflare Pages → Deployments → last Version A deployment → "Rollback to this deployment",
  or `git revert -m 1 <merge-commit>` on `main`.

## What changed from v1
Home page chapters (App.tsx):
1. Runway loader (unchanged component, now also obeys the site's Motion switch).
2. `flight/FlightHero` — one pinned GSAP timeline: cabin window with snowy peaks → zoom through the glass into the sky →
   statement + four focus areas → the 3D airliner in a new **midnight livery** (gloss black, gold trim, red tail;
   `createAirliner({ livery: 'midnight' })`) climbs through with Rahul's "spec sheet" → sky fades to night.
3. `flight/Offerings` — PMP® Learning Path and Personalised 1:1 Coaching on black, exact Coming Soon copy from main.
4. `flight/GlobeNetwork` — `three/dotGlobe.ts`: dotted continents (city lights brighten dots), blue rim, orbit rings,
   white great-circle trails with small aircraft; the globe turns to India → UK → Switzerland → USA → UAE → Japan.
   Routes are illustrative and labelled as such.
5. ProfileStory, WindowSeat (window gallery), InflightReading, FinalApproach from v1, then an IST clock strip.
- `flight/ScheduleDock` — the white "Book a schedule" pill (links to `#coaching`), bottom centre on the home page.
- v1 chapters `CinematicHero`, `GlobeRoutes`, `ServicesBoard` are kept in `components/aviation/` (not deleted).

## Motion
`src/lib/motion.ts`: follows the OS reduced-motion setting by default. Visitors can switch with the footer
"Animations On/Off" button; `?motion=full` or `?motion=reduced` in the URL sets it too (stored as `rm-motion`).
Many Windows PCs have "Animation effects" turned off, which makes browsers report reduced motion; those visitors
get calm, stacked panels until they turn animations on.

## Photos
`src/assets/v2/`: window peaks (Unsplash photo-1454496522488), sky (photo-1513002749550), study desk for the PMP card
(photo-1434030216411) — Unsplash License, downloaded and compressed to WebP. Rahul's portraits are the existing site photos.

## Round 2 (owner feedback, 2 Dec 2026)
Home order: FlightHero → **BoardingPass** (issued from a slot, stub tears, stamped) → About (ProfileStory, photo + text,
pass moved out) → **Services** (two neon cards: PMP learning hours 32 h / 18 modules / 69 lessons / 511 questions from
the course's own page, and Coaching "Coming soon" radar; then an appointment card with a call emblem → `#coaching`) →
**FlightPlan** (scroll-flown route through five profile waypoints; not a dated timeline) → **ReelsCabin** (Instagram
reels behind windows 11A–14A; swipe/drag/arrows; opens Instagram's embed in a dialog) → **Reading** (LinkedIn neon cards
+ connect card; books as an arc focus carousel) → contact → Earth (closing scene) → **SiteFooter** (all views).
- Removed: the notepad photo and its Offerings section; the destinations WindowSeat gallery is no longer on the page
  (component kept). Old Footer kept in components/ but no longer rendered.
- "Book a schedule" pill is glass and shows only on the opening scene.
- Theme: lever toggle (role="switch"), dark default, saved in `rm-theme`; v2 tokens in `styles/flight-2.css`.
  Scenes marked `data-dark-scene="theme"` are dark only in the dark theme (header contrast follows).

# Version B — cinematic aviation redesign

Branch: `claude/project-thread-c701gm`. Production (Version A) is `main` at `e3a870d` and is untouched.

## Rollback / safety
- Production only changes when this branch is merged into `main`. Until then rahulmehra.co.in keeps serving Version A.
- Recommended before any merge: on GitHub, create branch `backup/production-2026-12-01` (and tag `production-backup-2026-12-01`) from commit `e3a870d`.
  (The cloud session that built this could only push its own branch, so it could not create these refs itself.)
  A full git bundle of production is also in the project files: `aviation-redesign/production-backup-e3a870d.bundle`.
- If B is merged and you want A back: `git revert -m 1 <merge-commit>` on `main` and push (Cloudflare Pages redeploys),
  or in Cloudflare Pages → Deployments, open the last Version A deployment and choose "Rollback to this deployment" (instant).

## Stack decisions
- Kept React 18 + Vite + TypeScript (already TS). Added Tailwind CSS v4 **utilities only** (no Preflight, so the PMP, coaching,
  support and admin pages keep their existing CSS), the shadcn layout (`components.json`, `@/` alias, `src/components/ui`, `src/lib/utils.ts`).
  `components/ui` is where the shadcn CLI puts components; keeping that path means `npx shadcn@latest add <component>` works unchanged.
- One animation library for scroll: **GSAP + ScrollTrigger** (pinned, scrubbed timelines, like the reference). framer-motion was not added:
  the runway loader's two small effects are CSS now.
- **three.js** directly (no React Three Fiber/Drei) for the hero sky + aircraft and the Earth; both load lazily in their own chunks.
- The airliner is procedural (`src/three/airliner.ts`): no model file to license. Livery is original red/white/gold, no logo or wordmark.
  `dev/lab.html` renders it from fixed angles; `src/assets/aircraft/*.webp` were baked from it for the loader and fallbacks.

## Home page chapters
SiteIntro (runway loader, once per tab session, home only, skipped with reduced motion) → CinematicHero (cabin window zoom → sky →
aircraft) → ProfileStory → GlobeRoutes (3D Earth, routes, dive onto an aircraft) → WindowSeat (window gallery) → ServicesBoard →
InflightReading → FinalApproach. Facts come only from `src/content/profile.ts`, copied from Version A.

## Dev demos
`npm run dev` then open `/dev/demo.html` (supplied component demos) or `/dev/lab.html?view=top-up` (aircraft renders). Neither is in the build.

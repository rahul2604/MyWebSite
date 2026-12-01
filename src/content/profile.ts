/*
 * Rahul's professional facts, exactly as published on the original site (Version A, main @ e3a870d:
 * components/Hero.tsx and components/About.tsx). The redesign only re-presents this content.
 * Do not add roles, figures or achievements here that are not on the original site.
 */

export const NAME = 'Rahul Mehra';

export const ROLES = ['Revenue Strategy', 'Aviation', 'Project Management'] as const;

export const HERO_INTRO =
  'At Air India, I work as a Product Owner, focusing on revenue strategy, pricing and commercial products that help airlines grow revenue. My role also involves launching new routes and bringing teams together to turn plans into action. Outside work, I help professionals prepare for strategy interviews and the PMP® certification.';

/* The three badges under the original hero portrait. */
export const STATS = [
  { title: 'Air India', sub: 'Revenue Management' },
  { title: 'MDI × ESCP', sub: 'MBA, International Business' },
  { title: 'PMP®', sub: 'Certified Professional' },
] as const;

export const ABOUT_HEADLINE = 'Optimising Revenue. Shaping Strategy. Driving Growth.';

export const ABOUT_PARAGRAPHS = [
  "I'm a revenue management professional at Air India, working across aviation revenue strategy, pricing, inventory optimisation and commercial performance, with 7+ years of total work experience, including 4+ years post-MBA.",
  "Alongside commercial strategy, I've led programme management for new route launches, coordinating cross-functional teams to drive execution.",
  'Before Air India, I worked with Vedanta Resources and Max Life Insurance. I studied Mechanical Engineering at NIT Surat, completed an MBA in International Business from MDI Gurgaon and ESCP Europe, and hold the Project Management Professional (PMP®) certification.',
  'Outside work, I make music — mostly on the guitar and piano.',
] as const;

export const FACTS: { label: string; values: string[] }[] = [
  { label: 'CURRENTLY', values: ['Revenue Management, Air India'] },
  { label: 'PREVIOUSLY', values: ['Vedanta Resources · Max Life Insurance'] },
  {
    label: 'EDUCATION',
    values: ['MBA, International Business — MDI Gurgaon & ESCP Europe', 'B.Tech, Mechanical Engineering — NIT Surat'],
  },
  { label: 'CERTIFICATION', values: ['Project Management Professional (PMP®)'] },
  { label: 'BEYOND WORK', values: ['Guitar & piano'] },
];

/* Areas of work named in the About text, used as chapter labels on the globe. */
export const FOCUS_AREAS = [
  { title: 'Revenue strategy', body: 'Aviation revenue strategy, pricing and commercial products that help airlines grow revenue.' },
  { title: 'Inventory & performance', body: 'Inventory optimisation and commercial performance in revenue management at Air India.' },
  { title: 'New route launches', body: 'Programme management for new route launches, coordinating cross-functional teams to drive execution.' },
] as const;

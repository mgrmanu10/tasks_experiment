# Arstotzka — experimental platform

The web application of the experiment: participants act as clerks of the Administrative Decision Office of the fictitious University of Arstotzka and verify applications against the eligibility rules of three calls.

Everything about the study, installation, configuration, sessions and exported data is in the [README at the repository root](../README.md).

## Tech stack

- [Next.js 14](https://nextjs.org/) (App Router, Server Actions) with React 18
- [Tailwind CSS](https://tailwindcss.com/)
- SQLite through [Prisma](https://www.prisma.io/)
- PDFKit and write-excel-file for the exports

## Where things are

| Path | Content |
|---|---|
| `prisma/schema.prisma` | Database schema |
| `prisma/seed/seed_data/dossiers.json` | Experimental material: calls, chained rules, annotated notes in Spanish and their translations, solutions of the inherited values |
| `src/app/page.tsx`, `src/app/actions.ts` | Home page: pseudonymous login and choice of language |
| `src/app/questionnaire/` | Baseline questionnaire |
| `src/app/dashboard/` | The task: dossier selector, rule panel, note, verdict, ratings, NASA-TLX, timers |
| `src/app/experimenter/` | Experimenter panel (password in `.env`) |
| `src/app/end-questionnaire/` | Results screen and the per-participant export |
| `src/lib/` | Scoring, export writers, i18n, material checks |
| `scripts/` | Aggregation of exports, derived measures, simulated participant |

## Commands

```bash
npm install
npx prisma db push && npx prisma db seed
npm run dev                      # or: npm run build && npm run start
npm test
```

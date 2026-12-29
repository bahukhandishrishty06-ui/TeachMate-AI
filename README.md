# TeachMate AI

An AI-powered teaching assistant for **Nursery through Class 5** that helps teachers create worksheets, examination papers, quizzes, question banks, answer keys, marking schemes, and early-learning activities — with **no sign-in required** for instant classroom use.

## Features Implemented

- **Instant Start (No Sign-In):** Opens directly to the dashboard. All database, storage, and AI calls route through `/api/*` Vercel Serverless Functions using a server-only `DEFAULT_TEACHER_ID`.
- **Age-Adapted AI Generator (`/create`):** Supports **Nursery, LKG, UKG, and Classes 1–5** with English, Hindi (Devanagari), and Bilingual generation.
- **Early-Learning SVG Activities:** Print-crisp tracing rows on four-line ruling, counting object grids, join-the-dots puzzles, colouring shapes, and framed drawing boxes.
- **Inline Paper Editor & Question Actions:** Edit prompts/answers/marks inline, reorder or delete questions, regenerate individual questions without repeats, save to Question Bank, and persist changes with deterministic mark recalculation.
- **Multi-Set Papers (`Set A / B / C`):** Generate matched parallel Sets B and C with fresh non-duplicate questions inside the preview toolbar.
- **Devanagari-Safe Export:**
  - **Print / Save PDF** using native browser HarfBuzz shaping + `Noto Sans Devanagari` for accurate Hindi conjuncts.
  - **Word (`.docx`)** download with complex-script (`cs`) font tags, Match-the-Following tables, and a separate Answer Key & Marking Scheme page.
- **Question Bank (`/question-bank`) & Saved Papers (`/library`):** Browse, filter, re-open, edit, and delete saved items.
- **Study Materials (`/materials`):** Paste chapter notes or upload `.txt`, `.md`, or `.pdf` files (max 10 MB) into private Supabase Storage and link ready notes inside the generator.
- **Workspace Settings (`/settings`):** Save default teacher name, school header name, language, and preferred classes.

## Tech Stack

- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, Lucide React, React Router
- **Backend / API:** Vercel Serverless Functions (`/api/*`), Zod validation
- **Database / Storage:** Supabase Postgres (multi-teacher schema with RLS enabled on every table) + private Storage bucket
- **AI:** Google Gemini API (`@google/genai`, server-only)
- **Exports:** A4 `@media print` CSS (Devanagari-safe PDF) & `docx` + `file-saver` (Word export)
- **Tests:** Vitest

## Setup & Deployment Guide

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Supabase (for saving papers, bank & materials)
1. Create a new Supabase project.
2. Open the **SQL Editor** and run [0001_initial_schema.sql](supabase/migrations/0001_initial_schema.sql).
   - This creates all 8 tables, indexes, triggers, private `study-materials` bucket, RLS policies, and the default teacher profile row.

### 3. Configure Environment Variables
Copy `.env.example` to `.env` for local development (never commit `.env`):
```bash
cp .env.example .env
```
Fill in these **server-only** variables (do **not** prefix with `VITE_`):
- `GEMINI_API_KEY` — Your Google Gemini API key
- `SUPABASE_URL` — Your Supabase project URL
- `SUPABASE_SERVICE_ROLE_KEY` — Your Supabase Service Role key (keep secret!)
- `DEFAULT_TEACHER_ID` — `00000000-0000-4000-8000-000000000001` (matches seeded profile)

### 4. Run Locally
- UI only: `npm run dev`
- Full app including `/api/*` serverless functions: `npx vercel dev`

### 5. Deploy to Vercel
1. Import this Git repository in Vercel.
2. Add the same 4 environment variables in **Project Settings → Environment Variables**.
3. Deploy. (Optional: turn on Vercel Deployment Protection if you want to keep the live URL private since there is no login screen.)

## Scripts
- `npm run typecheck` — Type-checks both `src/` and `api/`
- `npm run test` — Runs unit tests (`Vitest`)
- `npm run build` — Runs TypeScript check + production Vite build

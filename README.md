# Youth Service Philippines Website

Simple, thesis-friendly YSP website scaffold using:

- HTML
- Tailwind CSS v4.2
- Vanilla JavaScript
- Supabase (PostgreSQL, Auth, Storage)

## Current scope

This repository currently includes:

- Phase 1 project setup
- Phase 2 auth and route guard foundations
- first-half Phase 3 public Supabase integration
- shared UI shell
- live public reads and form submissions
- SQL schema
- Row Level Security policies
- beginner-friendly setup docs

## Stack versions

- Tailwind CSS `4.2.1`
- Supabase JS `2.98.0`

## Quick start

1. Install dependencies:

```bash
npm install
```

2. Create a local environment file:

```bash
cp .env.example .env
```

3. Add your Supabase values in `.env`.

4. Generate the public config and compile Tailwind:

```bash
npm run build
```

5. Serve the project root with any static server.

The generated deployable files are placed in `dist/`.

## Project structure

```text
public/              Static HTML pages
assets/css/          Tailwind input and compiled output CSS
assets/js/           Modular browser JavaScript
assets/vendor/       Browser-ready third-party scripts
assets/images/       Site images
docs/                Setup documentation
scripts/             Small build helpers
supabase/            SQL schema and RLS policies
dist/                Generated deployment output
```

## Core environment variables

- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`

## Build commands

- `npm run dev` copies the Supabase browser bundle, generates `assets/js/env.js`, and watches Tailwind CSS
- `npm run build` generates env config, copies the Supabase browser bundle, builds CSS, and prepares the static `dist/` folder

## Deployment

- Vercel: deploy `dist/`
- Netlify: publish `dist/`

## Demo notes

- Use `supabase/seed.sql` if you want quick sample chapters, programs, and chapter updates for a demo.
- Create admin and chapter-head accounts manually in Supabase Auth.
- Assign chapter-head accounts to chapters from the Admin Dashboard user-management panel.

Detailed setup steps are in [docs/setup.md](c:\Users\ellie\Downloads\jam-ysp\docs\setup.md).

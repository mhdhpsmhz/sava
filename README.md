# Sava

Sava is a personal link archive for saving web pages and YouTube videos, organizing them with categories and tags, and reviewing collection analytics.

## Requirements

- Node.js 22.12+, 24.x, or 26+
- npm
- Optional Supabase project for account authentication and cloud sync

## Setup

1. Install dependencies with `npm install`.
2. For Supabase authentication and cloud sync, copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
3. Start the development server with `npm run dev`.

## Commands

- `npm run dev` starts the development server.
- `npm run build` creates a production build.
- `npm start` runs the production server.
- `npm run lint` checks the source with ESLint.
- `npm run clean` removes the Next.js build output.
- `npm run test` runs unit and component tests with Vitest and React Testing Library.
- `npm run test:watch` runs Vitest in watch mode.
- `npm run test:e2e` runs browser tests with Playwright.
- `npm run test:all` runs Vitest and Playwright.

Install the Playwright Chromium headless browser once with `npx playwright install chromium --only-shell` when Edge is not available locally.

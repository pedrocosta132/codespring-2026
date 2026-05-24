# Pressu — local setup

Pressu evaluates product listing URLs (via crawl + AI) or photos from your webcam. The app is a [TanStack Start](https://tanstack.com/start) frontend with a [Convex](https://convex.dev/) backend.

## Prerequisites

- **Node.js** — a current LTS version (e.g. 20+)
- **npm** (or another package manager that runs the scripts in `package.json`)

## 1. Install dependencies

```bash
npm install
```

## 2. Convex project

The backend lives in `convex/`. The first time you run the dev stack, Convex will guide you to log in and create or link a deployment.

- Run `npm run dev` (see below), or run `npx convex dev` once and follow the prompts.

`npm run dev` runs a one-off Convex sync (`npx convex dev --once`) and then starts the Vite app and `convex dev` together.

## 3. Environment variables

1. Copy the example env file:

   ```bash
   cp .env.example .env.local
   ```

2. Set **`VITE_CONVEX_URL`** in `.env.local` to your Convex deployment URL.  
   After `npx convex dev` (or the first successful `npm run dev`), Convex usually writes this into your local env file for you—if not, copy it from the [Convex dashboard](https://dashboard.convex.dev/) for your deployment.

3. **`VITE_CONVEX_SITE_URL`** is listed in `.env.example` for setups that need the Convex site URL; fill it if your deployment or hosting docs require it.

**Important:** Crawling and AI run **inside Convex actions**, not in Vite. Do not rely on putting `FIRECRAWL_API_KEY` or `OPENROUTER_API_KEY` only in `.env.local` for the backend—set them on the Convex deployment:

```bash
npx convex env set FIRECRAWL_API_KEY fc-your-key
npx convex env set OPENROUTER_API_KEY sk-or-v1-your-key
```

- [Firecrawl](https://www.firecrawl.dev/) — used to scrape listing pages.  
- [OpenRouter](https://openrouter.ai/) — used for listing classification, multi-model reviews, and photo vision. Add credits at [openrouter.ai/credits](https://openrouter.ai/credits) (the app uses paid models, not free tiers).

See `.env.example` for a short checklist.

## 4. Run the app

```bash
npm run dev
```

- **Frontend:** [http://localhost:3000](http://localhost:3000) (see `vite.config.ts` for the port).  
- **Convex:** watches and pushes functions from `convex/` to your dev deployment.

### Webcam (photo) evaluations

Camera access needs a **secure context**: use **HTTPS** in production or **localhost** in development.

## Other scripts

| Command        | Purpose                                      |
| -------------- | -------------------------------------------- |
| `npm run build` | Production build + TypeScript check          |
| `npm run start` | Run the built server (after `npm run build`) |
| `npm run lint`  | Typecheck + ESLint                           |
| `npm run format`| Prettier                                     |

## Project docs

For architecture, data model, and pipeline details, see [`AGENTS.md`](./AGENTS.md).

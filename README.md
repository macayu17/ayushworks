# Ayush Kumar Portfolio Website

Personal portfolio website built with React and Vite.

Live site: https://ayushh.in

## Run Locally

```bash
npm install
npm run dev
```

Open `http://localhost:5173`.

## Portfolio View Counter

The count lives in one row of a Cloudflare D1 database and is served by `worker/index.js`. The local Vite development server uses a browser-local count. The Vercel copy forwards `/api/portfolio-meta` to `ayushh.in` (see `vercel.json`), so both share one count.

## Deploy

The site runs on Cloudflare Workers, configured in `wrangler.jsonc`.

```bash
npm run build
npx wrangler d1 migrations apply portfolio --remote
npx wrangler deploy
```

An optional `GITHUB_TOKEN` secret raises the GitHub API limit for the contributions list.

## Edit Content

- Projects: `src/data/projects.js`
- About: `src/components/About/About.jsx`
- Skills: `src/components/Skills/Skills.jsx`
- Contact: `src/components/Contact/Contact.jsx`

## Author

Ayush Kumar  
GitHub: https://github.com/macayu17

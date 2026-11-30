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

The production API uses [CounterAPI v2](https://docs.counterapi.dev/api/endpoints/v2/). Configure these server-side variables in the Vercel project:

- `COUNTER_API_WORKSPACE` holds the v2 workspace slug.
- `COUNTER_API_TOKEN` holds a token with permission to read and increment the counter. Store it as a secret.
- `COUNTER_API_COUNTER` is the counter slug and defaults to `portfolio`.
- `COUNTER_API_VIEW_OFFSET` adds the previous total to a fresh counter. It defaults to the recorded baseline of 389. Use the last known displayed total for a fresh counter if available, 119 for imported raw v1 counts, or 0 if the v2 counter already includes the displayed total.

The local Vite development server uses a browser-local count.

## Edit Content

- Projects: `src/data/projects.js`
- About: `src/components/About/About.jsx`
- Skills: `src/components/Skills/Skills.jsx`
- Contact: `src/components/Contact/Contact.jsx`

## Author

Ayush Kumar  
GitHub: https://github.com/macayu17

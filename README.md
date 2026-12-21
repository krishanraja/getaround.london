# getaround.london

Mobile-first web app that picks the fairest Tube station for two to four people to meet, then shows live pubs, bars and cafés right by the exit. Live at https://getaround.london.

**The outcome:** someone in London gets a fair station and a good place by its exit in about a minute, on a phone,
and sends the plan to a friend. Krish has set no North Star or number for this repository. What is live, what is
blocked and the one next action are in [`docs/STATE.md`](docs/STATE.md), section "Open".

- **One ask per screen**: "Where are you?", "Where are they?", then the result. A start point can be a station or anywhere on a line.
- **Equal time / Fastest / Fewest changes** ranking over a (station, line) graph: start from any of 633 London
  rail stations, meet at one of 329.
- **Live venues** by the exit from Google Places, **live line status** from TfL, plan **deep links** and native share.
- One-off sessions: no plan or account is stored. The browser keeps only what the donation note needs (visits, and
  whether it was shown); a feedback note is stored when someone sends one. Nothing scrolls and no text is truncated, on any screen size.

## Stack

Vite + TypeScript + Tailwind (compiled, no CDN). Five Vercel functions in `api/`: `venues` (places), `status` (TfL
lines), `plan` (the `/p` share page), `og` (its preview card) and `feedback`.

```
npm install
npm run dev        # app at http://localhost:5173 (the `api/` functions need `vercel dev`)
npm test           # routing, places, status, links, share cards, feedback
npm run check:secrets
npm run build
```

## Google Places (live venues)

`GOOGLE_MAPS_API_KEY` (server-side only) enables `/api/venues` live results from Places API (New) Nearby Search:
rating, review count, open now, good for groups, Maps link. Restrict the key to Places API (New) and set a daily
quota. Without it the app falls back to Gemini (below) and the curated picks.

## TfL line status

`/api/status` reads TfL Open Data line status. Optional `TFL_APP_KEY` raises TfL's rate limit.

## Pages for search and AI

`npm run build` runs `scripts/build-pages.ts` after Vite, all computed by the same routing code as the app:

- 465 station-pair answer pages (`/meet/<a>-and-<b>`), each with the three ways (equal time, fastest, fewest
  changes) and a FAQ for the ways people ask ("halfway point", "quickest place", "fewest changes", "pub halfway").
- 31 station pages, the `/meet` hub, `/about`, `/privacy`, `/terms`.
- Four guide pages, one per search intent, each with a form that opens the plan: `/halfway-between-two-stations`,
  `/where-to-meet-a-friend-in-london`, `/group-meetup-london`, `/how-to-plan-a-meetup-in-london`.
- A 1200x630 social card per page under `/og/` (`scripts/cards.ts`, satori + resvg, about 33 s for all of them);
  the home card is `/og/home.png`.
- `sitemap.xml` as an index over `sitemap-core.xml`, `sitemap-stations.xml` and `sitemap-meet.xml`, every URL
  with its card as an image entry. `lastmod` is `PAGES_UPDATED` (default in the script): bump it when page content
  changes. The build fails if a sitemap URL has no page or card.
- `llms.txt` (which page answers which question, plan-link format, every slug) and `llms-full.txt` (every pair
  answer in plain text).

## Feedback

The speech-bubble button in the header opens a short form. The browser posts to `/api/feedback`, same origin,
and holds no key. `api/feedback.ts` validates the note, rate-limits the sender (5 notes per address per 10
minutes, per instance) and forwards the clean row server to server to a Control Center route, which stores it in
`public.product_feedback` (Mindmaker OS). It needs two server variables, `FEEDBACK_FORWARD_URL` and
`FEEDBACK_FORWARD_BEARER` (a bearer that allows only that one write). This app holds no database address or key.
Without them the form says it could not send. Whether both are set in Vercel is tracked in `docs/STATE.md`.

## Secret guard

The repository is public. `npm run check:secrets` fails on any key-shaped string in a tracked file (CI runs it),
and `npm run build` ends by scanning `dist/` for key shapes, server variable names and database addresses, so a
Vercel deploy fails too. It prints file, line and kind, never the value.

## Donations and install

From someone's second visit, a one-off note slides over the header with a link to Stripe (`DONATE_URL` in
`src/support.ts`; empty hides it). In Chrome and Edge an install button appears in the header when the browser
offers to install the app.

## Gemini

`GEMINI_API_KEY` is read **server-side only** by `api/venues.ts`; it never reaches the browser bundle.
The endpoint only accepts known station ids (no free-form prompts) and is CDN-cached per station for 24 h,
so spend is bounded to roughly one call per station per day. Without a key, or on any upstream failure,
the app shows the curated venues only. `GEMINI_MODEL` optionally overrides the default `gemini-2.5-flash`.

## Deploy (Vercel)

Production deploys from `main`. Environment variables live in Vercel (a GitHub variable is not visible to Vercel
builds): `GOOGLE_MAPS_API_KEY`, `GEMINI_API_KEY`, `FEEDBACK_FORWARD_URL`, `FEEDBACK_FORWARD_BEARER`, optional
`TFL_APP_KEY`, `GEMINI_MODEL`. Domain: getaround.london
(Vercel DNS), www redirects to the apex.

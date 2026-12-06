# IPOS.Plan · Dushanbe implementation

Start the app with `npm run dev` and open [the dashboard](http://127.0.0.1:3105/dashboard). The existing library remains at `/`. Both open the same plans saved in this browser.

## Dashboard design

The overview groups project status, upcoming work, and plan links in one place. Its task queue follows the hierarchy of Linear’s project overview and milestones. The campus illustration and cobalt palette carry over from the IPOS.Plan design reference. [Linear Projects](https://linear.app/docs/projects) · [Linear Project Milestones](https://linear.app/docs/project-milestones)

The revised dashboard combines the supplied full-width cobalt composition with the Dushanbe campus illustration. The hero links to the last-edited plan. Compact task counts sit above the searchable plan library, while the work queue and publications have a dedicated area beside it on desktop.

Browser captures with local sample plans are available for [desktop light](dashboard-mix-light.png), [desktop dark](dashboard-mix-dark.png), and [mobile](dashboard-mix-mobile.png).

## Site-wide design

The dashboard’s cobalt palette and frosted navigation extend to the full workspace. The editorial links use a smaller capsule, and the Plans, Agent, Team, and Admin screens use translucent surfaces to group the controls each page needs. The production board uses consistent lane boundaries, the calendar highlights the current date, and analytics keep totals and charts in separate sections.

The editor uses frost on its sticky toolbar. Shared snapshots and published plans place their status and print action in a bar aligned with the document. The application error, reader errors, and 404 page use the same recovery layout. Controls respond to focus and state changes, and Agent feedback has a short appearance transition. Reduced transparency restores solid surfaces, and reduced motion removes the Agent reveal.

| Reference | App surface |
| --- | --- |
| Dashboard and library | `/dashboard` and `/` |
| Agent | `/agent` |
| Plan editor and approval | `/plan/[id]`, with stage, planned date, and approval in the task inspector |
| Directory, profile, workload | `/activists`, `/activists/[id]`, `/activists/workload` |
| Editorial board, calendar, analytics | `/board`, `/calendar`, `/analytics` |
| Admin sign-in and workspace | `/admin/login` and `/admin` |
| Shared snapshot and published plan | `/view#p=…` and `/p/[id]` |
| Recovery and 404 | App Router error boundary with retry and dashboard actions, plus a branded missing-page screen |

## Data and setup

- Dashboard totals, deadlines, and publication dates come from IndexedDB. The planner retains its local autosave, history, import, export, and backup flows.
- The Agent processes local plan and team data. The chat keeps a separate conversation for each plan while the page is open. Its five quick queries include upcoming deadlines and planned publications. It searches tasks, accepts `Создай задачу: Название`, and resolves `Назначь «Название задачи» Имя Фамилия` against the selected plan and local roster. Both edits require confirmation in the chat and check the plan version before writing.
- For local admin access, run `npm run setup:admin`, then restart the app. The command creates `.env.local` with a random password and a separate session secret. Use `IPOS_ADMIN_PASSWORD` from that file to sign in. If `.env.local` already exists, add the credentials there and keep its other settings. A hosted deployment loads `IPOS_ADMIN_PASSWORD` (24–256 characters) and `IPOS_ADMIN_SESSION_SECRET` (at least 48 characters) from its own server environment. The workspace shows drafts from the browser after sign-in.
- Public publishing uses the existing publication service with `BLOB_READ_WRITE_TOKEN` and `IPOS_PUBLISH_ACCESS_KEY`. Shared snapshots work from their link without those settings.
- Publication dates and approval feedback use local editorial metadata. Portable JSON and shared snapshots retain the existing document format.

## Verification

- The production build and TypeScript check passed on Next.js 16.4.5. ESLint passed for application source and the changed browser tests.
- Vitest passed 133 tests, including editorial data and publication concurrency with a mocked storage provider. Playwright passed all 31 browser regression tests.
- An additional Chromium walkthrough covered 13 routes at five viewport and theme combinations, including a full local Admin session and the shared snapshot. The published reader rendered a fixture, and the unconfigured publishing API returned its expected unavailable response. Live Vercel Blob publishing was outside the local verification.
- The site-wide pass checked 18 screen states at 320, 390, 768, and 1440 px in both themes. It exercised local Admin sign-in and sign-out, a real shared snapshot, a publication fixture, a synthetic app error and retry, a 404 response, print preview, and the reduced-motion and reduced-transparency settings.

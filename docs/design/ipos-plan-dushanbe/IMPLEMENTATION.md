# IPOS.Plan · Dushanbe implementation

Start the app with `npm run dev` and open [the dashboard](http://127.0.0.1:3105/dashboard). The existing library remains at `/`. Both open the same plans saved in this browser.

## Dashboard design

The overview groups project status, upcoming work, and plan links in one place. Its task queue follows the hierarchy of Linear’s project overview and milestones. The campus illustration and cobalt palette carry over from the IPOS.Plan design reference. [Linear Projects](https://linear.app/docs/projects) · [Linear Project Milestones](https://linear.app/docs/project-milestones)

The revised dashboard combines the supplied full-width cobalt composition with the Dushanbe campus illustration. The hero links to the last-edited plan. Compact task counts sit above the searchable plan library, while the work queue and publications have a dedicated area beside it on desktop.

Browser captures with local sample plans are available for [desktop light](dashboard-mix-light.png), [desktop dark](dashboard-mix-dark.png), and [mobile](dashboard-mix-mobile.png).

| Reference | App surface |
| --- | --- |
| Dashboard and library | `/dashboard` and `/` |
| Agent | `/agent` |
| Plan editor and approval | `/plan/[id]`, with stage, planned date, and approval in the task inspector |
| Directory, profile, workload | `/activists`, `/activists/[id]`, `/activists/workload` |
| Editorial board, calendar, analytics | `/board`, `/calendar`, `/analytics` |
| Admin sign-in and workspace | `/admin/login` and `/admin` |
| Shared snapshot and published plan | `/view#p=…` and `/p/[id]` |
| Recovery | App Router error boundary with retry and dashboard actions |

## Data and setup

- Dashboard totals, deadlines, and publication dates come from IndexedDB. The planner retains its local autosave, history, import, export, and backup flows.
- The Agent processes local plan data. It supports the four quick queries, task search, and `Создай задачу: Название`. Creating a task requires confirmation and checks the plan version before writing.
- Admin sign-in uses server environment variables `IPOS_ADMIN_PASSWORD` and `IPOS_ADMIN_SESSION_SECRET`. The workspace shows drafts from the browser after sign-in.
- Public publishing uses the existing publication service with `BLOB_READ_WRITE_TOKEN` and `IPOS_PUBLISH_ACCESS_KEY`. Shared snapshots work from their link without those settings.
- Publication dates and approval feedback use local editorial metadata. Portable JSON and shared snapshots retain the existing document format.

## Verification

- The production build and TypeScript check passed on Next.js 16.4.5. ESLint passed for application source and the changed browser tests.
- Vitest passed 133 tests, including editorial data and publication concurrency with a mocked storage provider. Playwright passed all 31 browser regression tests.
- An additional Chromium walkthrough covered 13 routes at five viewport and theme combinations, including a full local Admin session and the shared snapshot. The published reader rendered a fixture, and the unconfigured publishing API returned its expected unavailable response. Live Vercel Blob publishing was outside the local verification.

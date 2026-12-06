# IPOS.Plan full-site design reference

See [the application implementation](../IMPLEMENTATION.md) for live route mappings, dashboard design, and configuration.

Open [the site reference](index.html) in a browser. It opens to a clickable map of every screen. The mockup runs offline with fictional participants, sample plans, and simulated Agent and Admin flows.

## Page plan

The route inventory combines this checkout at `1001c26`, the local `origin/main` reference at `fe5fb14`, and `phase3/editorial-analytics` at `3ca9c38`. The Agent is the concept established in the [original Dushanbe reference](../index.html). Editorial approval is shown as an editor state, and app recovery is shown as a system state.

| Screen | Site surface | What the reference shows | Captures |
| --- | --- | --- | --- |
| Агент | Proposed `/agent` | Selected plan, prompt, four shortcuts, and the original campus composition. | [Light](screenshots/agent-light.png) · [Dark](screenshots/agent-dark.png) · [Mobile](screenshots/agent-mobile.png) |
| Контент-планы | `/` · active checkout | Search and status filter, plan list, next deadline, and team workload link. | [Light](screenshots/plans-light.png) · [Dark](screenshots/plans-dark.png) · [Mobile](screenshots/plans-mobile.png) |
| Редактор плана | `/plan/[id]` · active checkout | Document, outline, task properties, and publishing controls. Document first on mobile. | [Light](screenshots/editor-light.png) · [Dark](screenshots/editor-dark.png) · [Mobile](screenshots/editor-mobile.png) |
| Редакционное согласование | State of `/plan/[id]` · Phase 3 | Review status, feedback, approval, and return for revision inside the inspector. | [Light](screenshots/review-light.png) · [Dark](screenshots/review-dark.png) · [Mobile](screenshots/review-mobile.png) |
| Активисты | `/activists` · active checkout | Name and status filters for activists and candidates, with links to profiles. | [Light](screenshots/team-light.png) · [Dark](screenshots/team-dark.png) · [Mobile](screenshots/team-mobile.png) |
| Профиль участника | `/activists/[id]` · active checkout | Participant’s tasks, role, and local notes. | [Light](screenshots/person-light.png) · [Dark](screenshots/person-dark.png) · [Mobile](screenshots/person-mobile.png) |
| Нагрузка команды | `/activists/workload` · active checkout | Assignments and workload by participant, status, and plan. | [Light](screenshots/workload-light.png) · [Dark](screenshots/workload-dark.png) · [Mobile](screenshots/workload-mobile.png) |
| Календарь | `/calendar` · Phase 3 | Week and month views with separate labels for deadlines and publication dates. Mobile agenda. | [Light](screenshots/calendar-light.png) · [Dark](screenshots/calendar-dark.png) · [Mobile](screenshots/calendar-mobile.png) |
| Доска производства | `/board` · Phase 3 | Six production stages and the participant, plan, and deadline on each task card. | [Light](screenshots/board-light.png) · [Dark](screenshots/board-dark.png) · [Mobile](screenshots/board-mobile.png) |
| Аналитика редакции | `/analytics` · Phase 3 | Stage totals, weekly activity, overdue tasks, upcoming publications, and participant workload. | [Light](screenshots/analytics-light.png) · [Dark](screenshots/analytics-dark.png) · [Mobile](screenshots/analytics-mobile.png) |
| Вход в админку | `/admin/login` · main reference | Administrator sign-in layout with a demo entry that collects no credentials. | [Light](screenshots/login-light.png) · [Dark](screenshots/login-dark.png) · [Mobile](screenshots/login-mobile.png) |
| Мои планы | `/admin` · main reference | Local drafts, new-plan entry, storage note, sign-out, and a link to an example publication. | [Light](screenshots/admin-light.png) · [Dark](screenshots/admin-dark.png) · [Mobile](screenshots/admin-mobile.png) |
| Общий снимок | `/view` · active checkout | Read-only shared document with its snapshot date. | [Light](screenshots/snapshot-light.png) · [Dark](screenshots/snapshot-dark.png) · [Mobile](screenshots/snapshot-mobile.png) |
| Опубликованный план | `/p/[id]` · main reference | Read-only published document with its publication date and simplified navigation. | [Light](screenshots/published-light.png) · [Dark](screenshots/published-dark.png) · [Mobile](screenshots/published-mobile.png) |
| Ошибка приложения | `src/app/error.tsx` · active checkout | Storage failure guidance and a retry action. | [Light](screenshots/recovery-light.png) · [Dark](screenshots/recovery-dark.png) · [Mobile](screenshots/recovery-mobile.png) |

The site map has its own [desktop](screenshots/map-light.png), [dark](screenshots/map-dark.png), and [mobile](screenshots/map-mobile.png) captures.

## Shared design

- **Identity and color.** Keep the existing council emblem, Golos Text, cobalt actions, paper surfaces, and ink typography. Apply the companion dark palette across places where students work or read.
- **Navigation.** The workspace header leads to Agent, Plans, Editorial, Team, and Admin. Editorial pages add navigation between Board, Calendar, and Analytics. The sign-in and reader views use a simplified header. The reference map is reached from the prototype footer.
- **Density.** Show campus art where it establishes place, on the Agent entry and sign-in. Use text, lists, date grids, and document layouts within work screens. On mobile, keep the primary content first and reflow secondary information into the page.
- **States.** Use written status labels alongside color. Keep empty results adjacent to filters. Show approval feedback next to the reviewed task, and distinguish snapshots and published plans in their reader headers.
- **Assets.** The prototype reuses the campus illustration, IPOS emblem, and bundled fonts from the first reference. Source links and the generation prompt are listed in the [original asset notes](../README.md).

## Prototype boundaries

Search, filtering, navigation, theme switching, calendar periods, the approval example, and preset Agent questions are interactive. Creation, import, publication, and account entry use example states. The references ship as editable HTML, CSS, and JavaScript within this folder.

## Browser verification

Chromium checked the map and all 15 screen references at 320, 390, 760, 768, 1024, and 1440 px in both themes. The checks covered loaded assets, horizontal overflow, page links, responsive navigation, filters, Agent replies, calendar periods, approval feedback, and theme persistence. The 48 PNGs include a desktop light, desktop dark, and mobile light capture for each screen and the map.

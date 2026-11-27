# Project Map: Corgi Butt

_Last updated: 2026-11-26_

## Overview
- **Project Type**: Next.js 15 (App Router) web app, React 19 + TypeScript
- **Purpose**: A household chore/maintenance tracker. Users organize their home into Rooms → Areas → Tasks, each task has a recurrence frequency, and a weighted status system rolls task completion up into Area and Room "health" indicators (complete/soon/due/overdue).
- **Tech Stack**: Next.js 15 (Turbopack), React 19, TypeScript, Tailwind CSS 4, Supabase (auth + Postgres backend), react-rnd (drag/resize for floorplan view), lucide-react icons.

## Directory Structure
```
corgi-butt/
├── config/              # App-wide config (theme)
├── public/              # Static assets (images, icons)
├── src/
│   ├── app/             # Next.js App Router pages & layouts
│   ├── components/      # Shared UI components & v2 design system + custom icon sets
│   ├── hooks/           # React hooks (currently empty)
│   ├── lib/             # Single Supabase client (supabase/supabase.ts), icon lookup, utils
│   ├── types/           # Shared TS types (floorplan/Room/Area/Task)
│   └── utils/           # Status-calculation logic (task/area/room) + icon config
├── node_modules/         # Dependencies (excluded from scan)
├── .next/, out/          # Build output (excluded from scan)
└── [config files at root: next.config.ts, tsconfig.json, eslint.config.mjs, postcss.config.mjs]
```

## Key Files
- **package.json** — Next.js 15 app, scripts: `dev`/`build` (both use `--turbopack`), `start`, `lint`
- **next.config.ts** — Disables image optimization only in production (`images.unoptimized`)
- **tsconfig.json** — Path alias `@/*` → `src/*`; includes specific dynamic route pathing
- **README.md** — Documents the status-calculation cascade and icon-adding conventions
- **.env.local** — Contains Supabase environment variables (`NEXT_PUBLIC_SUPABASE_URL`, etc.)

## Dependencies (grouped)
### UI / Components
- lucide-react — icon set
- react-rnd — draggable/resizable elements (used in floorplan grid view)
- clsx, tailwind-merge — className/variant utilities

### Data / Backend
- @supabase/supabase-js — Supabase client

### Dev tooling
- typescript, eslint + eslint-config-next — linting/types
- tailwindcss 4 + @tailwindcss/postcss, autoprefixer — styling pipeline
- @svgr/cli — SVG → React component generation

## Source Structure
- **`src/app/`** — Route-based pages:
  - `page.tsx` — Landing page; redirects to `/dashboard` if authenticated, otherwise leads to `/login`
  - `layout.tsx` — Root layout; loads fonts and navigation context
  - `dashboard/` — Main dashboard view (room/area/task hierarchy, health indicators). Default is a card list; a toggle (hidden on mobile) switches to the floorplan view: `Floorplan` container > `RoomGrid` > `Room.tsx` (react-rnd). Room status/star logic lives in both the list cards (this page) and `Room.tsx`
  - `login/`, `create-account/` — Custom authentication flows
  - `calendar-view/` — Filterable task feed/list using Postgres RPC (`get_user_tasks_with_tags`); filters by room/tag/assignee and status; completing a task updates `tasks` (`last_completed`, `last_completed_by`, `forced_marked_incomplete`)
  - `dashboard/[roomId]/page.tsx` — Room detail
  - `dashboard/[roomId]/areas/[areaId]/page.tsx` — Area detail
  - `dashboard/[roomId]/areas/[areaId]/tasks/[taskId]/page.tsx` — Task detail
  - `contexts/NavigationContext.tsx` — Page-transition state (`zoom`/`fade`/`slide`/`none`, direction, click position); `template.tsx` resets it after 500ms
  - Note: there is no `/floorplan` route. `Floorplan` (react-rnd) is a component rendered inside `dashboard/`
- **`src/components/`** — `v2/` design system: `headings`, `images`, `other` (Floorplan, RoomGrid, Room, Loader, MainBackground), `ui/{buttons,cards,inputs,modals,navigation}`. Custom SVG icons in `icons/custom/{area-icons,room-icons,task-icons}` (each with an `index.ts`). `CardInfo` takes an optional `badge` (top-left of the status panel). `FrequencySelector` has a "Custom days" mode: −/+ slider, default 1–90 (`allowCustom`/`minDays`/`maxDays` props); it opens in custom mode automatically when the value isn't a preset.
- **`src/utils/`** — Status calculation utilities (`areastatus.ts`, `roomstatus.ts`, `taskstatus.ts`), icon configurations. 100% helpers: `isAreaFullyComplete`, `getMultipleAreaOverviews` (status + `fullyComplete` per area, one query) in `areastatus.ts`; `isRoomFullyComplete` in `roomstatus.ts`.
- **`src/lib/`** — `supabase/supabase.ts` (single client using `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY`), `getIconComponent.ts`, `utils.ts`.
- **`config/theme.ts`** — Theme config imported by pages (includes `cardGold` for the 100% star).

## Notable Patterns & Architecture
- **Status Cascade**: Tasks have recurrence rules and override status flags (`forced_marked_incomplete`, `forced_completion_status`). Task statuses roll up into Area statuses, which roll up into Room statuses.
- **100% (fully complete) indicator**: Gold star badge (top-left) on area cards (`[roomId]/page.tsx`), room list cards (`dashboard/page.tsx`, via `room.fullyComplete`), and floorplan rooms (`Room.tsx`). Area = at least one task and every task is `complete`. Room = every non-empty area is fully complete AND the room status is green (empty areas count 50% in the room score, so they can block the star). Frequency is stored in days; status math is percent-of-interval, so any integer works.
- **Navigation transitions**: Handled via `NavigationContext` state (not framer-motion); calendar-view uses CSS animation classes (`animate-fade-out`, `animate-slide-down`).
- **Custom Auth**: Hand-built form authentication calling `supabase.auth.signInWithPassword` and `signUp` directly in login/create-account pages.
- **Status Mode & Interactions**: Interactive modes allowing manual status overrides, long-press-to-complete gestures (`CardContainer`), and multi-purpose modal forms for creating/editing rooms, areas, and tasks.

## Open Questions / Gaps
- Area/task detail routes, status-cascade logic, and README claims not yet verified against code.

## Recent Changes
- 2026-11-26: 100% star on area cards, room list cards, and floorplan rooms (`areastatus.ts`, `roomstatus.ts`, `CardInfo.tsx`, `[roomId]/page.tsx`, `dashboard/page.tsx`, `Room.tsx`, `types/floorplan.ts`, `theme.ts`).
- 2026-11-26: `FrequencySelector` custom-days slider (1–90) (`FrequencySelector.tsx`).
- 2026-11-26: Map reconciled with code (removed framer-motion and /floorplan route, added nested dashboard routes, contexts, component layout). Map only; no source changes.

## Open / Next
- Verify detail routes (`[roomId]`, `[areaId]`, `[taskId]`) and status utils in a future session.
- Unverified: Supabase `tasks.frequency` column/constraints accept non-preset values (e.g. 10); FKs (`tasks.area_id`, `task_tags.task_id`, `areas.room_id`) and RLS not checked.
- Known issues reviewed 2026-11-26 and left as-is by choice: deletes only check `error` (RLS zero-row deletes look successful); delete relies on DB cascade; Add modal keeps previously selected tags (`Modal.tsx` resets `selectedtags` only when `editingTask` changes); `handleEditTask` tag save is delete-then-insert (not atomic); name limit is `> 16` but tooltip says 14 (names over 16 can't be backspaced); Add/Edit modals share `modalFrequency`; Add closes/clears before insert completes; tags query lacks `!inner`.
- Decisions pending: let empty areas not count against room color/star; cap area green when any task is overdue (currently 9 complete + 1 overdue of 10 = 90% = green).
- `getMultipleAreaStatuses` is no longer used by `[roomId]/page.tsx`; retire if nothing else calls it.

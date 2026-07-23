# RaceX Racing Simulator

A premium 3D racing simulator built with React Native (Expo) + Three.js, featuring realistic physics, multiple game modes, career progression, and full persistence.

## Run & Operate

- `pnpm --filter @workspace/mobile run dev` — run the Expo mobile app (Metro bundler)
- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- Required env: `DATABASE_URL` — Postgres connection string (runtime-managed by Replit)

## Stack

- pnpm workspaces, Node.js 20, TypeScript 5.9
- Mobile: React Native + Expo 54, Expo Router v6, Three.js (via expo-gl)
- API: Express 5 + PostgreSQL + Drizzle ORM
- Physics: Custom vehicle physics engine (weight transfer, drift, ABS, TCS, ESC)
- Persistence: AsyncStorage (mobile progress + settings)

## Where things live

- `artifacts/mobile/app/` — Expo Router screens (index, game, career, garage, race-setup, results, settings, achievements)
- `artifacts/mobile/game/` — Core game engine (RacingGame.tsx, physics.ts, aiDriver.ts, GameHUD.tsx, driftScoring.ts, trackUtils.ts, types.ts)
- `artifacts/mobile/context/` — GameContext (player progress, achievements), SettingsContext
- `artifacts/mobile/constants/` — Cars (10 cars), Tracks (7 tracks), Achievements (30+ achievements)
- `artifacts/api-server/src/` — Express API server
- `lib/db/` — Drizzle ORM schema and DB connection

## Game Modes

- **Quick Race** — Race against up to 7 AI opponents
- **Career** — 4 cups (Rookie → Amateur → Pro → Elite), 15 races, progressive unlocks
- **Time Trial** — Solo lap record attempts
- **Drift Challenge** — Drift scoring with multipliers, combos, 5-minute session
- **Drag Race** — Quarter-mile (402m) straight-line sprint
- **Free Drive** — Explore tracks with no pressure

## Cars (10 total)

City Hawk (starter FWD) → Falcon 500 (RWD) → Phantom GTS (AWD) → Storm S3 (RWD drift) → GT Champion (AWD) → Stallion V8 (RWD muscle) → Drift King DK-7 (RWD pure drift) → Viper X8 (AWD supercar) → Dragster Pro (RWD drag) → Circuit R (RWD race)

## Tracks (7 total)

Neo City Circuit · Alpine Summit Pass · Sahara Speedway · Coastal Highway · Redwood Forest Trail · Grand Prix Circuit · Thunder Strip (drag only)

## Weather Conditions

Sunny · Cloudy · Night · Rain (70% grip) · Heavy Rain (52% grip) · Fog

## Physics Features

- Weight transfer, tire grip simulation, aerodynamic drag
- ABS, TCS, ESC (configurable)
- Drift physics with lateral speed and counter-steer amplification
- Grip multiplier per weather condition
- Off-track speed penalties

## Architecture decisions

- Game loop runs in a Three.js requestAnimationFrame inside expo-gl, completely separate from React render cycle
- Physics and HUD state are written via refs (60fps) and synced to React state at 10fps to avoid re-render overhead
- Drift scoring tracked via ref to avoid stale closure issues
- Career race weather overrides are defined in CAREER_RACES array in types.ts, not in race-setup
- `DATABASE_URL` is runtime-managed by Replit — never set manually

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- `pnpm run typecheck` must pass before marking any work done
- MaterialCommunityIcons names must be cast `as any` when using icon names not in the strict type union (e.g. `'mountain'` → use `'image-filter-hdr' as any`)
- Expo web (Metro) bundles on every file save — errors appear in browser console, not terminal
- The drag strip track (`drag_strip`) only has 2 control points — track geometry handles this as a straight line

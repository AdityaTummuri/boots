# Boots

**Academic & Idea OS** — Instant idea capture, deterministic attendance tracking, timetable management, tasks, and Android widgets in one local-first app.

[![Build Boots Web & Android APK](https://github.com/AdityaTummuri/boots/actions/workflows/build-android.yml/badge.svg)](https://github.com/AdityaTummuri/boots/actions/workflows/build-android.yml)
![Next.js 15](https://img.shields.io/badge/Next.js-15.5-black)
![TypeScript](https://img.shields.io/badge/TypeScript-5-blue)
![Tailwind CSS v4](https://img.shields.io/badge/Tailwind-v4-0f766e)
![Vitest](https://img.shields.io/badge/Vitest-17%20passing-16a34a)

---

## What's Inside

- **Instant Idea Taker & Idea Vault (`/ideas`)**
  - Capture fleeting thoughts in seconds from anywhere using the floating **Capture Idea** button or `Cmd/Ctrl + K` / `Cmd/Ctrl + I`.
  - Supports **voice dictation** (Web Speech API), tags (`Thought`, `Project`, `Study`, `Build`, `Reminder`), color markers, pinning, search, archiving, inline editing, and **1-click Convert to Task**.
- **Deterministic Attendance Engine (`/attendance`)**
  - Pure TypeScript math (`src/lib/attendance-engine.ts`) with zero AI estimation:
    - Exact attendance percentage (`PRESENT / (PRESENT + ABSENT)` — cancelled/pending classes never penalize you).
    - Safe-to-skip count (`floor((100 * A - M * T) / M)`) and consecutive recovery count (`ceil((M * T - 100 * A) / (100 - M))`).
    - Interactive **What-If Simulator** with dual sliders and scenario presets.
    - Non-destructive **Audit Log** for corrections with optional reasons.
- **Timetable & Tasks (`/timetable`, `/tasks`)**
  - Monday–Saturday recurring class schedule (`LECTURE`, `LAB`, `TUTORIAL`, `EXTRA`) and extra/makeup class logging.
  - Task tracker with priority levels (`LOW`, `MEDIUM`, `HIGH`, `CRITICAL`), categories, due dates, and subject links.
- **Android Widgets & Mobile Experience (`/widgets`)**
  - Live interactive **Material You** widget studio (Light/Dark + 4 accent palettes):
    1. *Instant Idea Taker (4×1)*
    2. *Attendance Pulse (2×2)*
    3. *Next Class & 1-Tap Check-In (4×2)*
    4. *Agenda & Tasks (4×3)*
    5. *Study Focus Timer (2×2)*
  - Android PWA **App Shortcuts** (long-press icon for *Capture Idea*, *Idea Vault*, *Attendance*, *Widgets*) and **Share Target** integration.
  - Native Kotlin **Jetpack Glance** widget templates in [`android-widgets/BootsWidgets.kt`](android-widgets/BootsWidgets.kt).
- **Light & Dark Mode + Backup/Restore (`/settings`)**
  - Warm paper Light mode, obsidian Dark mode, and System auto-sync (`boots_theme`).
  - Export and restore your full state as JSON, or connect Supabase PostgreSQL using [`supabase/schema.sql`](supabase/schema.sql).

---

## Download Android APK (GitHub Actions)

Every push to `main` builds a fresh Android debug APK automatically via [`.github/workflows/build-android.yml`](.github/workflows/build-android.yml):

1. Go to the **Actions** tab on GitHub: [`AdityaTummuri/boots/actions`](https://github.com/AdityaTummuri/boots/actions)
2. Open the latest **Build Boots Web & Android APK** run.
3. Download the **`boots-android-apk`** artifact, unzip it, and install `app-debug.apk` on your Android device.

---

## Local Development

### Prerequisites
- Node.js 20+ (tested on Node 22)
- npm

### Setup & Commands
```bash
npm install
npm run dev        # Start local dev server at http://localhost:3000
npm run typecheck  # TypeScript check (tsc --noEmit)
npm test           # Run Vitest unit tests (17 tests)
npm run build      # Production Next.js build
```

### Static Export for Capacitor / Android
```bash
CAPACITOR_BUILD=true npm run build
```

---

## Project Structure

```
├── .github/workflows/
│   └── build-android.yml      # CI: typecheck, Vitest, static export, Capacitor Android APK
├── android-widgets/
│   ├── BootsWidgets.kt        # Native Android Jetpack Glance widget templates
│   └── README.md              # Android PWA + Glance setup notes
├── public/
│   ├── icon.svg               # Boots app icon
│   └── manifest.json          # PWA manifest, Android shortcuts & share_target
├── src/
│   ├── app/
│   │   ├── page.tsx           # Today dashboard + inline Idea Taker
│   │   ├── ideas/page.tsx     # Idea Vault
│   │   ├── widgets/page.tsx   # Android Widget Studio
│   │   ├── attendance/        # Subject health, What-If simulator, history, audit log
│   │   ├── timetable/         # Weekly schedule
│   │   ├── tasks/             # Task tracker
│   │   ├── documents/         # Knowledge base
│   │   ├── companion/         # Deterministic tool console
│   │   └── settings/          # Theme, thresholds, JSON backup/restore
│   ├── components/
│   │   ├── ideas/             # Global QuickCaptureModal (Cmd+K, voice, share target)
│   │   ├── attendance/        # CheckInCard, SubjectHealthCard, WhatIfSimulator
│   │   ├── timetable/         # WeeklyGrid
│   │   └── layout/            # Sidebar, MobileTopBar, BottomNav
│   └── lib/
│       ├── attendance-engine.ts
│       ├── types.ts
│       └── storage/           # Local-first store + optional Supabase sync
└── supabase/schema.sql        # Optional PostgreSQL schema with RLS
```

---

## License

MIT — see [LICENSE](LICENSE).

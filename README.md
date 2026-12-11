<div align="center">

<img src="public/icon.svg" alt="Boots Logo" width="88" height="88" />

# Boots

### Academic & Idea OS — *Capture fleeting thoughts, track attendance with exact math, and run Android widgets.*

[![Build Boots Web & Android APK](https://github.com/AdityaTummuri/boots/actions/workflows/build-android.yml/badge.svg)](https://github.com/AdityaTummuri/boots/actions/workflows/build-android.yml)
![Next.js 15](https://img.shields.io/badge/Next.js-15.5-111315?style=for-the-badge&logo=nextdotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-0f766e?style=for-the-badge&logo=typescript&logoColor=white)
![Tailwind CSS v4](https://img.shields.io/badge/Tailwind-v4-14b8a6?style=for-the-badge&logo=tailwindcss&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-17%20Passing-16a34a?style=for-the-badge&logo=vitest&logoColor=white)
![Android APK](https://img.shields.io/badge/Android-APK%20via%20CI-3ddc84?style=for-the-badge&logo=android&logoColor=black)

<br />

**[Download Latest Android APK →](https://github.com/AdityaTummuri/boots/actions/workflows/build-android.yml)** · **[Idea Vault](src/app/ideas/page.tsx)** · **[Widget Studio](src/app/widgets/page.tsx)** · **[Attendance Engine](src/lib/attendance-engine.ts)**

</div>

---

## System Overview

Boots is a **local-first, zero-bloat productivity system** built for students and builders. Every calculation is deterministic TypeScript, every idea is captured in under two seconds, and both Light & Dark themes work out of the box.

```mermaid
flowchart LR
    A["⚡ Instant Idea Taker<br/>(⌘K · Voice · Android Share)"] --> B["💡 Idea Vault<br/>(Pin · Tag · Archive)"]
    B -->|"1-Click Convert"| C["✅ Tasks & Deadlines"]
    D["📅 Weekly Timetable"] --> E["📍 Today Check-In"]
    E --> F["📐 Attendance Engine<br/>(Safe Skips · What-If · Audit)"]
    B & C & E & F --> G["📱 Android Widgets Studio<br/>(PWA Shortcuts · Jetpack Glance APK)"]
    G --> H[("💾 Local-First Storage<br/>+ Optional Supabase Sync")]
```

---

## Core Modules

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>💡 Instant Idea Taker</h3>
      <p>Never lose a sudden thought. Press <code>⌘K</code> / <code>Ctrl+K</code> anywhere, tap the floating button, or share text from any Android app.</p>
      <ul>
        <li><strong>Voice Dictation</strong> via Web Speech API</li>
        <li><strong>Tags & Color Stripes</strong> (Project, Study, Build, Reminder)</li>
        <li><strong>1-Click Convert to Task</strong> from the Idea Vault</li>
        <li><strong>Pinned & Archived</strong> views with instant search</li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <h3>📐 Deterministic Attendance</h3>
      <p>Pure TypeScript math — zero AI guesswork. Cancelled and pending classes never penalize your percentage.</p>
      <ul>
        <li><strong>Safe-to-Skip Counter</strong> (<code>floor</code>) &amp; <strong>Recovery Counter</strong> (<code>ceil</code>)</li>
        <li><strong>What-If Simulator</strong> with dual sliders &amp; presets</li>
        <li><strong>Non-Destructive Audit Log</strong> for every correction</li>
        <li><strong>Custom Thresholds</strong> per subject or globally</li>
      </ul>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>📱 Android Widgets &amp; APK</h3>
      <p>Designed for Android home screens with both Material Light &amp; Dark previews and native Kotlin templates.</p>
      <ul>
        <li><strong>5 Interactive Widgets</strong> in <code>/widgets</code></li>
        <li><strong>PWA App Shortcuts</strong> (long-press icon → Capture Idea)</li>
        <li><strong>Android Share Target</strong> into Idea Taker</li>
        <li><strong>Jetpack Glance</strong> templates in <code>android-widgets/</code></li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <h3>🌗 Light &amp; Dark Theme OS</h3>
      <p>Warm paper Light mode, obsidian Dark mode, or System auto-sync — no neon gradients or visual clutter.</p>
      <ul>
        <li><strong>Tab-friendly Desktop Sidebar</strong> &amp; <strong>Android Bottom Nav</strong></li>
        <li><strong>Tabular Monospace Numbers</strong> for percentages &amp; timers</li>
        <li><strong>JSON Backup &amp; Restore</strong> in <code>/settings</code></li>
        <li><strong>Offline-First</strong> with optional Supabase sync</li>
      </ul>
    </td>
  </tr>
</table>

---

## Android Widget Lineup (`/widgets`)

```
┌─────────────────────────────────────────┐  ┌─────────────────────┐
│ 💡 Jot an idea before you forget... [🎙] │  │ ATTENDANCE          │
│ Pinned: Offline flashcard sync · PROJECT│  │ 84.5%     [On Track]│
└─────────────────────────────────────────┘  │ ████████░░  80% min │
        Instant Idea Taker (4×1)             └─────────────────────┘
                                               Attendance Pulse (2×2)

┌─────────────────────────────────────────┐  ┌─────────────────────┐
│ CS301 · 09:00–10:00           [Pending] │  │ ⏱ FOCUS SPRINT      │
│ Data Structures & Algorithms            │  │ 25:00      [▶] [↺]  │
│   [ ✓ Present ]        [ ✕ Absent ]     │  └─────────────────────┘
└─────────────────────────────────────────┘     Study Timer (2×2)
       Next Class Check-In (4×2)
```

---

## Attendance Math Reference

| Status | Condition | Meaning |
| :--- | :--- | :--- |
| 🟢 **Safe** | `percentage >= min + margin` | Buffer available — safe consecutive skips shown |
| 🟡 **Near Edge** | `min <= percentage < min + margin` | Within warning margin (`3%` default) of threshold |
| 🔴 **Deficit** | `percentage < min` | Exact consecutive classes needed to recover `min%` |
| ⚪ **No Data** | `conducted == 0` | Waiting on first `PRESENT` or `ABSENT` record |

---

## Get the Android App

Every push to `main` builds a fresh Android APK in GitHub Actions:

1. Open **[Actions → Build Boots Web & Android APK](https://github.com/AdityaTummuri/boots/actions/workflows/build-android.yml)**.
2. Select the latest successful run.
3. Download **`boots-android-apk`** from **Artifacts**, unzip, and install `app-debug.apk` on your Android phone.

> Prefer installing without an APK? Open Boots in **Chrome on Android → Menu (⋮) → Add to Home screen** for full PWA shortcuts and Share Target support.

---

## Local Development

```bash
# 1. Install dependencies
npm install

# 2. Run dev server
npm run dev

# 3. Verify types, unit tests, and build
npm run typecheck
npm test
npm run build
```

<details>
<summary><strong>Project Directory Map</strong></summary>

```text
├── .github/workflows/build-android.yml   # GitHub Actions CI + Capacitor Android APK
├── android-widgets/
│   ├── BootsWidgets.kt                   # Native Jetpack Glance widgets
│   └── README.md                         # Android PWA & Glance setup
├── public/
│   ├── icon.svg                          # Boots geometric mark
│   └── manifest.json                     # PWA manifest, shortcuts & share_target
├── src/
│   ├── app/
│   │   ├── page.tsx                      # Today dashboard + inline Idea Taker
│   │   ├── ideas/page.tsx                # Idea Vault
│   │   ├── widgets/page.tsx              # Material You Android Widget Studio
│   │   ├── attendance/page.tsx           # Subject health, simulator, history, audit
│   │   ├── timetable/page.tsx            # Weekly schedule
│   │   ├── tasks/page.tsx                # Task tracker
│   │   ├── documents/page.tsx            # Knowledge base
│   │   ├── companion/page.tsx            # Deterministic tool console
│   │   └── settings/page.tsx             # Theme, thresholds, JSON backup/restore
│   ├── components/
│   │   ├── ideas/QuickCaptureModal.tsx   # Global ⌘K & voice capture modal
│   │   ├── attendance/                   # CheckInCard, SubjectHealthCard, WhatIfSimulator
│   │   ├── timetable/WeeklyGrid.tsx
│   │   └── layout/                       # Sidebar, MobileTopBar, BottomNav
│   └── lib/
│       ├── attendance-engine.ts          # Deterministic attendance calculations
│       ├── types.ts
│       └── storage/                      # Local-first state + Supabase fallback
└── supabase/schema.sql                   # Optional PostgreSQL schema with RLS
```

</details>

---

<div align="center">
  <sub>MIT License · Built with Next.js, TypeScript, Tailwind CSS &amp; Capacitor</sub>
</div>

<div align="center">

<img src="public/icon.svg" width="88" alt="Boots logo">

# Boots

**Photograph your timetable. Tap Present or Absent. Always know how many classes you can miss.**

[![Build Android app](https://github.com/AdityaTummuri/boots/actions/workflows/build-android.yml/badge.svg)](https://github.com/AdityaTummuri/boots/actions/workflows/build-android.yml)
![Android](https://img.shields.io/badge/Android-APK-191a17?style=flat-square&logo=android&logoColor=f5c518)
![Web](https://img.shields.io/badge/Web-works%20offline-191a17?style=flat-square&logo=googlechrome&logoColor=f5c518)
![Next.js](https://img.shields.io/badge/Next.js-15-191a17?style=flat-square&logo=nextdotjs&logoColor=f5c518)
![License](https://img.shields.io/badge/license-MIT-191a17?style=flat-square)

**[Download the Android app](#install-on-android)** · **[How it works](#how-it-works)** · **[Run it yourself](#development)**

<br>

<img src="docs/screenshots/today.png" width="240" alt="Today screen: the next class in a black card with a yellow stitched border, then today's classes with Present, Absent and Cancelled buttons">&nbsp;
<img src="docs/screenshots/attendance.png" width="240" alt="Attendance screen: 80.0% overall, then each subject with a bar and how many classes it can miss or must attend">&nbsp;
<img src="docs/screenshots/today-dark.png" width="240" alt="Today screen in dark mode">

</div>

---

## What it does

| | |
| :--- | :--- |
| **Sets itself up from a photo** | Take a picture or PDF of your college timetable. Boots reads every class, day, time and room, asks which batch you're in if labs are split, and lets you fix anything before saving. |
| **Exact attendance** | Each subject tells you **“Can miss 2 classes”** or **“Attend the next 4”**. The numbers come from plain arithmetic, never from AI, and 79.96% never shows as a passing 80.0%. |
| **Plan days off** | Pick the days you want to miss. Boots uses your real timetable to show what each subject drops to. |
| **Never lose track** | Forgot to mark yesterday? Boots lists every unmarked class so you can catch up in two taps, or mark the day as a holiday. |
| **Tasks and ideas** | Due dates, plus a **+** button on every screen to save an idea before you forget it. You can also share text into Boots from any Android app. |
| **Home-screen widgets** | Next class (what, where, when), overall attendance, and a one-tap new idea. They keep working while the app is closed. |
| **Yours** | Everything is saved on your device and works offline. Sync between phone and laptop is optional, through your own free Supabase project. |

---

## How it works

<table>
<tr>
<td width="33%" valign="top"><img src="docs/screenshots/import.png" alt="Review screen listing the classes read from a timetable photo, grouped by day, with a batch picker"></td>
<td width="33%" valign="top"><img src="docs/screenshots/catch-up.png" alt="Unmarked classes sheet with All present and Day off buttons for each day"></td>
<td width="33%" valign="top"><img src="docs/screenshots/subject.png" alt="Subject detail with its percentage, history and editable details"></td>
</tr>
<tr>
<td valign="top"><b>1. Add your timetable.</b> Boots reads the photo. You check it and tap <i>Use this timetable</i>.</td>
<td valign="top"><b>2. Mark after class.</b> Present, Absent or Cancelled. Any day you missed is waiting for you.</td>
<td valign="top"><b>3. Check before you skip.</b> Every subject shows exactly how much room you have.</td>
</tr>
</table>

```mermaid
flowchart LR
    P["📷 Timetable photo or PDF"] -->|Gemini reads it| R["You review it"]
    T["⌨️ Pasted text or manual entry"] --> R
    R --> W["Weekly timetable"]
    W --> D["Today's classes"]
    D -->|Present / Absent / Cancelled| M["Attendance"]
    M --> S["Can miss · Must attend · Days-off planner"]
    W & M --> X["Android widgets and reminders"]
    M <-.->|optional| C[("Your Supabase sync")]
```

**Changing the timetable never rewrites the past.** Each weekly class has a start date and an end date, so a new or edited timetable only applies from now on. Attendance you've already marked stays exactly as it was.

---

## On a laptop

<img src="docs/screenshots/desktop-attendance.png" alt="Attendance on a wide screen: subjects on the left, days-off planner on the right">

<img src="docs/screenshots/desktop-plan.png" alt="Weekly timetable on a wide screen, one column per day">

---

## Install on Android

1. Open **[Actions → Build Android app](https://github.com/AdityaTummuri/boots/actions/workflows/build-android.yml)** and choose the latest successful run.
2. Download **`boots-android-apk`** from **Artifacts** and unzip it.
3. Open the `.apk` on your phone and allow installing from that source.
4. Long-press your home screen → **Widgets** → **Boots** to add the widgets.

> [!IMPORTANT]
> Android only installs an update signed with the same key as the version already installed. Until a signing key is set up, each new APK has to be installed fresh, and uninstalling erases your data. Save a backup from **Settings** first. To set up a fixed key, add these repository secrets once:
>
> | Secret | Value |
> | :--- | :--- |
> | `BOOTS_KEYSTORE_BASE64` | the keystore file, base64 encoded (key alias `boots`) |
> | `BOOTS_KEYSTORE_PASSWORD` | its password |

On a laptop, or an iPhone, you can use Boots in the browser instead. In Chrome, choose **Install** to add it like an app.

---

## Reading timetable photos

Boots sends the picture to Google's **Gemini** using your own free key, so it costs nothing to run.

1. Get a key at **[aistudio.google.com/apikey](https://aistudio.google.com/apikey)**.
2. Paste it in when Boots asks. It stays on your device and is never included in backups or sync.

No key? Paste the timetable as text (`Mon 9:00-10:00 Maths, Room 204`, one class per line) or add classes one at a time.

## Sync between phone and laptop (optional)

1. Create a free project at **[supabase.com](https://supabase.com)**.
2. Open **SQL Editor**, paste in [`supabase/schema.sql`](supabase/schema.sql), and run it.
3. In Boots, open **Settings → Set up sync**. Enter the project URL and publishable (anon) key, then create an account.
4. Confirm the email, then sign in on each device.

Each device keeps its own full copy. When they sync, the newest change to each item wins, so editing offline is safe.

---

## Development

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # attendance math, timetable, import and sync tests
npm run build      # static site in out/
npm run android    # build, then copy into the Android project
```

<details>
<summary><b>Where things are</b></summary>

| Path | What's there |
| :--- | :--- |
| `src/lib/schedule.ts` | Classes for any day, and all attendance math |
| `src/lib/import.ts` | Reading a photo (Gemini) or pasted text into classes |
| `src/lib/timetable.ts` | Applying a new timetable without touching the past |
| `src/lib/store.ts` | Saving on the device, undo, moving over data from the old app |
| `src/lib/model.ts`, `sync.ts` | Data format, merging two devices, Supabase sync |
| `src/lib/native.ts` | Widgets, reminders and sharing on Android |
| `src/app/` | The five screens: Today, Attendance, Plan, Ideas, Settings |
| `android/app/src/main/java/` | Home-screen widgets and the Android share menu |
| `tests/` | Unit tests |

</details>

<details>
<summary><b>Built with</b></summary>

Next.js 15 (static export), React 19 and TypeScript. Capacitor 7 for Android, with native widgets built from Android's own RemoteViews. Supabase for optional sync, Vitest for tests, and Archivo as the only typeface.

</details>

---

<div align="center"><sub>MIT License</sub></div>

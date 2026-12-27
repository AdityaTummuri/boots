<div align="center">

<img src="public/icon.svg" width="88" alt="Leeway logo: a white L whose foot is three yellow stitches">

# Leeway

**Photograph your timetable. Tap Present or Absent. Always know how many classes you can miss.**

[![Build Android app](https://github.com/AdityaTummuri/boots/actions/workflows/build-android.yml/badge.svg)](https://github.com/AdityaTummuri/boots/actions/workflows/build-android.yml)
![Android](https://img.shields.io/badge/Android-APK-191a17?style=flat-square&logo=android&logoColor=f5c518)
![Web](https://img.shields.io/badge/Web-works%20offline-191a17?style=flat-square&logo=googlechrome&logoColor=f5c518)
![Next.js](https://img.shields.io/badge/Next.js-15-191a17?style=flat-square&logo=nextdotjs&logoColor=f5c518)
![License](https://img.shields.io/badge/license-MIT-191a17?style=flat-square)

**[Download the Android app](https://github.com/AdityaTummuri/boots/releases/latest)** · **[How it works](#how-it-works)** · **[Run it yourself](#development)**

<sub>Leeway used to be called Boots. <a href="#where-the-old-name-lives-on">A few names behind the scenes still say so</a>, on purpose.</sub>

<br>

<img src="docs/screenshots/today.png" width="240" alt="Today screen: the class happening now in a black card with a yellow stitched border, then today's classes, with a red note on the ones that can't be missed">&nbsp;
<img src="docs/screenshots/attendance.png" width="240" alt="Attendance screen: the overall percentage, then each subject with a bar, how many classes it can miss or must attend, and how many are left this term">&nbsp;
<img src="docs/screenshots/today-dark.png" width="240" alt="Today screen in dark mode">

</div>

---

## What it does

| | |
| :--- | :--- |
| **Sets itself up from a photo** | Take a picture or PDF of your college timetable. Leeway reads every class, day, time and room, asks which batch you're in if labs are split, and lets you fix anything before saving. |
| **Exact attendance** | Each subject tells you **“Can miss 2 classes”** or **“Attend the next 4”**. The numbers come from plain arithmetic, never from AI, and 79.96% never shows as a passing 80.0%. |
| **The rest of the term** | Set your last day of classes. Each subject then shows how many classes are left and how many of them you can miss, or tells you plainly when the minimum is out of reach. |
| **Plan a skip** | Pick the days you want to miss. Leeway uses your real timetable to show what each subject drops to. |
| **Holidays and breaks** | Add days off ahead of time, one day or a whole break. Their classes don't count and don't wait to be marked. |
| **A warning only when it matters** | On Today, a class is flagged only if missing it would take that subject below the minimum. |
| **Never lose track** | Forgot to mark yesterday? Leeway lists every unmarked class so you can catch up in two taps, or mark the day as a holiday. Today's classes can be marked present in one. |
| **Tasks and ideas** | Due dates, plus a **+** button on every screen to save an idea before you forget it. You can also share text into Leeway from any Android app. |
| **Home-screen widgets** | Next class (what, where, when), overall attendance, and a one-tap new idea. They keep working while the app is closed. |
| **Yours** | Everything is saved on your device and works offline. Sync between phone and laptop is optional, through your own free Supabase project. |

---

## How it works

<table>
<tr>
<td width="33%" valign="top"><img src="docs/screenshots/import.png" alt="Review screen listing the classes read from a timetable photo, grouped by day, with a batch picker"></td>
<td width="33%" valign="top"><img src="docs/screenshots/catch-up.png" alt="Unmarked classes sheet with All present and Day off buttons for each day"></td>
<td width="33%" valign="top"><img src="docs/screenshots/subject.png" alt="Subject detail with its percentage, what is left of the term, its history and editable details"></td>
</tr>
<tr>
<td valign="top"><b>1. Add your timetable.</b> Leeway reads the photo. You check it and tap <i>Use this timetable</i>.</td>
<td valign="top"><b>2. Mark after class.</b> Present, Absent or Cancelled. Any day you missed is waiting for you.</td>
<td valign="top"><b>3. Check before you skip.</b> Every subject shows exactly how much room you have, now and by the end of term.</td>
</tr>
</table>

```mermaid
flowchart LR
    P["📷 Timetable photo or PDF"] -->|Gemini reads it| R["You review it"]
    T["⌨️ Pasted text or manual entry"] --> R
    R --> W["Weekly timetable"]
    H["🏖️ Days off · last day of term"] --> D
    W --> D["Today's classes"]
    D -->|Present / Absent / Cancelled| M["Attendance"]
    M --> S["Can miss · Must attend · Term forecast · Skip planner"]
    W & M --> X["Android widgets and reminders"]
    M <-.->|optional| C[("Your Supabase sync")]
```

**Changing the timetable never rewrites the past.** Each weekly class has a start date and an end date, so a new or edited timetable only applies from now on. Attendance you've already marked stays exactly as it was.

### The rest of the term

<table>
<tr>
<td width="33%" valign="top"><img src="docs/screenshots/days-off.png" alt="Plan screen on its Days off tab, listing a winter break and a single holiday"></td>
<td valign="top">

**Two numbers, and they mean different things.**

*Can miss 2 classes* is about right now: miss the next two in a row and you are still at your minimum.

*42 classes left this term, can miss 10 of them* is about the whole term: of everything still to come, that many can go, in any order.

Both are exact. A subject that can't get back to the minimum even with perfect attendance says **Can't reach 80% this term**, with the best it can still finish at.

Days off (Plan → Days off) and the last day of classes (Attendance, or Settings) are what make the count of classes left right. After the last day the timetable stops, so nothing piles up over the holidays.

</td>
</tr>
</table>

---

## On a laptop

<img src="docs/screenshots/desktop-attendance.png" alt="Attendance on a wide screen: subjects on the left, the term and the skip planner on the right">

<img src="docs/screenshots/desktop-plan.png" alt="Weekly timetable on a wide screen, one column per day">

---

## Install on Android

1. Open the **[latest release](https://github.com/AdityaTummuri/boots/releases/latest)** on your phone and download the **`.apk`** file.
2. Open it and allow installing from that source. If you have Boots, it installs over it and keeps your data.
3. Long-press your home screen → **Widgets** → **Leeway** to add the widgets.

When a new version is out, Leeway shows **Update** on the Today screen (or use **Settings → Check for updates**). Updates install over the old version and keep your data.

On a laptop, or an iPhone, you can use Leeway in the browser instead. In Chrome, choose **Install** to add it like an app.

---

## Reading timetable photos

Leeway sends the picture to Google's **Gemini** using your own free key, so it costs nothing to run.

1. Get a key at **[aistudio.google.com/apikey](https://aistudio.google.com/apikey)**.
2. Paste it in when Leeway asks. It stays on your device and is never included in backups or sync.

No key? Paste the timetable as text (`Mon 9:00-10:00 Maths, Room 204`, one class per line) or add classes one at a time.

## Sync between phone and laptop (optional)

1. Create a free project at **[supabase.com](https://supabase.com)**.
2. Open **SQL Editor**, paste in [`supabase/schema.sql`](supabase/schema.sql), and run it.
3. In Leeway, open **Settings → Set up sync**. Enter the project URL and publishable (anon) key, then create an account.
4. Confirm the email, then sign in on each device.

Each device keeps its own full copy. When they sync, the newest change to each item wins, so editing offline is safe.

---

## Development

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # attendance math, term forecast, timetable, import, days off and sync tests
npm run build      # static site in out/
npm run android    # build, then copy into the Android project
```

To publish a release, push a version tag such as `git tag v1.4.0 && git push origin v1.4.0`. GitHub builds the signed APK and attaches it to a new release. Signing uses the `BOOTS_KEYSTORE_BASE64` and `BOOTS_KEYSTORE_PASSWORD` repository secrets (key alias `boots`); keep the original keystore safe, because Android only installs updates signed with the same key.

### Where the old name lives on

The app was renamed from Boots to Leeway in 1.4.0. Only what people see changed. These still say `boots`, and should stay that way:

| What | Why it stays |
| :--- | :--- |
| Android package `com.boots.app`, and the Java package under it | A different package is a different app to Android: it would install beside the old one, with none of its data. |
| Signing key alias `boots` and the `BOOTS_KEYSTORE_*` secrets | Android only installs an update signed with the same key. |
| `localStorage` keys `boots.v3`, `boots.prefs` | This is where everyone's timetable and attendance already are. |
| Supabase table `boots_data` | Devices that already sync look for this name. |
| Link scheme `boots://`, plugin `BootsWidgets`, icon `ic_stat_boots` | Internal names that the widgets, the share menu and reminders are wired to. |
| This repository, `AdityaTummuri/boots` | Installed copies check its releases for updates. |

To change the name on screen again, edit `src/lib/brand.ts`, `public/manifest.json` and `capacitor.config.ts`, and on the Android side `strings.xml`, the share label in `AndroidManifest.xml`, the two widget layouts, `Widgets.java` and `AttendanceWidget.java`.

<details>
<summary><b>Where things are</b></summary>

| Path | What's there |
| :--- | :--- |
| `src/lib/schedule.ts` | Classes for any day, all attendance math, the term forecast, days off |
| `src/lib/import.ts` | Reading a photo (Gemini) or pasted text into classes |
| `src/lib/timetable.ts` | Applying a new timetable without touching the past |
| `src/lib/store.ts` | Saving on the device, undo, moving over data from the old app |
| `src/lib/model.ts`, `sync.ts` | Data format, merging two devices, Supabase sync |
| `src/lib/native.ts` | Widgets, reminders and sharing on Android |
| `src/lib/brand.ts` | The app's name |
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

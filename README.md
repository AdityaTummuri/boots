<img src="public/icon.svg" width="72" alt="">

# Boots

A personal college app for Android and the web. Photograph your timetable, tap Present or Absent after each class, and always know how many classes you can miss.

- **Today**: your next class with its room and time, one-tap attendance, and what's due.
- **Attendance**: each subject's percentage, how many classes you can miss or must attend, and what a few days off would do.
- **Plan**: your weekly timetable and your tasks.
- **Ideas**: tap + on any screen (Ctrl/Cmd+K on a laptop), or share text to Boots from another Android app.
- **Widgets**: Next class, Attendance, and New idea on your Android home screen.

Everything is saved on your device and works offline. Only reading a photo and syncing use the internet.

## Reading a timetable photo

Boots sends the picture to Google's Gemini using your own free key. Get one at [aistudio.google.com/apikey](https://aistudio.google.com/apikey) and paste it in when asked. The key stays on your device. Without a key, you can paste the timetable as text or add classes by hand.

## Sync between phone and laptop (optional)

1. Create a free project at [supabase.com](https://supabase.com).
2. In **SQL Editor**, run [`supabase/schema.sql`](supabase/schema.sql).
3. In Boots, open **Settings → Set up sync**. Enter the project URL and publishable (anon) key, and create an account.
4. Confirm the email, then sign in on each device.

If two devices change the same thing, the newest change wins.

## Android app

Each push to `main` builds an APK: **Actions → Build Android app → latest run → Artifacts**.

Android only installs an update signed with the same key as the version before it. Add these two repository secrets once, or every update will mean uninstalling first, which erases your data:

| Secret | Value |
| --- | --- |
| `BOOTS_KEYSTORE_BASE64` | the keystore file, base64 encoded (its key alias must be `boots`) |
| `BOOTS_KEYSTORE_PASSWORD` | its password |

## Development

```bash
npm install
npm run dev        # http://localhost:3000
npm test
npm run build      # static site in out/
npm run android    # build and copy into android/
```

| Path | What's there |
| --- | --- |
| `src/lib/schedule.ts` | Classes and attendance math |
| `src/lib/import.ts` | Photo and text timetable reading |
| `src/lib/store.ts` | Saving on the device |
| `src/lib/sync.ts`, `model.ts` | Sync and merging |
| `android/app/src/main/java` | Widgets and share menu |

MIT License

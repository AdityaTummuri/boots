# Boots Android Home Screen Widgets

Boots supports Android in two ways:

## 1. Instant Android PWA (No Android Studio required)
1. Open Boots in **Chrome for Android**.
2. Tap **Menu (⋮) → Add to Home screen / Install app**.
3. **Long-press** the Boots app icon on your Android home screen to access instant Android App Shortcuts:
   - **Capture Idea** (`/?capture=idea`)
   - **Idea Vault** (`/ideas`)
   - **Attendance** (`/attendance`)
   - **Widgets** (`/widgets`)
4. **Android Share Menu**: Share any text or link from another Android app to **Boots** to open the Idea Taker pre-filled.

## 2. Native Android Home Screen Widgets (Jetpack Glance)
If you wrap Boots in **Capacitor** or a **Trusted Web Activity (TWA)**, drop `BootsWidgets.kt` into your Android app module:

1. Add Jetpack Glance dependencies in `app/build.gradle.kts`:
   ```kotlin
   implementation("androidx.glance:glance-appwidget:1.1.1")
   implementation("androidx.glance:glance-material3:1.1.1")
   ```
2. Register `QuickIdeaWidgetReceiver`, `AttendancePulseWidgetReceiver`, and `NextClassWidgetReceiver` in `AndroidManifest.xml` with `APPWIDGET_UPDATE` intent filters and corresponding `res/xml/*_widget_info.xml` metadata.
3. Use the live JSON snapshot from `/widgets` ("Copy Live Widget JSON") or a Capacitor Preferences bridge to populate `boots_widget_cache` `SharedPreferences`.

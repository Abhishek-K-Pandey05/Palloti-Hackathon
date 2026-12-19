# SankalpEV Driver — Android Application Guide

The **SankalpEV Driver** experience is packaged for Android in **two ready-to-use ways**:

1. **Instant Install (PWA)** — Works immediately on any Android phone via Chrome, no Android Studio required.
2. **Native Android Project (Capacitor)** — Complete Gradle/Android Studio project at `client/android/` (`com.sankalpev.driver`) ready to build a `.apk` or Play Store `.aab`.

---

## Key Driver Features Included
- Opens directly to the **Driver workspace** (`/driver` → `/login?role=driver` if signed out).
- **Lowest Charging Price** dashboard card with dynamic demonstration tariffs, distance tie-breaking, and `View Station` / `Navigate` / `View All Prices`.
- **Live Fleet & Charging Map** with Maximize/Minimize, Zoom, Recenter, driver marker, delivery drop marker, and OpenStreetMap + simulated hub markers.
- **Delivery Map** with `Start Delivery`, `Navigate`, `Mark as Picked Up`, and `Complete Delivery` synced straight to the backend.
- **Battery Information** with SoC, SoH, range, capacity, consumption, and low-battery warnings (`< 25%`).
- **Alerts & Notifications** + **Driver Profile** with delivery history & logout.
- **Charging Cost Calculator** (energy cost in `₹`, idle fee shown separately).
- **Safe-area aware bottom navigation bar** tailored for Android gesture bars & notched displays.
- **App Shortcuts** (long-press app icon): *Delivery Map*, *Lowest Charging Prices*, *Battery Status*.

---

## Option 1: Instant Install on Android (PWA)
1. Host/deploy SankalpEV over **HTTPS** (or access your dev server on Chrome).
2. Open the site on your Android phone in **Google Chrome**.
3. Sign in as a **Delivery Partner** (or navigate to `/driver`).
4. Tap **Install App** in the top header (or Chrome menu `⋮` → **Add to Home screen / Install app**).
5. Launch **SankalpEV Driver** from your home screen in standalone fullscreen app mode.

---

## Option 2: Build a Native APK in Android Studio
> *Requires **JDK 17+** and **Android Studio / Android SDK** (not pre-installed on this build machine, so the APK cannot be compiled here directly).*

1. Point the frontend to your live backend API URL before syncing:
   ```bash
   # Inside client/.env
   VITE_API_URL=https://your-sankalpev-backend.onrender.com/api
   ```
   *(For local Wi-Fi demos, you can use `http://<YOUR_PC_LAN_IP>:5000/api` — cleartext HTTP is enabled in `AndroidManifest.xml`.)*
2. Build & sync web assets into the native Android project:
   ```bash
   cd client
   npm run android:sync
   ```
3. Open in Android Studio:
   ```bash
   npm run android:open
   ```
4. In Android Studio: **Build → Build Bundle(s) / APK(s) → Build APK(s)** (or run `./gradlew assembleDebug` inside `client/android/`).
5. The installable APK will be generated at:
   `client/android/app/build/outputs/apk/debug/app-debug.apk`

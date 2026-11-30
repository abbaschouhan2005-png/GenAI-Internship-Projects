# Project 06 · Reel Monster

> **Section:** `Section-B-Phone-Apps-And-Games` · **Difficulty:** `Level 1: Medium / Level 2: Tough` · **Status:** `✅ Built (Android Kotlin Project)`

A cute Android monster bubble that floats over Instagram and YouTube and counts every reel/short you watch, 100% offline with zero internet permissions.

---

## 🛠️ What Was Built

- [x] **Real Native Android App (`com.bserc.reelmonster`):** Written in Kotlin, zero `INTERNET` permission in `AndroidManifest.xml`.
- [x] **Floating Overlay Bubble (`MonsterOverlayService` + `MonsterBubbleView`):** Uses `SYSTEM_ALERT_WINDOW` (`TYPE_APPLICATION_OVERLAY`) so the draggable monster stays on top of Instagram and YouTube.
- [x] **Level 1 (Manual) & Level 2 (Automatic):**
  - **Level 1:** Tap the floating monster bubble to increment `+1`.
  - **Level 2:** `ReelAccessibilityService` monitors `com.instagram.android` (Reels) and `com.google.android.youtube` (Shorts) scroll events with a 2.2s debounce cooldown to count automatically.
- [x] **Growing Monster & Funny Lines:** Monster grows dynamically with today's count and shows milestone quips (*"Yum! Your evening tastes great."*, *"Burp. Your homework says hi."*).
- [x] **Dashboard & Persistence (`MainActivity` + `ReelStatsStore` + `BootReceiver`):** Displays today's count, time lost, and a 7-day bar chart; persists across phone restarts via `SharedPreferences` and `BOOT_COMPLETED`.

---

## ✅ Done When

- [ ] Build & install onto a real Android phone (`adb install app-debug.apk`).
- [x] Overlay permission (`SYSTEM_ALERT_WINDOW`) + Instagram/YouTube Accessibility service configured.
- [x] Count & 7-day history persist across reboots (`SharedPreferences` + `BootReceiver`).
- [x] Zero internet permission and zero login required.

---

## 🚀 Build & Install on Android Phone (Command Line, No IDE Required)

```powershell
# 1. Point to your local Android SDK (already detected at %LOCALAPPDATA%\Android\Sdk)
$env:JAVA_HOME = "C:\Program Files\Android\Android Studio\jbr"
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"

# 2. Build debug APK using Gradle (or open this folder in Android Studio -> Build APK)
gradle assembleDebug

# 3. Install onto your USB-debugging Android phone
& "$env:ANDROID_HOME\platform-tools\adb.exe" install -r app\build\outputs\apk\debug\app-debug.apk
```

# Face Timer

App ID **1139772**, version **1.1.1**, for Amazfit Balance 2 (Zepp API 3.6+).

Three native looping rollers select hours, minutes and seconds. No unit labels. Start starts the selected duration; Stop cancels it. Re-run last repeats the most recently started duration. Restart starts that full duration again immediately, both while running and on the finished screen. Last duration survives closing the app.

The saved timer file is authoritative. If sharing it with a watch face fails, the alarm remains scheduled and reopening Face Timer retries the sync.

Countdown state is deadline-based. An OS persistent alarm opens page/ring after the app closes; no background JavaScript service runs. The finished page vibrates using the native timer pattern and requests the system alarm sound when supported and enabled. Alerting is bounded to 60 seconds and stops on leaving the page. Reopening an already finished timer shows its Restart button silently.

The companion watch faces are Infocal Z (ID **1137729**), Balance 2 Custom (ID **1138581**), Balance 3 Custom (ID **1141726**) and Time's Arrow (ID **1138265**). A World time slot on each face opens this app when tapped; while a timer runs, that slot shows a curved TMR countdown instead of world time. Idle/stopped/expired timers restore world time. The built-in system Timer app is independent and is not read by these faces.

State is saved in timer-state.json and shared atomically as one JSON value through ShareTypedStorage('balance21-timer'), key 'timer' (the shared-storage scope and file names are unchanged internal protocol keys). Tokens reject obsolete alarm callbacks after Stop or Restart. Scheduling/storage failures are shown instead of pretending a new timer started.

Build: `npm install`, `npm run build`. Preview upload: `npm run preview`. Tests: `npm test`. `scripts/test-face-timer-app.cjs` tests controller persistence/repetition, stale alerts, failures, deadline swapping, glyph reuse, 1440 AOD minutes and app shortcuts.

Firmware verification uses the installed Balance 2 OS 5.0 / API 4.2 simulator and an isolated flash copy, with guest-only input. Desktop firmware needs original PNG artwork for its desktop renderer; scripts/timer-sim-package.cjs repacks only those simulator assets. Production packages keep the Zepp image conversion. Screenshots, logs and verification notes are in .tools/timer-link-verification.

Physical watch vibration intensity, sound playback and locked/asleep screen behaviour still require the user's hardware test. Simulator verification establishes app-closed wake-up, not a physical-watch battery or sleep test.

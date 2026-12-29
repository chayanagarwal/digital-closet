# Local setup (macOS, Apple Silicon)

## One-time

```bash
brew install fnm                      # Node version manager (done)
fnm install 22                        # Node 22 LTS (done)
fnm exec --using=22 npm i -g pnpm     # pnpm 12 (done)
# add to ~/.zshrc so `node`/`pnpm` resolve in every terminal:
eval "$(fnm env --use-on-cd --shell zsh)"
```

## iOS simulator (needs one-time user action)

Xcode 26 is installed but command-line tools point elsewhere and the licence is not accepted:

```bash
sudo xcode-select -s /Applications/Xcode.app/Contents/Developer
sudo xcodebuild -license accept
sudo xcodebuild -runFirstLaunch
```
Then: `pnpm dev:mobile` and press `i` (Expo Go installs itself into the simulator).

## Android emulator (done)

- AVD: `Pixel_35` (Pixel 8, Android 15 arm64 image; the old x86 android-30 image can't run on Apple Silicon).
- Boot: `~/Library/Android/sdk/emulator/emulator -avd Pixel_35`
- JDK for sdkmanager/avdmanager/Gradle: `export JAVA_HOME="/Applications/Android Studio.app/Contents/jbr/Contents/Home"`
- Run: `pnpm dev:mobile` and press `a`.

## Daily commands

```bash
pnpm install
pnpm dev:api        # mock AI mode, http://localhost:8787/health
pnpm dev:mobile     # Expo (i = iOS, a = Android)
pnpm typecheck && pnpm test && pnpm lint
pnpm eval
```

## Real Phone Testing (Samsung Galaxy S26 Ultra / Android / iPhone)

1. **Start the API** (for AI tagging & live Try-On):
   - Optional: copy `services/api/.env.example` → `services/api/.env` and add your `GEMINI_API_KEY` (leave empty for free mock mode).
   - Run `pnpm dev:api` (listens on `0.0.0.0:8787`; the phone auto-discovers your Mac's LAN IP via Expo!).
2. **Option A — Over Wi-Fi (fastest, no cable):**
   - Install **Expo Go** from Google Play on your S26 Ultra.
   - Connect Mac & S26 Ultra to the same Wi-Fi.
   - Run `pnpm dev:mobile` and scan the QR code (or open `exp://<your-mac-ip>:8081` in Expo Go).
3. **Option B — Over USB-C cable:**
   - Enable USB Debugging on your S26 Ultra and plug it into the Mac.
   - Forward Metro & API ports: `adb reverse tcp:8081 tcp:8081 && adb reverse tcp:8787 tcp:8787`.
   - Run `pnpm dev:mobile` and press `a`.

## Notes

- pnpm 12 blocks dependency build scripts by default; approved ones live in `allowBuilds` in `pnpm-workspace.yaml`.
- The app runs in **Expo Go** for now. Phase 1 adds native modules (cut-out, vision camera), which need a development build: `pnpm --filter @wardrobe/mobile exec expo run:ios|android`.
- Supabase local stack needs the Supabase CLI + Docker: `brew install supabase/tap/supabase && supabase start`, then `psql ... -f supabase/tests/rls.sql`. Not yet run (see BACKLOG P0-04).

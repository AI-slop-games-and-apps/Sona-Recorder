# Cross-Platform Software Architecture & Build Guide (Web, Debian Linux & Android)

This guide defines a repeatable, production-tested engineering workflow for building a single-repository application that ships simultaneously to:

1. **Web (GitHub Pages)** — React + TypeScript + Vite + Tailwind CSS (Material 3)
2. **Debian Linux (`.deb` for `amd64` and `arm64`)** — Qt 6 QML + C++20 + CMake + Ninja (Material 3)
3. **Android (`.apk` for `arm64-v8a` and `armeabi-v7a`)** — Same Qt 6 QML + C++20 codebase compiled with the Android NDK & SDK

It captures every packaging, UI parity, icon, runtime, and GitHub Actions pitfall encountered in practice so new projects start cleanly without repeating solved mistakes.

---

## 0. Two-Phase Development Workflow (Token- & Iteration-Efficient)

Do **not** mirror every early UI experiment across both React and Qt QML at the same time. Rewriting native QML, C++ templates, and packaging files on every visual tweak doubles or triples token usage and slows iteration. Instead, work in two clean phases:

### Phase 1 — Web-First UI & Behavior Lock
1. Build, preview, and refine the entire application in the **Web app (React + Tailwind Material 3)** first.
2. Lock down all visual details—layout, responsive desktop vs. mobile breakpoints, Material 3 color/shape tokens, modals, edge cases, and real hardware/local-ML behavior—using instant browser previews.
3. Keep the Web UI grounded in standard Material 3 components (top/bottom bars, navigation rails, tonal cards, modal sheets, vector icons) and avoid browser-only CSS gimmicks that do not map cleanly to Qt Quick Controls 2.
4. Defer creating or syncing `qt-qml-app/`, icons, and native CI jobs until the Web UI and user flows are approved.

### Phase 2 — One-Shot Native QML Port, Packaging & CI
1. Once the Web UI is signed off, port the finalized Material 3 token set (`MaterialTheme.qml`), screens, responsive layouts, icons, and C++20 backends into `qt-qml-app/` in a single dedicated pass.
2. Wire up Debian (`.deb`), Android (`.apk`), and `.github/workflows/build.yml` against the settled design.
3. For future features after launch, iterate in the Web app first and batch-port finalized changes to QML.

---

## 1. Repository Layout & Separation of Concerns

Keep the web application at the repository root and the native Qt 6 QML application in a dedicated subdirectory (`native-app/` or `qt-qml-app/`). Both targets share the same design language, feature behavior, and version number, while keeping their build toolchains isolated.

```text
<repo-root>/
├── .github/
│   └── workflows/
│       └── build.yml               # Unified CI: Web Pages + Debian (.deb) + Android (.apk) + Releases
├── public/
│   └── <app-slug>-icon.svg         # Canonical vector icon shared across Web, Debian, and Android
├── src/
│   ├── components/                 # Material 3 React UI components
│   ├── hooks/                      # Hardware/browser API hooks
│   ├── utils/                      # Pure, framework-free logic + unit tests (*.test.ts)
│   └── workers/                    # ES-module Web Workers (e.g., local WASM/ONNX inference)
├── index.html
├── package.json
├── vite.config.ts
└── qt-qml-app/                     # Self-contained native Qt 6 QML + C++20 project
    ├── CMakeLists.txt
    ├── qtquickcontrols2.conf
    ├── LICENSE
    ├── src/                        # C++20 QObject backends & models
    ├── qml/                        # Material 3 QML views, custom components, & theme singleton
    ├── packaging/
    │   ├── org.example.<app>.desktop
    │   └── <app-slug>.svg
    ├── debian/
    │   ├── control
    │   └── rules
    ├── android/
    │   ├── AndroidManifest.xml
    │   └── res/
    │       ├── drawable/           # Adaptive icon foreground, background, & monochrome vectors
    │       ├── mipmap-anydpi-v26/  # Adaptive icon XML wrappers (ic_launcher & ic_launcher_round)
    │       └── mipmap-{mdpi,hdpi,xhdpi,xxhdpi,xxxhdpi}/  # Anti-aliased PNG fallbacks
    └── scripts/
        ├── build-debian.sh
        └── build-android.sh
```

### Navigation Hygiene
- Keep primary navigation focused strictly on core user workflows (e.g., main workspace and library/history).
- Never clutter the primary header or bottom bar with developer documentation, source viewers, or build guides. Place any internal documentation, licenses, or source/build links inside **Settings → About**, with a clear **Back** action to return to the primary screen.

---

## 2. Material 3 Visual & UX Parity (Web, Debian, and Android)

A common failure mode in multi-platform projects is building a polished web app while leaving the native Debian/Android Qt QML version looking barebones or "stock." Enforce strict parity from day one:

### Shared Design Token System
Define one canonical Material 3 token set (Light and Dark modes) and mirror it across Web CSS variables/Tailwind and a QML singleton:
- **Color roles**: `primary`, `onPrimary`, `primaryContainer`, `onPrimaryContainer`, `secondary`, `secondaryContainer`, `surface`, `surfaceContainerLowest` through `surfaceContainerHighest`, `onSurface`, `onSurfaceVariant`, `outline`, `outlineVariant`, `error`, `errorContainer`.
- **Shape & spacing scale**: Consistent border radii (`12px` chips/buttons, `16px–24px` cards, `28px` dialogs/sheets, full pills for primary badges), consistent card padding, and elevation/tonal layering.

### Enforcing Material 3 in Qt 6 QML
1. **In `src/main.cpp`**, set the Quick Controls style explicitly before loading QML:
   ```cpp
   QQuickStyle::setStyle(QStringLiteral("Material"));
   ```
2. **Ship `qtquickcontrols2.conf`** as a bundled QML resource:
   ```ini
   [Controls]
   Style=Material

   [Material]
   Theme=Light
   Variant=Normal
   Primary=#006874
   Accent=#006874
   ```
3. **Register a QML Theme Singleton** in `CMakeLists.txt`:
   ```cmake
   set_source_files_properties(qml/MaterialTheme.qml PROPERTIES
       QT_QML_SINGLETON_TYPE TRUE
   )
   ```
4. **Custom Components & Vector Icons**:
   - Do not rely on raw unstyled Qt controls or emoji characters for icons (emoji rendering differs wildly between Debian and Android).
   - Draw crisp custom vector icons (SVG or QML `Canvas` paths) and always include repaint triggers (`onIconNameChanged`, `onColorChanged`, `onWidthChanged`, `onHeightChanged`) calling `requestPaint()` so dynamic theme/state changes update immediately.
5. **Responsive Layout Parity**:
   - Desktop (wide viewport): Top navigation bar or navigation rail, spacious centered cards, side-by-side detail panes.
   - Mobile / narrow viewport: Bottom Material 3 navigation bar with active pill indicator, compact list rows that open a full detail view on tap.
   - **Prevent compact-card overflow**: On narrow mobile screens, keep metadata rows strictly inside card bounds—place secondary state indicators (like favorites/stars) inline next to the title as icon-only badges (without redundant text labels), and keep primary action buttons within the card container.

---

## 3. Real Hardware APIs & On-Device Local Processing

### Hardware Integration Rules (No Silent Fallbacks)
- **Never silently substitute synthetic/mock data** when a user invokes real hardware (microphone, camera, sensors, files).
- Classify and surface actionable errors clearly (permission denied, device not found, device busy/in use, unsupported browser/OS format).
- For Web Audio / Media capture:
  - Detect container/codec support dynamically (`MediaRecorder.isTypeSupported(...)`) instead of hardcoding one MIME type.
  - Explicitly call `audioContext.resume()` inside a user gesture handler.
  - When attaching live analyzers (`AnalyserNode`), route through a muted `GainNode` (`gain.value = 0`) connected to `audioContext.destination` so Chromium/WebKit continuously pumps audio frames without audible feedback.
  - If strict capture constraints fail (`OverconstrainedError`), retry once with simplified default constraints before reporting an error.

### Local On-Device ML / Heavy Compute (Zero Cloud Upload)
When shipping offline/local models (e.g., speech-to-text, embeddings, vision):
- **User Consent & Transparency**: Before downloading any model weights, show a modal detailing model sizes, trade-offs, and confirming that processing runs 100% locally with no user data uploaded to the cloud. If a model is already cached/installed, initiate processing immediately.
- **Web (WASM / ONNX in a Web Worker)**:
  - Run inference inside a dedicated ES-module Web Worker so the UI thread stays responsive.
  - Persist downloaded model files via the browser Cache API and emit real byte-level download progress events to the UI.
  - In `vite.config.ts`, configure worker output as ES modules **with `as const`** so `tsc --noEmit` does not fail on string widening:
    ```ts
    worker: {
      format: 'es' as const,
    },
    ```
- **Native C++ (Debian & Android)**:
  - Pull C/C++ ML libraries via CMake `FetchContent` with static linking and portable flags:
    ```cmake
    set(BUILD_SHARED_LIBS OFF CACHE BOOL "" FORCE)
    set(GGML_NATIVE OFF CACHE BOOL "" FORCE)
    set(GGML_OPENMP OFF CACHE BOOL "" FORCE)
    ```
  - **32-bit Android ABI guard**: Some native C++ ML/SIMD backends fail to compile cleanly on 32-bit `armeabi-v7a`. Conditionally disable or fall back cleanly for `ANDROID AND CMAKE_ANDROID_ARCH_ABI STREQUAL "armeabi-v7a"` so the 32-bit APK target stays green.
- **Testable Pure Logic**: Isolate codec selection, file extension mapping, error classification, and state transitions into pure TypeScript modules under `src/utils/` and test them in CI with `npx --yes tsx --test src/utils/*.test.ts`.

---

## 4. App Icons & Platform Metadata (Zero Missing Icons)

Missing launcher icons on Android and missing desktop icons on Debian are among the most common packaging bugs. Generate all platform icon assets from a single canonical SVG source.

### Web (`index.html` + `public/`)
- Place `<app-slug>-icon.svg` in `public/`.
- Link it in `index.html`:
  ```html
  <link rel="icon" type="image/svg+xml" href="./<app-slug>-icon.svg" />
  ```

### Debian Linux (`packaging/` + `CMakeLists.txt`)
- Place `<app-slug>.svg` and `org.example.<app>.desktop` in `qt-qml-app/packaging/`.
- Ensure the `.desktop` entry references the exact icon name (without `.svg` extension) and binary name:
  ```ini
  [Desktop Entry]
  Type=Application
  Name=<App Display Name>
  Comment=<Short Description>
  Exec=<app-slug>
  Icon=<app-slug>
  Terminal=false
  Categories=Utility;
  ```
- Install both in `CMakeLists.txt` under `elseif(UNIX AND NOT APPLE)`:
  ```cmake
  include(GNUInstallDirs)
  install(TARGETS <app-slug>
      RUNTIME DESTINATION ${CMAKE_INSTALL_BINDIR}
  )
  install(FILES packaging/org.example.<app>.desktop
      DESTINATION ${CMAKE_INSTALL_DATADIR}/applications
  )
  install(FILES packaging/<app-slug>.svg
      DESTINATION ${CMAKE_INSTALL_DATADIR}/icons/hicolor/scalable/apps
  )
  ```

### Android (`android/AndroidManifest.xml` + `android/res/`)
Android launchers require **both** manifest attributes, **both** adaptive XML icons (API 26+ & Material You monochrome for API 33+), **and** rasterized PNG fallbacks across all 5 screen densities:

1. **`AndroidManifest.xml`** — Must include:
   - `android:icon="@mipmap/ic_launcher"`
   - `android:roundIcon="@mipmap/ic_launcher_round"`
   - `android:extractNativeLibs="true"` (when native shared libraries require extraction)
   - Qt's required template placeholders untouched:
     - `android:versionName="-- %%INSERT_VERSION_NAME%% --"`
     - `android:versionCode="-- %%INSERT_VERSION_CODE%% --"`
     - `<!-- %%INSERT_PERMISSIONS -->` and `<!-- %%INSERT_FEATURES -->`
     - `<meta-data android:name="android.app.lib_name" android:value="-- %%INSERT_APP_LIB_NAME%% --" />`
2. **Adaptive Icon XMLs**:
   - `android/res/mipmap-anydpi-v26/ic_launcher.xml`
   - `android/res/mipmap-anydpi-v26/ic_launcher_round.xml`
   - Each referencing:
     - `@drawable/ic_launcher_background`
     - `@drawable/ic_launcher_foreground`
     - `@drawable/ic_launcher_monochrome` (Android 13+ themed icons)
3. **Raster PNG Fallbacks** (anti-aliased `ic_launcher.png` & `ic_launcher_round.png` in every density):
   - `mipmap-mdpi/` — `48x48`
   - `mipmap-hdpi/` — `72x72`
   - `mipmap-xhdpi/` — `96x96`
   - `mipmap-xxhdpi/` — `144x144`
   - `mipmap-xxxhdpi/` — `192x192`

---

## 5. Unified Qt 6 CMake Configuration

A clean `qt-qml-app/CMakeLists.txt` compiles identically for Debian and Android:

```cmake
cmake_minimum_required(VERSION 3.21)
project(<app-slug> VERSION 1.0.0 LANGUAGES C CXX)

set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_AUTOMOC ON)
set(CMAKE_POSITION_INDEPENDENT_CODE ON)

find_package(Qt6 6.5 REQUIRED COMPONENTS
    Core Gui Quick QuickControls2 Network
    # Add domain modules as needed (e.g., Multimedia, Sql, Svg)
)

qt_standard_project_setup(REQUIRES 6.5)

qt_add_executable(<app-slug>
    src/main.cpp
    # ... C++ sources and headers
)

set_source_files_properties(qml/MaterialTheme.qml PROPERTIES
    QT_QML_SINGLETON_TYPE TRUE
)

qt_add_qml_module(<app-slug>
    URI <AppQmlModule>
    VERSION 1.0
    QML_FILES
        qml/Main.qml
        qml/MaterialTheme.qml
        # ... QML views and components
    RESOURCES
        qtquickcontrols2.conf
)

target_link_libraries(<app-slug> PRIVATE
    Qt6::Core Qt6::Gui Qt6::Quick Qt6::QuickControls2 Qt6::Network
)

if(ANDROID)
    set_target_properties(<app-slug> PROPERTIES
        QT_ANDROID_PACKAGE_SOURCE_DIR "${CMAKE_CURRENT_SOURCE_DIR}/android"
        QT_ANDROID_PACKAGE_NAME "org.example.<app>"
        QT_ANDROID_VERSION_NAME "${PROJECT_VERSION}"
        QT_ANDROID_VERSION_CODE 1
        QT_ANDROID_MIN_SDK_VERSION 26
        QT_ANDROID_TARGET_SDK_VERSION 35
    )
elseif(UNIX AND NOT APPLE)
    include(GNUInstallDirs)
    install(TARGETS <app-slug> RUNTIME DESTINATION ${CMAKE_INSTALL_BINDIR})
    install(FILES packaging/org.example.<app>.desktop DESTINATION ${CMAKE_INSTALL_DATADIR}/applications)
    install(FILES packaging/<app-slug>.svg DESTINATION ${CMAKE_INSTALL_DATADIR}/icons/hicolor/scalable/apps)
endif()
```

---

## 6. Debian Packaging (`.deb` for `amd64` & `arm64`)

### Key Pitfalls & Solutions
1. **Native Runners Over QEMU**: Build `amd64` on `ubuntu-latest` and `arm64` on `ubuntu-24.04-arm`, both inside `container: debian:trixie`. Native ARM runners compile in minutes instead of timing out under QEMU.
2. **Debian `t64` Library Transition Compatibility**: Debian 13 (Trixie) and Ubuntu 24.04+ renamed 64-bit time_t shared libraries with a `t64` suffix (`libqt6core6t64`, `libqt6gui6t64`, `libqt6network6t64`). Use pipe-OR alternatives in `DEBIAN/control` so the `.deb` installs smoothly on both older and newer Debian/Ubuntu releases:
   ```text
   Depends: libc6, libstdc++6, libqt6core6t64 | libqt6core6, libqt6gui6t64 | libqt6gui6, libqt6qml6, libqt6quick6, libqt6quickcontrols2-6, libqt6network6t64 | libqt6network6, qml6-module-qtquick, qml6-module-qtquick-controls, qml6-module-qtquick-layouts, qml6-module-qtquick-templates, qml6-module-qtquick-window
   ```
3. **Explicit QML Runtime Modules**: `shlibs` only detects C++ shared libraries—it **misses QML runtime plugins**. Always explicitly list every `qml6-module-*` package your QML files import, or the app will install without errors and crash on launch with `module "QtQuick.Controls" is not installed`.
4. **Strip Static Subproject Headers/Libs Before Packing**: When statically linking `FetchContent` libraries, `cmake --install` may also install those libraries' headers/archives into `STAGE_DIR`. Clean them out before calling `dpkg-deb`:
   ```bash
   DESTDIR="${STAGE_DIR}" cmake --install "${BUILD_DIR}"
   rm -rf "${STAGE_DIR}/usr/include" "${STAGE_DIR}/usr/lib"
   fakeroot dpkg-deb --build "${STAGE_DIR}" "${BUILD_DIR}/<app-slug>_${VERSION}_${ARCH}.deb"
   ```
5. **Keep `debian/control` and `debian/rules` in sync** for users building locally with `dpkg-buildpackage`, alongside `scripts/build-debian.sh` for fast, deterministic CI builds.

---

## 7. Android Packaging (`.apk` for `arm64-v8a` & `armeabi-v7a`)

### Key Pitfalls & Solutions
1. **Exact Matching Qt Host + Android Installs**: Qt 6 Android cross-compilation runs host code generators (`moc`, `qmlcachegen`, `androiddeployqt`) from a desktop Qt installation. You **must** install:
   - Host Qt (`host: linux`, `target: desktop`, `arch: linux_gcc_64`) into `${{ runner.temp }}/qt-host`
   - Android Qt (`host: all_os`, `target: android`, `arch: android_arm64_v8a` or `android_armv7`) into `${{ runner.temp }}/qt-android`
   - Both at the **exact same Qt version** (e.g., `6.9.3`) and with the **exact same extra modules** (e.g., `qtshadertools`, plus any domain modules like `qtmultimedia`).
2. **Pin Java, SDK, Build-Tools, and NDK Explicitly**:
   - JDK 17 (`temurin`)
   - `platforms;android-34` and `platforms;android-35`
   - `build-tools;35.0.1`
   - `ndk;27.2.12479018`
   - `ninja-build` installed via `apt-get`, and passed explicitly via `-DCMAKE_MAKE_PROGRAM="$(command -v ninja)"`.
3. **Single-ABI Matrix Builds**: Pass `-DANDROID_ABI="${ABI}"` and `-DQT_ANDROID_BUILD_ALL_ABIS=OFF`, then invoke:
   ```bash
   cmake --build "${BUILD_DIR}" --target apk --parallel
   ```
4. **16 KB Page Alignment & Multi-Scheme Signing (Mandatory)**:
   - Modern Android (Android 15+) requires 16 KB page-aligned native libraries inside APKs. Always run `zipalign` **before** signing:
     ```bash
     "${BUILD_TOOLS_DIR}/zipalign" -P 16 -f 4 "${RAW_APK}" "${ALIGNED_APK}"
     ```
   - Sign with `apksigner` enabling v1, v2, and v3 signatures:
     ```bash
     "${BUILD_TOOLS_DIR}/apksigner" sign \
       --ks "${KEYSTORE_PATH}" \
       --ks-pass "pass:${KS_PASS}" \
       --ks-key-alias "${KEY_ALIAS}" \
       --key-pass "pass:${KEY_PASS}" \
       --v1-signing-enabled true \
       --v2-signing-enabled true \
       --v3-signing-enabled true \
       --out "${SIGNED_APK}" \
       "${ALIGNED_APK}"
     ```
   - **Keystore Strategy**: Read `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, and `ANDROID_KEY_PASSWORD` from GitHub Secrets for stable in-place release updates. If secrets are absent (e.g., on forks or initial setup), generate an ephemeral RSA-2048 keystore via `keytool` so CI still emits a valid, installable signed APK.
   - **CI Sanity Verification**: Always run `apksigner verify --verbose` and `aapt2 dump badging` immediately after signing to catch bad manifests, missing icons, or signature errors before upload.

---

## 8. Web Build & GitHub Pages Configuration

### Key Pitfalls & Solutions
1. **Dynamic Base Path (`VITE_BASE_PATH`)**:
   - Project sites on GitHub Pages live under `/<repo-name>/`, whereas local dev runs at `/`.
   - In `vite.config.ts`:
     ```ts
     export default defineConfig(() => ({
       base: process.env.VITE_BASE_PATH || '/',
       worker: { format: 'es' as const },
       // ...
     }));
     ```
   - In GitHub Actions, derive `VITE_BASE_PATH` from `actions/configure-pages@v5` (`steps.pages.outputs.base_path`), defaulting to `./` on pull requests.
2. **SPA Routing & Jekyll Bypass**:
   - After `npm run build`, always run:
     ```bash
     touch dist/.nojekyll
     cp dist/index.html dist/404.html
     ```
3. **Quality Gates Before Build**:
   - Run unit tests (`npx --yes tsx --test src/utils/*.test.ts`) and strict TypeScript typechecking (`npm run lint` -> `tsc --noEmit`) before `npm run build`.
4. **Lockfile-Resilient Dependency Install**:
   - Use `npm ci --legacy-peer-deps` when `package-lock.json` exists, falling back to `npm install --legacy-peer-deps --no-audit --no-fund` when absent.

---

## 9. Unified GitHub Actions CI/CD Workflow Blueprint

Structure `.github/workflows/build.yml` with four coordinated jobs:

| Job | Runner / Container | Purpose |
| :--- | :--- | :--- |
| `pages-build` | `ubuntu-latest` | Installs Node 22, runs unit tests + `tsc --noEmit`, builds Vite bundle with dynamic `VITE_BASE_PATH`, creates `.nojekyll` & `404.html`, uploads Pages artifact. |
| `pages-deploy` | `ubuntu-latest` | Deploys Pages artifact (`needs: [pages-build]`, skipped on PRs, `permissions: { pages: write, id-token: write }`). |
| `debian` | Matrix: `amd64` (`ubuntu-latest`), `arm64` (`ubuntu-24.04-arm`), `container: debian:trixie` | Installs Qt 6 + Ninja + `fakeroot`, runs `./scripts/build-debian.sh <arch>`, uploads `<app-slug>-debian-<arch>.deb`. |
| `android` | Matrix: `arm64-v8a`, `armeabi-v7a` (`ubuntu-latest`) | Installs JDK 17, Android SDK 35 + NDK 27, cached Qt 6 host + Android toolchains via `jurplel/install-qt-action@v4`, compiles APK, runs `zipalign -P 16`, signs & verifies APK, uploads `<app-slug>-android-<abi>.apk`. |
| `release` | `ubuntu-latest` (`needs: [debian, android]`, skipped on PRs) | Collects all `.deb` and `.apk` artifacts and publishes them to GitHub Releases. |

### GitHub Release Reliability Rules
- **Rolling vs Versioned Tags**:
  - Pushes to `main`/`master` force-update a rolling `latest` tag (`git tag -f latest "$GITHUB_SHA" && git push -f origin refs/tags/latest`) and wait ~3 seconds for GitHub ref indexing before editing/uploading to the `latest` release.
  - Pushes to `v*` tags create or update the corresponding versioned release with `--generate-notes`.
- **Retry Wrapper for Transient API Errors**: Wrap every `gh release view/create/edit/upload` command in a bash retry loop (4 attempts with linear backoff 5s, 10s, 15s) to absorb transient GitHub API 502/503 or asset-upload race failures.
- **Permissions**: Set top-level `permissions: { contents: read }`, and elevate narrowly per job (`pages: write` / `id-token: write` for Pages, `contents: write` for Release).
- **Concurrency**: Cancel superseded in-flight builds per ref (`group: ${{ github.workflow }}-${{ github.ref }}`, `cancel-in-progress: true`).

---

## 10. Troubleshooting Quick-Reference Matrix

| Symptom / Failure | Root Cause | Permanent Fix |
| :--- | :--- | :--- |
| Native Debian/Android UI looks basic and nothing like the web version | Default Qt Quick Controls without Material 3 tokens or custom components | Set `QQuickStyle::setStyle("Material")`, bundle `qtquickcontrols2.conf`, create a `MaterialTheme.qml` singleton matching Web M3 tokens, and build custom QML components + Canvas icons |
| Android launcher icon is missing or shows default Android robot | Missing `android:icon` / `roundIcon` in manifest or missing density PNG fallbacks | Declare both `@mipmap/ic_launcher` and `@mipmap/ic_launcher_round`, ship `mipmap-anydpi-v26` adaptive XMLs **and** PNGs for `mdpi` through `xxxhdpi` |
| APK fails to install on Android 14/15+ devices | Unaligned native libs or unsigned/v1-only APK | Run `zipalign -P 16 -f 4` before `apksigner sign` with v1 + v2 + v3 enabled; verify with `apksigner verify` |
| Android Qt CMake configure fails looking for host tools | Missing matching desktop Qt host toolchain | Install Linux desktop Qt of the exact same version & modules and pass `-DQT_HOST_PATH` |
| Android `armeabi-v7a` fails compiling native C++ ML dependency | 32-bit ARM SIMD/toolchain incompatibility | Guard optional native ML linking with `NOT (ANDROID AND CMAKE_ANDROID_ARCH_ABI STREQUAL "armeabi-v7a")` |
| `.deb` fails to install on Debian 12/13 or Ubuntu 24.04 | `t64` library rename mismatch or missing QML plugins | Use `libqt6core6t64 \| libqt6core6` style alternatives and explicitly list all `qml6-module-*` dependencies |
| `.deb` contains unwanted header/library files | Static `FetchContent` subprojects install dev files | Remove `${STAGE_DIR}/usr/include` and `${STAGE_DIR}/usr/lib` before `dpkg-deb --build` |
| `tsc --noEmit` fails on `vite.config.ts` worker config | `'es'` inferred as `string` instead of `'es' \| 'iife'` | Write `worker: { format: 'es' as const }` |
| GitHub Pages loads blank page or 404 on assets/routes | Hardcoded `/` base path or missing SPA fallback | Drive `base` from `VITE_BASE_PATH`, create `dist/.nojekyll`, and copy `dist/index.html` to `dist/404.html` |
| Hardware feature silently outputs fake/dummy data on Web | Fallback generator masks real permission/stream failure | Remove silent fallbacks; resume `AudioContext`, connect muted `GainNode(0)` sink, retry simplified constraints, and display classified error messages |
| Compact mobile card buttons clip outside container | Too many text badges/buttons on one horizontal row | Move secondary status icons inline beside titles (icon-only) and constrain action buttons within card padding |
| GitHub Release step fails intermittently | Transient API 5xx or newly pushed tag not yet indexed | `sleep 3` after pushing rolling `latest` tag and wrap `gh release` calls in a retry-with-backoff loop |

---

## 11. Starting a New Project With This Guide

When kicking off a new cross-platform project using this document:

1. Provide the **app idea, core user workflows, and target platforms** (Web + Debian + Android).
2. Specify the **Material 3 seed color**, **package slug** (`<app-slug>`), and **reverse-DNS ID** (`org.example.<app>`).
3. Follow the **Two-Phase Workflow (Section 0)**:
   - **Phase 1 (Web-First)**: Build and iterate on the complete Material 3 Web UI (desktop & mobile), real hardware APIs, and local on-device compute first until the UX is approved.
   - **Phase 2 (Native Port & Packaging)**: Once approved, port the settled UI and tokens to Qt 6 QML in one pass and ship all packaging & CI assets from Sections 1–9:
     - Identical Material 3 design tokens and responsive layouts on Web and Qt 6 QML.
     - Canonical SVG icon exported to Web, Debian `hicolor`, and Android adaptive + 5-density PNGs.
     - Clean primary navigation with developer/build docs tucked inside **Settings → About**.
     - Ready-to-run `.github/workflows/build.yml` covering GitHub Pages, `amd64`/`arm64` Debian packages, `arm64-v8a`/`armeabi-v7a` signed & 16 KB-aligned Android APKs, and automated GitHub Releases.

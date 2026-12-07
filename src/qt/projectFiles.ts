import { AUDIO_FORMATS, type AudioFormatId, type SampleRateHz } from '../utils/audioLogic';
import { GPLV3_LICENSE_TEXT } from './licenseText';
import { buildQtCppSources } from './qtCppTemplates';
import { buildQtQmlSources } from './qtQmlTemplates';
import { MATERIAL_THEME_SEEDS, type ThemeSeedId } from './themeTokens';

export type QtFileGroup = 'qml' | 'cpp' | 'build';

export interface QtProjectFile {
  path: string;
  label: string;
  group: QtFileGroup;
  language: 'qml' | 'cpp' | 'cmake' | 'xml' | 'gradle' | 'ini' | 'debian' | 'markdown' | 'text';
  summary: string;
  content: string;
}

export interface QtProjectConfig {
  seedId: ThemeSeedId;
  isDarkDefault: boolean;
  followSystemTheme?: boolean;
  defaultFormat: AudioFormatId;
  sampleRate: SampleRateHz;
}

export function generateQtProjectFiles(config: QtProjectConfig): QtProjectFile[] {
  const theme = MATERIAL_THEME_SEEDS[config.seedId];
  const format = AUDIO_FORMATS[config.defaultFormat];

  const cpp = buildQtCppSources(config);
  const qml = buildQtQmlSources(config);

  const qtQuickControlsConf = `[Controls]
Style=Material

[Material]
Theme=${config.isDarkDefault ? 'Dark' : 'Light'}
Variant=Normal
Primary=${theme.light.primary}
Accent=${theme.light.primary}
`;

  const androidManifest = `<?xml version="1.0"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    android:installLocation="auto"
    android:versionName="-- %%INSERT_VERSION_NAME%% --"
    android:versionCode="-- %%INSERT_VERSION_CODE%% --">

    <!-- %%INSERT_PERMISSIONS -->
    <!-- %%INSERT_FEATURES -->
    <uses-permission android:name="android.permission.RECORD_AUDIO" />
    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.FOREGROUND_SERVICE" />
    <uses-permission android:name="android.permission.FOREGROUND_SERVICE_MICROPHONE" />
    <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />

    <uses-feature android:name="android.hardware.microphone" android:required="false" />

    <application
        android:name="org.qtproject.qt.android.bindings.QtApplication"
        android:label="Sona Recorder"
        android:icon="@mipmap/ic_launcher"
        android:roundIcon="@mipmap/ic_launcher_round"
        android:extractNativeLibs="true"
        android:allowBackup="false">

        <activity
            android:name="org.qtproject.qt.android.bindings.QtActivity"
            android:configChanges="orientation|uiMode|screenLayout|screenSize|smallestScreenSize|layoutDirection|locale|fontScale|keyboard|keyboardHidden|navigation|mcc|mnc|density"
            android:label="Sona Recorder"
            android:launchMode="singleTop"
            android:exported="true">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
            <meta-data android:name="android.app.lib_name" android:value="-- %%INSERT_APP_LIB_NAME%% --" />
        </activity>
    </application>
</manifest>
`;

  const androidAdaptiveIconXml = `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@drawable/ic_launcher_background" />
    <foreground android:drawable="@drawable/ic_launcher_foreground" />
    <monochrome android:drawable="@drawable/ic_launcher_monochrome" />
</adaptive-icon>
`;

  const androidIconBackgroundXml = `<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="108dp"
    android:height="108dp"
    android:viewportWidth="108"
    android:viewportHeight="108">
    <path
        android:fillColor="#0F6B66"
        android:pathData="M0,0 L108,0 L108,108 L0,108 Z" />
    <path
        android:fillColor="#16807A"
        android:pathData="M54,10 C78.301,10 98,29.699 98,54 C98,78.301 78.301,98 54,98 C29.699,98 10,78.301 10,54 C10,29.699 29.699,10 54,10 Z" />
</vector>
`;

  const androidIconForegroundXml = `<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="108dp"
    android:height="108dp"
    android:viewportWidth="108"
    android:viewportHeight="108">
    <!-- Subtle left and right acoustic waveform bars -->
    <path
        android:strokeColor="#A8EAE4"
        android:strokeWidth="3.6"
        android:strokeLineCap="round"
        android:pathData="M33,42 L33,54 M75,42 L75,54" />
    <!-- Studio microphone capsule -->
    <path
        android:fillColor="#FFFFFF"
        android:pathData="M54,31 C57.866,31 61,34.134 61,38 L61,48 C61,51.866 57.866,55 54,55 C50.134,55 47,51.866 47,48 L47,38 C47,34.134 50.134,31 54,31 Z" />
    <!-- Microphone U-cradle and stand -->
    <path
        android:strokeColor="#FFFFFF"
        android:strokeWidth="3.8"
        android:strokeLineCap="round"
        android:strokeLineJoin="round"
        android:pathData="M41,47 C41,55.2 46.8,61.5 54,61.5 C61.2,61.5 67,55.2 67,47 M54,61.5 L54,72 M45,72 L63,72" />
    <!-- Coral recording indicator dot -->
    <path
        android:fillColor="#FF6B57"
        android:pathData="M68,29.8 C70.32,29.8 72.2,31.68 72.2,34 C72.2,36.32 70.32,38.2 68,38.2 C65.68,38.2 63.8,36.32 63.8,34 C63.8,31.68 65.68,29.8 68,29.8 Z" />
</vector>
`;

  const androidIconMonochromeXml = `<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="108dp"
    android:height="108dp"
    android:viewportWidth="108"
    android:viewportHeight="108">
    <path
        android:strokeColor="#FFFFFF"
        android:strokeWidth="3.6"
        android:strokeLineCap="round"
        android:pathData="M33,42 L33,54 M75,42 L75,54" />
    <path
        android:fillColor="#FFFFFF"
        android:pathData="M54,31 C57.866,31 61,34.134 61,38 L61,48 C61,51.866 57.866,55 54,55 C50.134,55 47,51.866 47,48 L47,38 C47,34.134 50.134,31 54,31 Z" />
    <path
        android:strokeColor="#FFFFFF"
        android:strokeWidth="3.8"
        android:strokeLineCap="round"
        android:strokeLineJoin="round"
        android:pathData="M41,47 C41,55.2 46.8,61.5 54,61.5 C61.2,61.5 67,55.2 67,47 M54,61.5 L54,72 M45,72 L63,72" />
    <path
        android:fillColor="#FFFFFF"
        android:pathData="M68,29.8 C70.32,29.8 72.2,31.68 72.2,34 C72.2,36.32 70.32,38.2 68,38.2 C65.68,38.2 63.8,36.32 63.8,34 C63.8,31.68 65.68,29.8 68,29.8 Z" />
</vector>
`;

  const desktopIconSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 108 108" width="108" height="108">
  <rect width="108" height="108" rx="26" fill="#0F6B66" />
  <circle cx="54" cy="54" r="42" fill="#16807A" />
  <path d="M33 42V54M75 42V54" stroke="#A8EAE4" stroke-width="4" stroke-linecap="round" />
  <rect x="47" y="31" width="14" height="24" rx="7" fill="#FFFFFF" />
  <path d="M41 47C41 55.2 46.8 61.5 54 61.5C61.2 61.5 67 55.2 67 47M54 61.5V72M45 72H63" fill="none" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" />
  <circle cx="68" cy="34" r="4.2" fill="#FF6B57" />
</svg>
`;

  const debianControl = `Source: sona-recorder
Section: sound
Priority: optional
Maintainer: Sona Audio Maintainers <maintainers@sona.org>
Build-Depends:
 debhelper-compat (= 13),
 cmake (>= 3.21),
 ninja-build,
 qt6-base-dev,
 qt6-declarative-dev,
 qt6-multimedia-dev,
 qt6-shadertools-dev
Standards-Version: 4.6.2

Package: sona-recorder
Architecture: any
Depends:
 \${shlibs:Depends},
 \${misc:Depends},
 qml6-module-qtquick,
 qml6-module-qtquick-controls,
 qml6-module-qtquick-layouts,
 qml6-module-qtquick-templates,
 qml6-module-qtquick-window,
 gstreamer1.0-plugins-good
Description: Simple Material 3 audio recorder built with Qt 6 QML
 Sona Recorder captures high-quality WAV, OGG Opus, and M4A audio on
 Debian desktops (PipeWire/PulseAudio) and Android devices using a
 responsive Material 3 Qt Quick Controls 2 interface with on-device
 Whisper speech-to-text.
`;

  const buildDebianSh = `#!/usr/bin/env bash
set -euo pipefail

ARCH="\${1:-\$(dpkg --print-architecture)}"
VERSION="1.0.0"
BUILD_DIR="build-debian-\${ARCH}"
STAGE_DIR="\${BUILD_DIR}/pkg-root"

echo "Building Sona Recorder Debian package for \${ARCH}..."

cmake -S . -B "\${BUILD_DIR}" -G Ninja \\
  -DCMAKE_BUILD_TYPE=Release \\
  -DCMAKE_INSTALL_PREFIX=/usr \\
  -DBUILD_SHARED_LIBS=OFF \\
  -DGGML_NATIVE=OFF \\
  -DGGML_OPENMP=OFF

cmake --build "\${BUILD_DIR}" --parallel

rm -rf "\${STAGE_DIR}"
DESTDIR="\${STAGE_DIR}" cmake --install "\${BUILD_DIR}"
rm -rf "\${STAGE_DIR}/usr/include" "\${STAGE_DIR}/usr/lib"

mkdir -p "\${STAGE_DIR}/DEBIAN" "\${STAGE_DIR}/usr/share/doc/sona-recorder"
if [ -f LICENSE ]; then
  cp LICENSE "\${STAGE_DIR}/usr/share/doc/sona-recorder/copyright"
fi

cat <<EOF > "\${STAGE_DIR}/DEBIAN/control"
Package: sona-recorder
Version: \${VERSION}
Section: sound
Priority: optional
Architecture: \${ARCH}
Maintainer: Sona Audio Maintainers <maintainers@sona.org>
Depends: libc6, libstdc++6, libqt6core6t64 | libqt6core6, libqt6gui6t64 | libqt6gui6, libqt6qml6, libqt6quick6, libqt6quickcontrols2-6, libqt6multimedia6, libqt6network6t64 | libqt6network6, qml6-module-qtquick, qml6-module-qtquick-controls, qml6-module-qtquick-layouts, qml6-module-qtquick-templates, qml6-module-qtquick-window, gstreamer1.0-plugins-good
Description: Simple Material 3 audio recorder built with Qt 6 QML
 Sona Recorder captures high-quality WAV, OGG Opus, and M4A audio on
 Debian desktops (PipeWire/PulseAudio) and Android devices using a
 responsive Material 3 Qt Quick Controls 2 interface with on-device
 Whisper speech-to-text.
EOF

fakeroot dpkg-deb --build "\${STAGE_DIR}" "\${BUILD_DIR}/sona-recorder_\${VERSION}_\${ARCH}.deb"
ls -lh "\${BUILD_DIR}/sona-recorder_\${VERSION}_\${ARCH}.deb"
`;

  const buildAndroidSh = `#!/usr/bin/env bash
set -euo pipefail

ABI="\${1:-arm64-v8a}"
BUILD_DIR="build-android-\${ABI}"

: "\${QT_ANDROID_CMAKE:?Set QT_ANDROID_CMAKE to your Qt Android qt-cmake binary}"
: "\${QT_HOST_PATH:?Set QT_HOST_PATH to your Qt host desktop directory}"
: "\${ANDROID_SDK_ROOT:?Set ANDROID_SDK_ROOT to your Android SDK path}"
: "\${ANDROID_NDK_ROOT:?Set ANDROID_NDK_ROOT to your Android NDK path}"

"\${QT_ANDROID_CMAKE}" \\
  -S . \\
  -B "\${BUILD_DIR}" \\
  -G Ninja \\
  -DCMAKE_BUILD_TYPE=Release \\
  -DBUILD_SHARED_LIBS=OFF \\
  -DGGML_NATIVE=OFF \\
  -DGGML_OPENMP=OFF \\
  -DQT_HOST_PATH="\${QT_HOST_PATH}" \\
  -DANDROID_SDK_ROOT="\${ANDROID_SDK_ROOT}" \\
  -DANDROID_NDK_ROOT="\${ANDROID_NDK_ROOT}" \\
  -DANDROID_ABI="\${ABI}" \\
  -DQT_ANDROID_BUILD_ALL_ABIS=OFF

cmake --build "\${BUILD_DIR}" --target apk --parallel
find "\${BUILD_DIR}" -path "*/build/outputs/apk/*" -name "*.apk" -print
`;

  const debianRules = `#!/usr/bin/make -f
export QT_SELECT=6

%:
\tdh $@ --buildsystem=cmake+ninja
`;

  const debianChangelog = `sona-recorder (1.0.0-1) unstable; urgency=medium

  * Initial release with Qt 6 QML Material 3 UI and Debian/Android support.
  * Configured default format: ${format.shortLabel} (${config.sampleRate} Hz) with ${theme.label} palette.

 -- Sona Audio Maintainers <maintainers@sona.org>  Sun, 06 Dec 2026 09:00:00 +0000
`;

  const desktopEntry = `[Desktop Entry]
Type=Application
Name=Sona Recorder
Comment=Simple Material 3 audio recorder built with Qt 6 QML
Exec=sona-recorder
Icon=sona-recorder
Terminal=false
Categories=AudioVideo;Audio;Recorder;Qt;
StartupNotify=true
`;

  const readmeMd = `# Sona Recorder (Qt 6 QML · Material 3 · Debian & Android)

A focused, responsive Material 3 audio recording app built with **Qt 6.5+**, **Qt Quick Controls 2 (Material)**, **Qt Multimedia**, and **whisper.cpp**.

## Current Export Configuration
- **Material 3 Theme Seed**: ${theme.label} (\`${theme.light.primary}\`)
- **Default Theme Mode**: ${config.isDarkDefault ? 'Dark' : 'Light'}
- **Default Audio Format**: ${format.label} (\`${format.qtMediaFormat}\`)
- **Default Sample Rate**: ${config.sampleRate} Hz (Mono)

## Build on Debian (Bookworm / Trixie / Ubuntu 24.04)

\`\`\`bash
sudo apt update && sudo apt install -y \\
  build-essential cmake ninja-build libgl-dev \\
  qt6-base-dev qt6-declarative-dev qt6-multimedia-dev qt6-shadertools-dev \\
  qml6-module-qtquick-controls qml6-module-qtquick-layouts \\
  gstreamer1.0-plugins-good

./scripts/build-debian.sh
\`\`\`

## Build for Android (API 26–35)

\`\`\`bash
export ANDROID_SDK_ROOT=$HOME/Android/Sdk
export ANDROID_NDK_ROOT=$ANDROID_SDK_ROOT/ndk/27.2.12479018
export QT_HOST_PATH=$HOME/Qt/6.9.3/gcc_64
export QT_ANDROID_CMAKE=$HOME/Qt/6.9.3/android_arm64_v8a/bin/qt-cmake

./scripts/build-android.sh arm64-v8a
\`\`\`
`;

  return [
    {
      path: 'qml/Main.qml',
      label: 'Main.qml',
      group: 'qml',
      language: 'qml',
      summary: 'Adaptive Material 3 ApplicationWindow with web-matching TopBar, 2-column Recorder Deck + Recent Recordings, and Android Bottom Nav.',
      content: qml.mainQml,
    },
    {
      path: 'qml/MaterialTheme.qml',
      label: 'MaterialTheme.qml',
      group: 'qml',
      language: 'qml',
      summary: 'Material 3 singleton tonal palette with all 4 color seeds + live Debian/Android system theme & accent sync.',
      content: qml.materialThemeQml,
    },
    {
      path: 'qml/SonaIcon.qml',
      label: 'SonaIcon.qml',
      group: 'qml',
      language: 'qml',
      summary: 'Crisp vector icon renderer matching Lucide Material 3 icons across Debian & Android with zero extra Qt dependencies.',
      content: qml.sonaIconQml,
    },
    {
      path: 'qml/WaveformView.qml',
      label: 'WaveformView.qml',
      group: 'qml',
      language: 'qml',
      summary: 'Real-time Canvas waveform visualizer with resting dots, acoustic grid ticks, and rounded amplitude bars.',
      content: qml.waveformQml,
    },
    {
      path: 'qml/RecordingsPage.qml',
      label: 'RecordingsPage.qml',
      group: 'qml',
      language: 'qml',
      summary: 'Full Library with Search, Sort/View popover, Expanded waveform cards, Brief rows + long-press sheet, and Detail view.',
      content: qml.recordingsPageQml,
    },
    {
      path: 'qml/SettingsSheet.qml',
      label: 'SettingsSheet.qml',
      group: 'qml',
      language: 'qml',
      summary: 'Material 3 tabbed bottom sheet/modal for Audio, Appearance (Follow System + 4 color seeds + Dark), and About (Storage, App, GPLv3).',
      content: qml.settingsSheetQml,
    },
    {
      path: 'qml/WhisperModal.qml',
      label: 'WhisperModal.qml',
      group: 'qml',
      language: 'qml',
      summary: 'On-device Whisper model download & selection modal highlighting 100% local offline transcription.',
      content: qml.whisperModalQml,
    },
    {
      path: 'qtquickcontrols2.conf',
      label: 'qtquickcontrols2.conf',
      group: 'qml',
      language: 'ini',
      summary: 'Enables Qt Quick Controls 2 Material style with configured seed color.',
      content: qtQuickControlsConf,
    },
    {
      path: 'src/main.cpp',
      label: 'main.cpp',
      group: 'cpp',
      language: 'cpp',
      summary: 'Application entrypoint setting Material style and wiring C++ backend to QML.',
      content: cpp.mainCpp,
    },
    {
      path: 'src/AudioRecorderBackend.h',
      label: 'AudioRecorderBackend.h',
      group: 'cpp',
      language: 'cpp',
      summary: 'Qt Multimedia recorder, playback rate, clipboard, and QSettings theme controller interface.',
      content: cpp.backendHeader,
    },
    {
      path: 'src/AudioRecorderBackend.cpp',
      label: 'AudioRecorderBackend.cpp',
      group: 'cpp',
      language: 'cpp',
      summary: 'Cross-platform QMediaRecorder, QMicrophonePermission (guarded), playback speed, and PipeWire/AAudio capture.',
      content: cpp.backendCpp,
    },
    {
      path: 'src/RecordingModel.h',
      label: 'RecordingModel.h',
      group: 'cpp',
      language: 'cpp',
      summary: 'QAbstractListModel with search, filter, sort, starring, duration, and waveform peaks.',
      content: cpp.recordingModelHeader,
    },
    {
      path: 'src/RecordingModel.cpp',
      label: 'RecordingModel.cpp',
      group: 'cpp',
      language: 'cpp',
      summary: 'WAV header & PCM peak analyzer, starred persistence, and live library filtering/sorting.',
      content: cpp.recordingModelCpp,
    },
    {
      path: 'src/WhisperTranscriber.h',
      label: 'WhisperTranscriber.h',
      group: 'cpp',
      language: 'cpp',
      summary: 'On-device whisper.cpp controller Q_OBJECT for GGML downloads, sidecar persistence, & offline transcription.',
      content: cpp.whisperHeader,
    },
    {
      path: 'src/WhisperTranscriber.cpp',
      label: 'WhisperTranscriber.cpp',
      group: 'cpp',
      language: 'cpp',
      summary: 'Background QThread WAV-to-16kHz PCM decoder and local whisper.cpp inference for Debian & Android.',
      content: cpp.whisperCpp,
    },
    {
      path: 'CMakeLists.txt',
      label: 'CMakeLists.txt',
      group: 'build',
      language: 'cmake',
      summary: 'Unified Qt 6.5+ CMake build targeting both Debian Linux (.deb) and Android (.apk).',
      content: cpp.cmakeLists,
    },
    {
      path: 'android/AndroidManifest.xml',
      label: 'AndroidManifest.xml',
      group: 'build',
      language: 'xml',
      summary: 'AGP 8+ compatible Android manifest with launcher icon, RECORD_AUDIO, INTERNET, and foreground microphone service permissions.',
      content: androidManifest,
    },
    {
      path: 'android/res/mipmap-anydpi-v26/ic_launcher.xml',
      label: 'ic_launcher.xml',
      group: 'build',
      language: 'xml',
      summary: 'Android adaptive launcher icon combining tonal background, vector microphone foreground, and Material You monochrome layer.',
      content: androidAdaptiveIconXml,
    },
    {
      path: 'android/res/mipmap-anydpi-v26/ic_launcher_round.xml',
      label: 'ic_launcher_round.xml',
      group: 'build',
      language: 'xml',
      summary: 'Android circular adaptive launcher icon for Pixel and round-icon launchers.',
      content: androidAdaptiveIconXml,
    },
    {
      path: 'android/res/drawable/ic_launcher_background.xml',
      label: 'ic_launcher_background.xml',
      group: 'build',
      language: 'xml',
      summary: 'Material 3 Deep Teal tonal background layer for Android adaptive launcher icon.',
      content: androidIconBackgroundXml,
    },
    {
      path: 'android/res/drawable/ic_launcher_foreground.xml',
      label: 'ic_launcher_foreground.xml',
      group: 'build',
      language: 'xml',
      summary: 'Vector microphone, acoustic wave bars, and coral recording dot foreground layer.',
      content: androidIconForegroundXml,
    },
    {
      path: 'android/res/drawable/ic_launcher_monochrome.xml',
      label: 'ic_launcher_monochrome.xml',
      group: 'build',
      language: 'xml',
      summary: 'Android 13+ Material You themed monochrome launcher icon layer.',
      content: androidIconMonochromeXml,
    },
    {
      path: 'scripts/build-debian.sh',
      label: 'build-debian.sh',
      group: 'build',
      language: 'text',
      summary: 'Builds portable Debian .deb packages (amd64 & arm64) via CMake + Ninja + dpkg-deb.',
      content: buildDebianSh,
    },
    {
      path: 'scripts/build-android.sh',
      label: 'build-android.sh',
      group: 'build',
      language: 'text',
      summary: 'Helper script for Qt 6 Android APK builds (arm64-v8a & armeabi-v7a).',
      content: buildAndroidSh,
    },
    {
      path: 'debian/control',
      label: 'debian/control',
      group: 'build',
      language: 'debian',
      summary: 'Debian package metadata and Qt 6 / GStreamer runtime dependencies.',
      content: debianControl,
    },
    {
      path: 'debian/rules',
      label: 'debian/rules',
      group: 'build',
      language: 'debian',
      summary: 'Debhelper build rules using CMake + Ninja.',
      content: debianRules,
    },
    {
      path: 'debian/changelog',
      label: 'debian/changelog',
      group: 'build',
      language: 'debian',
      summary: 'Debian package changelog for dpkg-buildpackage.',
      content: debianChangelog,
    },
    {
      path: 'packaging/org.sona.recorder.desktop',
      label: 'org.sona.recorder.desktop',
      group: 'build',
      language: 'ini',
      summary: 'Freedesktop desktop entry for Debian GNOME/KDE/XFCE launchers.',
      content: desktopEntry,
    },
    {
      path: 'packaging/sona-recorder.svg',
      label: 'sona-recorder.svg',
      group: 'build',
      language: 'xml',
      summary: 'Scalable SVG application icon installed into hicolor icons on Debian Linux.',
      content: desktopIconSvg,
    },
    {
      path: 'README.md',
      label: 'README.md',
      group: 'build',
      language: 'markdown',
      summary: 'Step-by-step Debian and Android build instructions.',
      content: readmeMd,
    },
    {
      path: 'LICENSE',
      label: 'LICENSE',
      group: 'build',
      language: 'text',
      summary: 'GNU General Public License v3.0 (GPL-3.0-or-later).',
      content: GPLV3_LICENSE_TEXT,
    },
  ];
}

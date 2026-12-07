import { useState } from 'react';
import { ArrowLeft, Check, Copy } from 'lucide-react';
import type { TargetPlatform } from '../utils/audioLogic';

interface BuildGuideViewProps {
  initialPlatform: TargetPlatform;
  onBack?: () => void;
}

interface CommandBlock {
  id: string;
  title: string;
  description: string;
  command: string;
}

const DEBIAN_STEPS: CommandBlock[] = [
  {
    id: 'deb-deps',
    title: '01. Install Qt 6 & Multimedia Packages',
    description:
      'Installs Qt 6 Quick Controls 2 (Material style), Qt Multimedia, PipeWire/GStreamer audio backends, and CMake/Ninja.',
    command: `sudo apt update && sudo apt install -y \\
  build-essential cmake ninja-build debhelper \\
  qt6-base-dev qt6-declarative-dev qt6-multimedia-dev \\
  qml6-module-qtquick-controls qml6-module-qtquick-layouts \\
  gstreamer1.0-plugins-good pipewire-pulse`,
  },
  {
    id: 'deb-build',
    title: '02. Configure, Build, and Run',
    description:
      'Unzip the exported project and compile the native Debian binary with CMake and Ninja.',
    command: `unzip sona-recorder-qt6.zip && cd sona-recorder
cmake -B build -G Ninja -DCMAKE_BUILD_TYPE=Release
cmake --build build
./build/sona-recorder`,
  },
  {
    id: 'deb-pkg',
    title: '03. Package as a Debian .deb Installer',
    description:
      'Uses the included debian/control, debian/rules, and .desktop launcher to generate a distributable .deb package.',
    command: `dpkg-buildpackage -us -uc -b
sudo apt install ../sona-recorder_1.0.0-1_amd64.deb`,
  },
];

const ANDROID_STEPS: CommandBlock[] = [
  {
    id: 'and-env',
    title: '01. Configure Android SDK, NDK, and Qt 6 Kit',
    description:
      'Requires Qt 6.5+ for Android (arm64-v8a / armeabi-v7a), JDK 17, Android SDK Platform 35, and NDK r26.',
    command: `export JAVA_HOME=/usr/lib/jvm/java-17-openjdk-amd64
export ANDROID_SDK_ROOT=$HOME/Android/Sdk
export ANDROID_NDK_ROOT=$ANDROID_SDK_ROOT/ndk/26.1.10909125`,
  },
  {
    id: 'and-build',
    title: '02. Build Material 3 Android APK',
    description:
      'Runs qt-cmake with the bundled android/AndroidManifest.xml (RECORD_AUDIO and foreground microphone permissions).',
    command: `unzip sona-recorder-qt6.zip && cd sona-recorder
~/Qt/6.8.0/android_arm64_v8a/bin/qt-cmake -B build-android -G Ninja \\
  -DCMAKE_BUILD_TYPE=Release \\
  -DQT_ANDROID_ABIS="arm64-v8a;armeabi-v7a"
cmake --build build-android --target apk`,
  },
  {
    id: 'and-install',
    title: '03. Deploy to an Android Device via ADB',
    description:
      'Installs the signed debug APK and launches Sona Recorder with runtime QMicrophonePermission prompt.',
    command: `adb install -r build-android/android-build/build/outputs/apk/debug/android-build-debug.apk
adb shell am start -n org.sona.recorder/org.qtproject.qt.android.bindings.QtActivity`,
  },
];

const PLATFORM_MATRIX = [
  {
    capability: 'Qt UI Style',
    debian: 'Qt Quick Controls 2 · Material 3 (Normal)',
    android: 'Qt Quick Controls 2 · Material 3 (Touch)',
  },
  {
    capability: 'Adaptive Navigation',
    debian: 'Left NavigationRail (width >= 720px)',
    android: 'Bottom NavigationBar (portrait / compact)',
  },
  {
    capability: 'Audio Capture Engine',
    debian: 'QMediaRecorder via PipeWire / PulseAudio',
    android: 'QMediaRecorder via AAudio / Oboe',
  },
  {
    capability: 'Microphone Permission',
    debian: 'PipeWire / PulseAudio desktop session grant',
    android: 'QMicrophonePermission + RECORD_AUDIO manifest',
  },
  {
    capability: 'Storage Location',
    debian: '~/Music/SonaRecorder/',
    android: 'AppDataLocation/recordings/',
  },
  {
    capability: 'Output Artifact',
    debian: 'Native ELF binary & .deb package',
    android: 'arm64-v8a / armeabi-v7a APK & AAB',
  },
];

export function BuildGuideView({ initialPlatform, onBack }: BuildGuideViewProps) {
  const [selectedPlatform, setSelectedPlatform] = useState<TargetPlatform>(initialPlatform);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const steps = selectedPlatform === 'debian' ? DEBIAN_STEPS : ANDROID_STEPS;

  const handleCopyCommand = async (id: string, command: string) => {
    try {
      await navigator.clipboard.writeText(command);
    } catch {
      // Fallback visual confirmation in non-HTTPS contexts
    }
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 pb-24 sm:px-6 lg:px-8 md:pb-10">
      {onBack && (
        <div className="mb-4">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-full bg-[var(--m3-surface-low)] px-4 text-sm font-semibold text-[var(--m3-on-surface)] transition-colors hover:bg-[var(--m3-surface-container)]"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Back to Recorder</span>
          </button>
        </div>
      )}
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--m3-on-surface)]">
            Debian & Android Build Guide
          </h1>
          <p className="mt-1 text-sm text-[var(--m3-on-surface-variant)]">
            Single CMake + Qt 6.5+ QML codebase targeting Debian Linux desktops and Android 8–15.
          </p>
        </div>

        <div
          role="group"
          aria-label="Build target platform"
          className="inline-flex items-center rounded-full bg-[var(--m3-surface-container)] p-1"
        >
          <button
            type="button"
            aria-pressed={selectedPlatform === 'debian'}
            onClick={() => setSelectedPlatform('debian')}
            className={`min-h-[38px] rounded-full px-4 text-xs font-semibold transition-colors whitespace-nowrap ${
              selectedPlatform === 'debian'
                ? 'bg-[var(--m3-surface-elevated)] text-[var(--m3-on-surface)] shadow-xs'
                : 'text-[var(--m3-on-surface-variant)] hover:text-[var(--m3-on-surface)]'
            }`}
          >
            Debian Linux
          </button>
          <button
            type="button"
            aria-pressed={selectedPlatform === 'android'}
            onClick={() => setSelectedPlatform('android')}
            className={`min-h-[38px] rounded-full px-4 text-xs font-semibold transition-colors whitespace-nowrap ${
              selectedPlatform === 'android'
                ? 'bg-[var(--m3-surface-elevated)] text-[var(--m3-on-surface)] shadow-xs'
                : 'text-[var(--m3-on-surface-variant)] hover:text-[var(--m3-on-surface)]'
            }`}
          >
            Android APK
          </button>
        </div>
      </div>

      {/* Build steps */}
      <div className="space-y-4">
        {steps.map((step) => (
          <section
            key={step.id}
            className="rounded-3xl bg-[var(--m3-surface-low)] p-5 sm:p-6"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-[var(--m3-on-surface)]">
                  {step.title}
                </h2>
                <p className="mt-1 text-sm text-[var(--m3-on-surface-variant)]">
                  {step.description}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  void handleCopyCommand(step.id, step.command);
                }}
                aria-label={`Copy command for ${step.title}`}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[var(--m3-surface-container)] px-3.5 text-xs font-semibold text-[var(--m3-on-surface)] hover:bg-[var(--m3-surface-high)] whitespace-nowrap"
              >
                {copiedId === step.id ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[var(--m3-primary)]" aria-hidden="true" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Copy command</span>
                  </>
                )}
              </button>
            </div>

            <pre className="mt-4 overflow-x-auto rounded-2xl bg-[var(--m3-surface)] p-4 font-mono-tabular text-xs leading-relaxed text-[var(--m3-on-surface)]">
              <code>{step.command}</code>
            </pre>
          </section>
        ))}
      </div>

      {/* Cross-platform architecture matrix */}
      <section className="mt-8 rounded-3xl bg-[var(--m3-surface-low)] p-5 sm:p-6">
        <h2 className="text-lg font-semibold text-[var(--m3-on-surface)]">
          Platform Support Matrix
        </h2>
        <p className="mt-1 text-sm text-[var(--m3-on-surface-variant)]">
          Shared QML and C++20 core with automatic runtime adaptation across Debian and Android.
        </p>

        <div className="mt-5 overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--m3-outline-variant)] text-xs font-semibold text-[var(--m3-on-surface-variant)]">
                <th className="py-3 pr-4">Capability</th>
                <th className="py-3 px-4">Debian Linux</th>
                <th className="py-3 pl-4">Android (API 26–35)</th>
              </tr>
            </thead>
            <tbody>
              {PLATFORM_MATRIX.map((row) => (
                <tr
                  key={row.capability}
                  className="border-b border-[var(--m3-outline-variant)]/60 last:border-b-0"
                >
                  <td className="py-3.5 pr-4 font-medium text-[var(--m3-on-surface)] whitespace-nowrap">
                    {row.capability}
                  </td>
                  <td className="py-3.5 px-4 text-[var(--m3-on-surface-variant)]">
                    {row.debian}
                  </td>
                  <td className="py-3.5 pl-4 text-[var(--m3-on-surface-variant)]">
                    {row.android}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

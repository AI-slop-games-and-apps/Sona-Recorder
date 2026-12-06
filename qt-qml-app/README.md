# Sona Recorder (Qt 6 QML · Material 3 · Debian & Android)

A focused, responsive Material 3 audio recording app built with **Qt 6.5+**, **Qt Quick Controls 2 (Material)**, **Qt Multimedia**, and **whisper.cpp**.

## Current Export Configuration
- **Material 3 Theme Seed**: Deep Teal (`#006874`)
- **Default Theme Mode**: Light
- **Default Audio Format**: WAV (Uncompressed PCM) (`QMediaFormat::Wave`)
- **Default Sample Rate**: 48000 Hz (Mono)

## Build on Debian (Bookworm / Trixie / Ubuntu 24.04)

```bash
sudo apt update && sudo apt install -y \
  build-essential cmake ninja-build libgl-dev \
  qt6-base-dev qt6-declarative-dev qt6-multimedia-dev qt6-shadertools-dev \
  qml6-module-qtquick-controls qml6-module-qtquick-layouts \
  gstreamer1.0-plugins-good

./scripts/build-debian.sh
```

## Build for Android (API 26–35)

```bash
export ANDROID_SDK_ROOT=$HOME/Android/Sdk
export ANDROID_NDK_ROOT=$ANDROID_SDK_ROOT/ndk/27.2.12479018
export QT_HOST_PATH=$HOME/Qt/6.9.3/gcc_64
export QT_ANDROID_CMAKE=$HOME/Qt/6.9.3/android_arm64_v8a/bin/qt-cmake

./scripts/build-android.sh arm64-v8a
```

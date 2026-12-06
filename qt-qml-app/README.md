# Sona Recorder (Qt 6 QML · Material 3 · Debian & Android)

A lightweight, responsive Material 3 audio recording app built with **Qt 6.5+**, **Qt Quick Controls 2 (Material)**, and **Qt Multimedia**.

## Current Export Configuration
- **Material 3 Theme Seed**: Deep Teal (`#006874`)
- **Default Theme Mode**: Light
- **Default Audio Format**: WAV (Uncompressed PCM) (`QMediaFormat::Wave`)
- **Default Sample Rate**: 44100 Hz (Mono)

## Build on Debian (Bookworm / Trixie / Ubuntu 24.04)

```bash
sudo apt update && sudo apt install -y \
  build-essential cmake ninja-build \
  qt6-base-dev qt6-declarative-dev qt6-multimedia-dev \
  qml6-module-qtquick-controls qml6-module-qtquick-layouts \
  gstreamer1.0-plugins-good

cmake -B build -G Ninja -DCMAKE_BUILD_TYPE=Release
cmake --build build
./build/sona-recorder
```

### Create a Debian `.deb` Package
```bash
dpkg-buildpackage -us -uc -b
```

## Build for Android (API 26–35)

```bash
# Replace with your Qt 6 Android kit and Android SDK/NDK paths
export ANDROID_SDK_ROOT=$HOME/Android/Sdk
export ANDROID_NDK_ROOT=$ANDROID_SDK_ROOT/ndk/26.1.10909125

~/Qt/6.8.0/android_arm64_v8a/bin/qt-cmake -B build-android -G Ninja \
  -DCMAKE_BUILD_TYPE=Release \
  -DQT_ANDROID_ABIS="arm64-v8a;armeabi-v7a"

cmake --build build-android --target apk
```

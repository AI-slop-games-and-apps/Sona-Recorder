#!/usr/bin/env bash
set -euo pipefail

ABI="${1:-arm64-v8a}"
BUILD_DIR="build-android-${ABI}"

: "${QT_ANDROID_CMAKE:?Set QT_ANDROID_CMAKE to your Qt Android qt-cmake binary}"
: "${QT_HOST_PATH:?Set QT_HOST_PATH to your Qt host desktop directory}"
: "${ANDROID_SDK_ROOT:?Set ANDROID_SDK_ROOT to your Android SDK path}"
: "${ANDROID_NDK_ROOT:?Set ANDROID_NDK_ROOT to your Android NDK path}"

"${QT_ANDROID_CMAKE}" \
  -S . \
  -B "${BUILD_DIR}" \
  -G Ninja \
  -DCMAKE_BUILD_TYPE=Release \
  -DBUILD_SHARED_LIBS=OFF \
  -DGGML_NATIVE=OFF \
  -DGGML_OPENMP=OFF \
  -DQT_HOST_PATH="${QT_HOST_PATH}" \
  -DANDROID_SDK_ROOT="${ANDROID_SDK_ROOT}" \
  -DANDROID_NDK_ROOT="${ANDROID_NDK_ROOT}" \
  -DANDROID_ABI="${ABI}" \
  -DQT_ANDROID_BUILD_ALL_ABIS=OFF

cmake --build "${BUILD_DIR}" --target apk --parallel
find "${BUILD_DIR}" -path "*/build/outputs/apk/*" -name "*.apk" -print

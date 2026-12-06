#!/usr/bin/env bash
set -euo pipefail

ARCH="${1:-$(dpkg --print-architecture)}"
VERSION="1.0.0"
BUILD_DIR="build-debian-${ARCH}"
STAGE_DIR="${BUILD_DIR}/pkg-root"

echo "Building Sona Recorder Debian package for ${ARCH}..."

cmake -S . -B "${BUILD_DIR}" -G Ninja \
  -DCMAKE_BUILD_TYPE=Release \
  -DCMAKE_INSTALL_PREFIX=/usr \
  -DBUILD_SHARED_LIBS=OFF \
  -DGGML_NATIVE=OFF \
  -DGGML_OPENMP=OFF

cmake --build "${BUILD_DIR}" --parallel

rm -rf "${STAGE_DIR}"
DESTDIR="${STAGE_DIR}" cmake --install "${BUILD_DIR}"
rm -rf "${STAGE_DIR}/usr/include" "${STAGE_DIR}/usr/lib"

mkdir -p "${STAGE_DIR}/DEBIAN" "${STAGE_DIR}/usr/share/doc/sona-recorder"
if [ -f LICENSE ]; then
  cp LICENSE "${STAGE_DIR}/usr/share/doc/sona-recorder/copyright"
fi

cat <<EOF > "${STAGE_DIR}/DEBIAN/control"
Package: sona-recorder
Version: ${VERSION}
Section: sound
Priority: optional
Architecture: ${ARCH}
Maintainer: Sona Audio Maintainers <maintainers@sona.org>
Depends: libc6, libstdc++6, libqt6core6t64 | libqt6core6, libqt6gui6t64 | libqt6gui6, libqt6qml6, libqt6quick6, libqt6quickcontrols2-6, libqt6multimedia6, libqt6network6t64 | libqt6network6, qml6-module-qtquick, qml6-module-qtquick-controls, qml6-module-qtquick-layouts, qml6-module-qtquick-templates, qml6-module-qtquick-window, gstreamer1.0-plugins-good
Description: Simple Material 3 audio recorder built with Qt 6 QML
 Sona Recorder captures high-quality WAV, OGG Opus, and M4A audio on
 Debian desktops (PipeWire/PulseAudio) and Android devices using a
 responsive Material 3 Qt Quick Controls 2 interface with on-device
 Whisper speech-to-text.
EOF

fakeroot dpkg-deb --build "${STAGE_DIR}" "${BUILD_DIR}/sona-recorder_${VERSION}_${ARCH}.deb"
ls -lh "${BUILD_DIR}/sona-recorder_${VERSION}_${ARCH}.deb"

import type { QtProjectConfig } from './projectFiles';
import { MATERIAL_THEME_SEEDS } from './themeTokens';

export interface QtQmlSources {
  materialThemeQml: string;
  sonaIconQml: string;
  waveformQml: string;
  mainQml: string;
  recordingsPageQml: string;
  settingsSheetQml: string;
  whisperModalQml: string;
}

export function buildQtQmlSources(config: QtProjectConfig): QtQmlSources {
  const followSystem = Boolean(config.followSystemTheme);
  const seedsJson = JSON.stringify(
    {
      teal: MATERIAL_THEME_SEEDS.teal,
      indigo: MATERIAL_THEME_SEEDS.indigo,
      forest: MATERIAL_THEME_SEEDS.forest,
      cobalt: MATERIAL_THEME_SEEDS.cobalt,
    },
    null,
    4
  );

  const materialThemeQml = `pragma Singleton
import QtQuick

QtObject {
    id: root

    // Syncs with Debian (xdg-desktop-portal / KDE / GNOME) & Android 12+ (Material You)
    // OS dark mode and accent color are detected safely in C++ (AudioRecorderBackend) and synced here.
    property string seedId: "${config.seedId}"
    property bool followSystemTheme: ${followSystem ? 'true' : 'false'}
    property bool manualDarkMode: ${config.isDarkDefault ? 'true' : 'false'}
    property bool systemDark: false
    property color systemAccent: "#006874"
    property bool hasSystemAccent: false
    readonly property bool darkMode: followSystemTheme ? systemDark : manualDarkMode

    readonly property var seedMap: (${seedsJson})
    readonly property var currentSeed: seedMap[seedId] ? seedMap[seedId] : seedMap["teal"]

    readonly property bool useDynamicSystemAccent: followSystemTheme && hasSystemAccent

    function pad2(n) {
        return (n < 10 ? "0" : "") + n
    }

    function clamp01(v) {
        return Math.max(0.0, Math.min(1.0, v))
    }

    function hslColor(hDeg, s, l) {
        const hue = (((hDeg % 360) + 360) % 360) / 360.0
        return Qt.hsla(hue, clamp01(s), clamp01(l), 1.0)
    }

    function buildDynamicScheme(accent, isDark) {
        const rn = accent.r
        const gn = accent.g
        const bn = accent.b
        const mx = Math.max(rn, gn, bn)
        const mn = Math.min(rn, gn, bn)
        const d = mx - mn
        let h = 190
        let s = 0.45
        if (d > 0.0001) {
            const l = (mx + mn) * 0.5
            s = l > 0.5 ? d / (2.0 - mx - mn) : d / (mx + mn)
            if (mx === rn) h = ((gn - bn) / d + (gn < bn ? 6 : 0)) * 60
            else if (mx === gn) h = ((bn - rn) / d + 2) * 60
            else h = ((rn - gn) / d + 4) * 60
        }
        const accentSat = Math.max(0.28, Math.min(0.78, s < 0.12 ? 0.38 : s))
        const neutralSat = Math.max(0.04, Math.min(0.14, accentSat * 0.16))

        if (!isDark) {
            return {
                surface: hslColor(h, neutralSat, 0.975),
                surfaceLow: hslColor(h, neutralSat, 0.945),
                surfaceContainer: hslColor(h, neutralSat, 0.915),
                surfaceHigh: hslColor(h, neutralSat, 0.885),
                surfaceElevated: "#FFFFFF",
                onSurface: hslColor(h, neutralSat * 1.4, 0.11),
                onSurfaceVariant: hslColor(h, neutralSat * 1.1, 0.34),
                outline: hslColor(h, neutralSat, 0.49),
                outlineVariant: hslColor(h, neutralSat, 0.83),
                primary: hslColor(h, accentSat, 0.33),
                onPrimary: "#FFFFFF",
                primaryContainer: hslColor(h, Math.max(0.30, Math.min(0.72, accentSat * 0.85)), 0.89),
                onPrimaryContainer: hslColor(h, accentSat, 0.15),
                secondaryContainer: hslColor(h, Math.max(0.12, Math.min(0.32, accentSat * 0.35)), 0.89),
                onSecondaryContainer: hslColor(h, Math.max(0.14, Math.min(0.35, accentSat * 0.45)), 0.19),
                record: "#C62828",
                onRecord: "#FFFFFF",
                recordContainer: "#FFDAD6",
                onRecordContainer: "#410002"
            }
        }
        return {
            surface: hslColor(h, neutralSat * 1.3, 0.08),
            surfaceLow: hslColor(h, neutralSat * 1.3, 0.11),
            surfaceContainer: hslColor(h, neutralSat * 1.3, 0.145),
            surfaceHigh: hslColor(h, neutralSat * 1.3, 0.185),
            surfaceElevated: hslColor(h, neutralSat * 1.3, 0.125),
            onSurface: hslColor(h, neutralSat, 0.91),
            onSurfaceVariant: hslColor(h, neutralSat, 0.71),
            outline: hslColor(h, neutralSat, 0.55),
            outlineVariant: hslColor(h, neutralSat * 1.1, 0.24),
            primary: hslColor(h, Math.max(0.38, Math.min(0.82, accentSat * 0.92)), 0.74),
            onPrimary: hslColor(h, accentSat, 0.15),
            primaryContainer: hslColor(h, Math.max(0.32, Math.min(0.68, accentSat * 0.82)), 0.27),
            onPrimaryContainer: hslColor(h, Math.max(0.35, Math.min(0.75, accentSat * 0.85)), 0.91),
            secondaryContainer: hslColor(h, Math.max(0.14, Math.min(0.30, accentSat * 0.35)), 0.22),
            onSecondaryContainer: hslColor(h, Math.max(0.14, Math.min(0.32, accentSat * 0.38)), 0.88),
            record: "#EF4444",
            onRecord: "#FFFFFF",
            recordContainer: "#5C1414",
            onRecordContainer: "#FFDAD6"
        }
    }

    readonly property var scheme: useDynamicSystemAccent
        ? buildDynamicScheme(systemAccent, darkMode)
        : (darkMode ? currentSeed.dark : currentSeed.light)
    readonly property string seedName: useDynamicSystemAccent ? "System Palette" : currentSeed.label

    // Material 3 Tonal Surfaces
    readonly property color surface: scheme.surface
    readonly property color surfaceContainerLow: scheme.surfaceLow
    readonly property color surfaceContainer: scheme.surfaceContainer
    readonly property color surfaceContainerHigh: scheme.surfaceHigh
    readonly property color surfaceElevated: scheme.surfaceElevated
    readonly property color onSurface: scheme.onSurface
    readonly property color onSurfaceVariant: scheme.onSurfaceVariant
    readonly property color outline: scheme.outline
    readonly property color outlineVariant: scheme.outlineVariant

    // Primary & Accent Roles
    readonly property color primary: scheme.primary
    readonly property color onPrimary: scheme.onPrimary
    readonly property color primaryContainer: scheme.primaryContainer
    readonly property color onPrimaryContainer: scheme.onPrimaryContainer
    readonly property color secondaryContainer: scheme.secondaryContainer
    readonly property color onSecondaryContainer: scheme.onSecondaryContainer

    // Recording Semantic Roles
    readonly property color record: scheme.record
    readonly property color onRecord: scheme.onRecord
    readonly property color recordContainer: scheme.recordContainer
    readonly property color onRecordContainer: scheme.onRecordContainer

    // Subtle Material 3 Tints, Hairlines & Shadows (matching web Tailwind opacity tokens)
    readonly property color activeCardSurface: Qt.rgba(primaryContainer.r, primaryContainer.g, primaryContainer.b, darkMode ? 0.45 : 0.55)
    readonly property color hoverCardSurface: Qt.rgba(surfaceContainer.r, surfaceContainer.g, surfaceContainer.b, darkMode ? 0.82 : 0.78)
    readonly property color cardBorder: Qt.rgba(outlineVariant.r, outlineVariant.g, outlineVariant.b, darkMode ? 0.38 : 0.55)
    readonly property color hairline: Qt.rgba(outlineVariant.r, outlineVariant.g, outlineVariant.b, darkMode ? 0.55 : 0.72)
    readonly property color shadowSoft: darkMode ? Qt.rgba(0, 0, 0, 0.36) : Qt.rgba(0.06, 0.12, 0.15, 0.08)
    readonly property color shadowAmbient: darkMode ? Qt.rgba(0, 0, 0, 0.22) : Qt.rgba(0.06, 0.12, 0.15, 0.04)

    // Material 3 Shape Scale
    readonly property int radiusSmall: 12
    readonly property int radiusMedium: 16
    readonly property int radiusLarge: 24
    readonly property int radiusExtraLarge: 28

    function modelDisplayName(modelId) {
        if (modelId === "base") return "Whisper Base"
        if (modelId === "small") return "Whisper Small"
        return "Whisper Tiny"
    }

    function formatTimer(ms) {
        const clamped = Math.max(0, Math.floor(ms))
        const totalSec = Math.floor(clamped / 1000)
        const min = Math.floor(totalSec / 60)
        const sec = totalSec % 60
        const tenths = Math.floor((clamped % 1000) / 100)
        return pad2(min) + ":" + pad2(sec) + "." + tenths
    }

    function formatShortDuration(ms) {
        const totalSec = Math.max(0, Math.floor(ms / 1000))
        const hours = Math.floor(totalSec / 3600)
        const min = Math.floor((totalSec % 3600) / 60)
        const sec = totalSec % 60
        if (hours > 0) {
            return hours + ":" + pad2(min) + ":" + pad2(sec)
        }
        return pad2(min) + ":" + pad2(sec)
    }

    function formatFileSize(bytes) {
        if (bytes < 1024) return bytes + " B"
        if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB"
        return (bytes / (1024 * 1024)).toFixed(2) + " MB"
    }
}
`;

  const sonaIconQml = `import QtQuick
import SonaRecorder

Item {
    id: root
    property string name: ""
    property color color: MaterialTheme.onSurface
    property int size: 20
    property bool filled: false

    implicitWidth: size
    implicitHeight: size
    width: size
    height: size

    onNameChanged: canvas.requestPaint()
    onColorChanged: canvas.requestPaint()
    onFilledChanged: canvas.requestPaint()
    onSizeChanged: canvas.requestPaint()
    onWidthChanged: if (width > 0 && height > 0) canvas.requestPaint()
    onHeightChanged: if (width > 0 && height > 0) canvas.requestPaint()
    onVisibleChanged: if (visible) canvas.requestPaint()
    Component.onCompleted: canvas.requestPaint()

    Canvas {
        id: canvas
        anchors.fill: parent
        antialiasing: true
        smooth: true

        onAvailableChanged: if (available) requestPaint()
        onWidthChanged: if (width > 0 && height > 0) requestPaint()
        onHeightChanged: if (width > 0 && height > 0) requestPaint()

        onPaint: {
            if (width <= 0 || height <= 0) return
            const ctx = getContext("2d")
            if (!ctx) return
            ctx.reset()
            ctx.clearRect(0, 0, width, height)
            const s = Math.min(width, height) / 24.0
            ctx.scale(s, s)
            ctx.strokeStyle = root.color.toString()
            ctx.fillStyle = root.color.toString()
            ctx.lineWidth = 1.9
            ctx.lineCap = "round"
            ctx.lineJoin = "round"

            const n = root.name
            if (n === "mic") {
                ctx.beginPath()
                ctx.roundedRect(9, 2.2, 6, 11.2, 3, 3)
                ctx.stroke()
                ctx.beginPath()
                ctx.arc(12, 10.2, 6.8, 0.1 * Math.PI, 0.9 * Math.PI, false)
                ctx.stroke()
                ctx.beginPath()
                ctx.moveTo(12, 17)
                ctx.lineTo(12, 21.8)
                ctx.moveTo(8.2, 21.8)
                ctx.lineTo(15.8, 21.8)
                ctx.stroke()
            } else if (n === "library") {
                ctx.beginPath()
                ctx.moveTo(3.5, 6.5)
                ctx.lineTo(13, 6.5)
                ctx.moveTo(3.5, 12)
                ctx.lineTo(13, 12)
                ctx.moveTo(3.5, 17.5)
                ctx.lineTo(9.5, 17.5)
                ctx.moveTo(18, 16)
                ctx.lineTo(18, 6.2)
                ctx.lineTo(21.5, 5.2)
                ctx.stroke()
                ctx.beginPath()
                ctx.arc(15.8, 16.8, 2.2, 0, Math.PI * 2)
                ctx.stroke()
            } else if (n === "moon") {
                ctx.beginPath()
                ctx.arc(12.2, 12.2, 8.0, 0.34 * Math.PI, 1.72 * Math.PI, false)
                ctx.quadraticCurveTo(10.6, 13.0, 16.05, 19.21)
                ctx.closePath()
                ctx.stroke()
            } else if (n === "sun") {
                ctx.beginPath()
                ctx.arc(12, 12, 4, 0, Math.PI * 2)
                ctx.stroke()
                const rays = [[12,2.2,12,4.3],[12,19.7,12,21.8],[2.2,12,4.3,12],[19.7,12,21.8,12],
                              [5.0,5.0,6.6,6.6],[17.4,17.4,19.0,19.0],[19.0,5.0,17.4,6.6],[6.6,17.4,5.0,19.0]]
                ctx.beginPath()
                for (let i = 0; i < rays.length; i++) {
                    ctx.moveTo(rays[i][0], rays[i][1])
                    ctx.lineTo(rays[i][2], rays[i][3])
                }
                ctx.stroke()
            } else if (n === "settings") {
                ctx.beginPath()
                ctx.arc(12, 12, 3.1, 0, Math.PI * 2)
                ctx.stroke()
                ctx.beginPath()
                ctx.arc(12, 12, 7.1, 0, Math.PI * 2)
                ctx.stroke()
                ctx.beginPath()
                for (let i = 0; i < 8; i++) {
                    const a = (i * Math.PI) / 4
                    ctx.moveTo(12 + Math.cos(a) * 7.1, 12 + Math.sin(a) * 7.1)
                    ctx.lineTo(12 + Math.cos(a) * 9.6, 12 + Math.sin(a) * 9.6)
                }
                ctx.stroke()
            } else if (n === "search") {
                ctx.beginPath()
                ctx.arc(11, 11, 6.8, 0, Math.PI * 2)
                ctx.stroke()
                ctx.beginPath()
                ctx.moveTo(16.1, 16.1)
                ctx.lineTo(20.8, 20.8)
                ctx.stroke()
            } else if (n === "grid") {
                ctx.beginPath()
                ctx.roundedRect(3.2, 3.2, 7.3, 7.3, 2, 2)
                ctx.roundedRect(13.5, 3.2, 7.3, 7.3, 2, 2)
                ctx.roundedRect(3.2, 13.5, 7.3, 7.3, 2, 2)
                ctx.roundedRect(13.5, 13.5, 7.3, 7.3, 2, 2)
                ctx.stroke()
            } else if (n === "play") {
                // Optically centered Lucide play triangle
                ctx.beginPath()
                ctx.moveTo(7.5, 4.8)
                ctx.lineTo(19.2, 12)
                ctx.lineTo(7.5, 19.2)
                ctx.closePath()
                ctx.stroke()
                if (root.filled) ctx.fill()
            } else if (n === "pause") {
                ctx.beginPath()
                ctx.roundedRect(6.2, 4.8, 3.8, 14.4, 1.4, 1.4)
                ctx.roundedRect(14.0, 4.8, 3.8, 14.4, 1.4, 1.4)
                ctx.stroke()
                if (root.filled) ctx.fill()
            } else if (n === "check") {
                ctx.beginPath()
                ctx.moveTo(4.5, 12.5)
                ctx.lineTo(9.8, 17.8)
                ctx.lineTo(19.6, 6.8)
                ctx.stroke()
            } else if (n === "trash") {
                ctx.beginPath()
                ctx.moveTo(4, 6.5)
                ctx.lineTo(20, 6.5)
                ctx.moveTo(9, 6.5)
                ctx.lineTo(9, 4.2)
                ctx.lineTo(15, 4.2)
                ctx.lineTo(15, 6.5)
                ctx.moveTo(6.5, 6.5)
                ctx.lineTo(7.4, 19.8)
                ctx.lineTo(16.6, 19.8)
                ctx.lineTo(17.5, 6.5)
                ctx.moveTo(10, 10.5)
                ctx.lineTo(10, 16.3)
                ctx.moveTo(14, 10.5)
                ctx.lineTo(14, 16.3)
                ctx.stroke()
            } else if (n === "flag") {
                ctx.beginPath()
                ctx.moveTo(5.5, 21)
                ctx.lineTo(5.5, 4)
                ctx.lineTo(18.5, 4)
                ctx.lineTo(15.5, 9)
                ctx.lineTo(18.5, 14)
                ctx.lineTo(5.5, 14)
                ctx.stroke()
            } else if (n === "star") {
                ctx.beginPath()
                for (let i = 0; i < 10; i++) {
                    const r = (i % 2 === 0) ? 9.0 : 4.2
                    const a = -Math.PI / 2 + (i * Math.PI) / 5
                    const px = 12 + Math.cos(a) * r
                    const py = 12.2 + Math.sin(a) * r
                    if (i === 0) ctx.moveTo(px, py)
                    else ctx.lineTo(px, py)
                }
                ctx.closePath()
                if (root.filled) ctx.fill()
                ctx.stroke()
            } else if (n === "pencil") {
                ctx.beginPath()
                ctx.moveTo(16.5, 3.5)
                ctx.lineTo(20.5, 7.5)
                ctx.lineTo(8.2, 19.8)
                ctx.lineTo(3.8, 20.2)
                ctx.lineTo(4.2, 15.8)
                ctx.closePath()
                ctx.stroke()
            } else if (n === "file-text") {
                ctx.beginPath()
                ctx.roundedRect(5, 2.5, 14, 19, 2.5, 2.5)
                ctx.stroke()
                ctx.beginPath()
                ctx.moveTo(8.5, 8.5)
                ctx.lineTo(15.5, 8.5)
                ctx.moveTo(8.5, 12.5)
                ctx.lineTo(15.5, 12.5)
                ctx.moveTo(8.5, 16.5)
                ctx.lineTo(12.5, 16.5)
                ctx.stroke()
            } else if (n === "shield-check") {
                ctx.beginPath()
                ctx.moveTo(12, 2.5)
                ctx.lineTo(19.5, 5.5)
                ctx.lineTo(19.5, 12)
                ctx.quadraticCurveTo(19.5, 18.2, 12, 21.5)
                ctx.quadraticCurveTo(4.5, 18.2, 4.5, 12)
                ctx.lineTo(4.5, 5.5)
                ctx.closePath()
                ctx.stroke()
                ctx.beginPath()
                ctx.moveTo(8.8, 12.2)
                ctx.lineTo(11.1, 14.5)
                ctx.lineTo(15.6, 9.5)
                ctx.stroke()
            } else if (n === "chevron-right") {
                ctx.beginPath()
                ctx.moveTo(9.5, 6)
                ctx.lineTo(15.5, 12)
                ctx.lineTo(9.5, 18)
                ctx.stroke()
            } else if (n === "arrow-left") {
                ctx.beginPath()
                ctx.moveTo(19, 12)
                ctx.lineTo(5, 12)
                ctx.moveTo(11, 6)
                ctx.lineTo(5, 12)
                ctx.lineTo(11, 18)
                ctx.stroke()
            } else if (n === "copy") {
                ctx.beginPath()
                ctx.roundedRect(9, 9, 11, 11, 2, 2)
                ctx.stroke()
                ctx.beginPath()
                ctx.moveTo(6, 15)
                ctx.lineTo(5, 15)
                ctx.quadraticCurveTo(4, 15, 4, 14)
                ctx.lineTo(4, 5)
                ctx.quadraticCurveTo(4, 4, 5, 4)
                ctx.lineTo(14, 4)
                ctx.quadraticCurveTo(15, 4, 15, 5)
                ctx.lineTo(15, 6)
                ctx.stroke()
            } else if (n === "close") {
                ctx.beginPath()
                ctx.moveTo(6, 6)
                ctx.lineTo(18, 18)
                ctx.moveTo(18, 6)
                ctx.lineTo(6, 18)
                ctx.stroke()
            } else if (n === "rows-brief") {
                ctx.beginPath()
                ctx.roundedRect(3.5, 4, 17, 4, 1.5, 1.5)
                ctx.roundedRect(3.5, 10, 17, 4, 1.5, 1.5)
                ctx.roundedRect(3.5, 16, 17, 4, 1.5, 1.5)
                ctx.stroke()
            } else if (n === "rows-expanded") {
                ctx.beginPath()
                ctx.roundedRect(3.5, 4, 17, 6.5, 2, 2)
                ctx.roundedRect(3.5, 13.5, 17, 6.5, 2, 2)
                ctx.stroke()
            } else if (n === "download") {
                ctx.beginPath()
                ctx.moveTo(12, 3.5)
                ctx.lineTo(12, 15.5)
                ctx.moveTo(7.5, 11.2)
                ctx.lineTo(12, 15.8)
                ctx.lineTo(16.5, 11.2)
                ctx.moveTo(4.5, 19.5)
                ctx.lineTo(19.5, 19.5)
                ctx.stroke()
            } else if (n === "cpu") {
                ctx.beginPath()
                ctx.roundedRect(6.5, 6.5, 11, 11, 2, 2)
                ctx.roundedRect(9.5, 9.5, 5, 5, 1, 1)
                ctx.stroke()
                ctx.beginPath()
                ctx.moveTo(9, 3); ctx.lineTo(9, 6.5)
                ctx.moveTo(15, 3); ctx.lineTo(15, 6.5)
                ctx.moveTo(9, 17.5); ctx.lineTo(9, 21)
                ctx.moveTo(15, 17.5); ctx.lineTo(15, 21)
                ctx.moveTo(3, 9); ctx.lineTo(6.5, 9)
                ctx.moveTo(3, 15); ctx.lineTo(6.5, 15)
                ctx.moveTo(17.5, 9); ctx.lineTo(21, 9)
                ctx.moveTo(17.5, 15); ctx.lineTo(21, 15)
                ctx.stroke()
            } else if (n === "captions") {
                ctx.beginPath()
                ctx.roundedRect(3, 5, 18, 14, 2.5, 2.5)
                ctx.stroke()
                ctx.beginPath()
                ctx.moveTo(7, 13); ctx.lineTo(11, 13)
                ctx.moveTo(14, 13); ctx.lineTo(17, 13)
                ctx.moveTo(7, 16); ctx.lineTo(9.5, 16)
                ctx.moveTo(12.5, 16); ctx.lineTo(17, 16)
                ctx.stroke()
            }
        }
    }
}
`;

  const waveformQml = `import QtQuick
import SonaRecorder

Rectangle {
    id: root

    property bool active: false
    property bool paused: false
    property color barColor: active ? MaterialTheme.record : MaterialTheme.primary
    property color baselineColor: MaterialTheme.outlineVariant
    property var samples: []
    property int maxBars: 56

    radius: 20
    color: MaterialTheme.surface
    border.color: MaterialTheme.cardBorder
    border.width: 1

    function pushSample(value) {
        const next = samples.slice(-(maxBars - 1))
        next.push(Math.max(0.06, Math.min(1.0, value)))
        samples = next
        canvas.requestPaint()
    }

    function clear() {
        samples = []
        canvas.requestPaint()
    }

    onBarColorChanged: canvas.requestPaint()
    onBaselineColorChanged: canvas.requestPaint()
    onActiveChanged: canvas.requestPaint()
    onPausedChanged: canvas.requestPaint()
    onVisibleChanged: if (visible) canvas.requestPaint()

    Canvas {
        id: canvas
        anchors.fill: parent
        anchors.leftMargin: 16
        anchors.rightMargin: 16
        anchors.topMargin: 14
        anchors.bottomMargin: 14
        antialiasing: true
        smooth: true

        onAvailableChanged: if (available) requestPaint()
        onWidthChanged: if (width > 0 && height > 0) requestPaint()
        onHeightChanged: if (width > 0 && height > 0) requestPaint()

        onPaint: {
            if (width <= 0 || height <= 0) return
            const ctx = getContext("2d")
            if (!ctx) return
            ctx.reset()
            ctx.clearRect(0, 0, width, height)

            const midY = height / 2

            // Clean minimalist center reference line (matches web LiveWaveformCanvas)
            ctx.strokeStyle = root.baselineColor.toString()
            ctx.globalAlpha = 0.7
            ctx.lineWidth = 1.25
            ctx.beginPath()
            ctx.moveTo(0, midY)
            ctx.lineTo(width, midY)
            ctx.stroke()
            ctx.globalAlpha = 1.0

            const count = root.samples.length
            if (count === 0) {
                return
            }

            const gap = 4.5
            const barWidth = Math.max(3.0, Math.min(5.0, (width - (root.maxBars - 1) * gap) / root.maxBars))
            const step = barWidth + gap

            ctx.fillStyle = root.barColor.toString()
            for (let i = 0; i < count; i++) {
                const amp = root.samples[i]
                const barH = Math.max(6, amp * (height - 14))
                const x = width - (count - i) * step
                if (x + barWidth < 0) continue
                const y = midY - barH / 2
                const fade = 0.45 + 0.55 * ((i + 1) / Math.max(1, count))
                ctx.globalAlpha = root.paused ? 0.65 : fade
                ctx.beginPath()
                ctx.roundedRect(x, y, barWidth, barH, barWidth / 2, barWidth / 2)
                ctx.fill()
            }
            ctx.globalAlpha = 1.0
        }
    }
}
`;

  const mainQml = `import QtQuick
import QtQuick.Controls
import QtQuick.Controls.Material
import QtQuick.Layouts
import SonaRecorder

ApplicationWindow {
    id: window
    width: 1180
    height: 780
    minimumWidth: 360
    minimumHeight: 620
    visible: true
    title: qsTr("Sona Recorder")

    readonly property bool compactLayout: recorderBackend.isAndroid || width < 760
    readonly property bool wideDesktop: !compactLayout && width >= 940
    property int currentTab: 0 // 0 = Recorder, 1 = Library
    property string recentConfirmDeletePath: ""

    Material.theme: MaterialTheme.darkMode ? Material.Dark : Material.Light
    Material.primary: MaterialTheme.primary
    Material.accent: MaterialTheme.primary
    Material.background: MaterialTheme.surface
    Material.foreground: MaterialTheme.onSurface
    color: MaterialTheme.surface
    Behavior on color { ColorAnimation { duration: 160 } }

    function syncThemeFromBackend() {
        MaterialTheme.seedId = recorderBackend.themeSeedId
        MaterialTheme.followSystemTheme = recorderBackend.followSystemTheme
        MaterialTheme.manualDarkMode = recorderBackend.manualDarkMode
        MaterialTheme.systemDark = recorderBackend.systemDarkMode
        MaterialTheme.systemAccent = recorderBackend.systemAccentColor
        MaterialTheme.hasSystemAccent = recorderBackend.hasDynamicSystemAccent
    }

    Component.onCompleted: syncThemeFromBackend()

    Connections {
        target: recorderBackend
        function onThemeSettingsChanged() {
            window.syncThemeFromBackend()
        }
        function onSystemThemeChanged() {
            window.syncThemeFromBackend()
        }
        function onRecordingSaved(filePath, usedLiveTranscript) {
            if (usedLiveTranscript && filePath.length > 0) {
                window.currentTab = 1
                if (whisperTranscriber.hasInstalledModel) {
                    whisperTranscriber.transcribeFile(filePath, whisperTranscriber.activeModelId)
                }
            }
        }
    }

    // Material 3 Sticky Header (matches web TopBar.tsx)
    header: Rectangle {
        implicitHeight: window.compactLayout ? 58 : 64
        color: MaterialTheme.surface
        Behavior on color { ColorAnimation { duration: 160 } }

        Rectangle {
            anchors.bottom: parent.bottom
            width: parent.width
            height: 1
            color: MaterialTheme.hairline
        }

        RowLayout {
            anchors.fill: parent
            anchors.leftMargin: window.compactLayout ? 18 : 32
            anchors.rightMargin: window.compactLayout ? 12 : 28
            spacing: 16

            // Wordmark
            MouseArea {
                implicitWidth: wordmarkLabel.implicitWidth
                implicitHeight: parent.height
                cursorShape: Qt.PointingHandCursor
                onClicked: window.currentTab = 0

                Label {
                    id: wordmarkLabel
                    anchors.verticalCenter: parent.verticalCenter
                    text: qsTr("Sona Recorder")
                    font.pixelSize: window.compactLayout ? 18 : 19
                    font.weight: Font.Bold
                    font.letterSpacing: -0.4
                    color: MaterialTheme.onSurface
                }
            }

            Item { Layout.fillWidth: true }

            // Clean Desktop Navigation Tabs (hidden on compact / Android)
            RowLayout {
                visible: !window.compactLayout
                spacing: 30
                Layout.fillHeight: true

                Repeater {
                    model: [
                        { label: qsTr("Recorder"), index: 0 },
                        { label: qsTr("Library") + " (" + recordingModel.totalCount + ")", index: 1 }
                    ]

                    delegate: Item {
                        id: desktopNavItem
                        required property var modelData
                        readonly property bool active: window.currentTab === modelData.index
                        Layout.fillHeight: true
                        implicitWidth: navText.implicitWidth + 10

                        MouseArea {
                            id: navMouse
                            anchors.fill: parent
                            hoverEnabled: true
                            cursorShape: Qt.PointingHandCursor
                            onClicked: window.currentTab = desktopNavItem.modelData.index
                        }

                        Label {
                            id: navText
                            anchors.centerIn: parent
                            text: desktopNavItem.modelData.label
                            font.pixelSize: 14
                            font.weight: desktopNavItem.active ? Font.DemiBold : Font.Medium
                            color: desktopNavItem.active
                                   ? MaterialTheme.primary
                                   : (navMouse.containsMouse ? MaterialTheme.onSurface : MaterialTheme.onSurfaceVariant)
                            Behavior on color { ColorAnimation { duration: 120 } }
                        }

                        Rectangle {
                            visible: desktopNavItem.active
                            anchors.bottom: parent.bottom
                            anchors.left: parent.left
                            anchors.right: parent.right
                            height: 2.5
                            radius: 2
                            color: MaterialTheme.primary
                        }
                    }
                }
            }

            Item {
                visible: !window.compactLayout
                Layout.fillWidth: true
            }

            // Right Action Icons: Theme Toggle & Settings
            RowLayout {
                spacing: 6

                Rectangle {
                    Layout.preferredWidth: 42
                    Layout.preferredHeight: 42
                    radius: 21
                    color: themeBtnArea.pressed
                           ? MaterialTheme.surfaceContainerHigh
                           : (themeBtnArea.containsMouse ? MaterialTheme.surfaceContainer : "transparent")
                    Behavior on color { ColorAnimation { duration: 120 } }

                    SonaIcon {
                        anchors.centerIn: parent
                        name: MaterialTheme.darkMode ? "sun" : "moon"
                        size: 20
                        color: themeBtnArea.containsMouse ? MaterialTheme.onSurface : MaterialTheme.onSurfaceVariant
                    }

                    MouseArea {
                        id: themeBtnArea
                        anchors.fill: parent
                        hoverEnabled: true
                        cursorShape: Qt.PointingHandCursor
                        onClicked: {
                            recorderBackend.followSystemTheme = false
                            recorderBackend.manualDarkMode = !MaterialTheme.darkMode
                        }
                    }
                }

                Rectangle {
                    Layout.preferredWidth: 42
                    Layout.preferredHeight: 42
                    radius: 21
                    color: settingsBtnArea.pressed
                           ? MaterialTheme.surfaceContainerHigh
                           : (settingsBtnArea.containsMouse ? MaterialTheme.surfaceContainer : "transparent")
                    Behavior on color { ColorAnimation { duration: 120 } }

                    SonaIcon {
                        anchors.centerIn: parent
                        name: "settings"
                        size: 20
                        color: settingsBtnArea.containsMouse ? MaterialTheme.onSurface : MaterialTheme.onSurfaceVariant
                    }

                    MouseArea {
                        id: settingsBtnArea
                        anchors.fill: parent
                        hoverEnabled: true
                        cursorShape: Qt.PointingHandCursor
                        onClicked: settingsSheet.open()
                    }
                }
            }
        }
    }

    // Main Content Area
    StackLayout {
        anchors.fill: parent
        currentIndex: window.currentTab

        // Destination 0: Live Recorder View (matches web RecorderView.tsx)
        Flickable {
            id: recorderFlick
            clip: true
            contentWidth: width
            contentHeight: recorderPageContainer.implicitHeight + 36
            boundsBehavior: Flickable.StopAtBounds

            Item {
                id: recorderPageContainer
                width: Math.min(parent.width, 1140)
                anchors.horizontalCenter: parent.horizontalCenter
                implicitHeight: recorderGrid.implicitHeight + (window.compactLayout ? 36 : 56)

                GridLayout {
                    id: recorderGrid
                    anchors.left: parent.left
                    anchors.right: parent.right
                    anchors.top: parent.top
                    anchors.leftMargin: window.compactLayout ? 16 : 32
                    anchors.rightMargin: window.compactLayout ? 16 : 32
                    anchors.topMargin: window.compactLayout ? 18 : 30
                    columns: window.wideDesktop ? 12 : 1
                    columnSpacing: 28
                    rowSpacing: 24

                    // Left Dominant Focal Anchor: Material 3 Recording Deck
                    Item {
                        Layout.fillWidth: true
                        Layout.minimumWidth: 0
                        Layout.columnSpan: window.wideDesktop ? 7 : 1
                        Layout.alignment: Qt.AlignTop
                        implicitHeight: deckCard.implicitHeight

                        // Subtle ambient elevation shadow
                        Rectangle {
                            anchors.fill: deckCard
                            anchors.topMargin: 3
                            anchors.leftMargin: 1
                            anchors.rightMargin: 1
                            anchors.bottomMargin: -3
                            radius: MaterialTheme.radiusExtraLarge
                            color: MaterialTheme.shadowAmbient
                        }

                        Rectangle {
                            id: deckCard
                            width: parent.width
                            implicitHeight: deckCol.implicitHeight + (window.compactLayout ? 48 : 64)
                            radius: MaterialTheme.radiusExtraLarge
                            color: MaterialTheme.surfaceContainerLow
                            border.color: MaterialTheme.cardBorder
                            border.width: 1
                            clip: true
                            Behavior on color { ColorAnimation { duration: 160 } }

                            ColumnLayout {
                                id: deckCol
                                anchors.left: parent.left
                                anchors.right: parent.right
                                anchors.top: parent.top
                                anchors.leftMargin: window.compactLayout ? 18 : 32
                                anchors.rightMargin: window.compactLayout ? 18 : 32
                                anchors.topMargin: window.compactLayout ? 24 : 34
                                spacing: 18

                                // Top Quiet Status & Format Metadata
                                RowLayout {
                                    Layout.fillWidth: true
                                    Layout.minimumWidth: 0
                                    spacing: 8

                                    // Pulsing live dot when recording
                                    Rectangle {
                                        visible: recorderBackend.recording
                                        Layout.preferredWidth: 8
                                        Layout.preferredHeight: 8
                                        radius: 4
                                        color: MaterialTheme.record

                                        SequentialAnimation on opacity {
                                            running: recorderBackend.recording
                                            loops: Animation.Infinite
                                            NumberAnimation { from: 1.0; to: 0.25; duration: 650; easing.type: Easing.InOutSine }
                                            NumberAnimation { from: 0.25; to: 1.0; duration: 650; easing.type: Easing.InOutSine }
                                        }
                                    }

                                    Label {
                                        text: recorderBackend.recording
                                              ? qsTr("Recording live")
                                              : (recorderBackend.paused ? qsTr("Paused") : qsTr("Ready to record"))
                                        font.pixelSize: 13
                                        font.weight: Font.DemiBold
                                        color: recorderBackend.recording
                                               ? MaterialTheme.record
                                               : (recorderBackend.paused ? MaterialTheme.primary : MaterialTheme.onSurfaceVariant)
                                    }

                                    Label {
                                        text: {
                                            const rateStr = recorderBackend.sampleRate === 44100
                                                ? "44.1"
                                                : String(Math.round(recorderBackend.sampleRate / 1000))
                                            const tail = recorderBackend.recording
                                                ? (recorderBackend.currentDb + " dB")
                                                : recorderBackend.activeInputDeviceLabel
                                            return recorderBackend.formatId.toUpperCase() + " · " + rateStr + " kHz · Mono · " + tail
                                        }
                                        font.pixelSize: 12
                                        color: MaterialTheme.onSurfaceVariant
                                        horizontalAlignment: Text.AlignRight
                                        elide: Text.ElideRight
                                        Layout.fillWidth: true
                                        Layout.minimumWidth: 0
                                    }
                                }

                                // Large Centered Monospace Timer + Destination
                                ColumnLayout {
                                    Layout.fillWidth: true
                                    Layout.topMargin: 8
                                    Layout.bottomMargin: 6
                                    spacing: 6

                                    Label {
                                        Layout.alignment: Qt.AlignHCenter
                                        text: MaterialTheme.formatTimer(recorderBackend.elapsedMs)
                                        font.family: "monospace"
                                        font.pixelSize: window.compactLayout ? 52 : 64
                                        font.weight: Font.Bold
                                        font.letterSpacing: -1.5
                                        color: MaterialTheme.onSurface
                                    }

                                    Label {
                                        Layout.alignment: Qt.AlignHCenter
                                        text: {
                                            let base = qsTr("Destination: ") + recorderBackend.storageShortPath
                                            const mCount = recorderBackend.currentMarkers.length
                                            if (mCount > 0) {
                                                base += " · " + mCount + (mCount === 1 ? " marker" : " markers")
                                            }
                                            return base
                                        }
                                        font.pixelSize: 12
                                        color: MaterialTheme.onSurfaceVariant
                                    }
                                }

                                // Live Waveform Canvas Surface
                                WaveformView {
                                    id: waveform
                                    Layout.fillWidth: true
                                    Layout.preferredHeight: window.compactLayout ? 144 : 168
                                    active: recorderBackend.recording
                                    paused: recorderBackend.paused
                                    barColor: recorderBackend.recording ? MaterialTheme.record : MaterialTheme.primary
                                    baselineColor: MaterialTheme.outlineVariant
                                }

                                Connections {
                                    target: recorderBackend
                                    function onWaveformSampleReady(amplitude) {
                                        waveform.pushSample(amplitude)
                                    }
                                    function onStateChanged() {
                                        if (!recorderBackend.recording && !recorderBackend.paused)
                                            waveform.clear()
                                    }
                                }

                                // Live Marker Chips while Recording
                                Flow {
                                    visible: recorderBackend.currentMarkers.length > 0
                                    Layout.fillWidth: true
                                    spacing: 12

                                    Repeater {
                                        model: recorderBackend.currentMarkers
                                        delegate: RowLayout {
                                            required property var modelData
                                            spacing: 5
                                            SonaIcon {
                                                name: "flag"
                                                size: 13
                                                color: MaterialTheme.primary
                                            }
                                            Label {
                                                text: MaterialTheme.formatShortDuration(modelData.timeMs) + " " + modelData.label
                                                font.pixelSize: 12
                                                color: MaterialTheme.onSurfaceVariant
                                            }
                                        }
                                    }
                                }

                                // Error / Permission Notice Banner
                                Rectangle {
                                    visible: recorderBackend.errorMessage.length > 0
                                    Layout.fillWidth: true
                                    radius: 16
                                    color: MaterialTheme.recordContainer
                                    implicitHeight: errLabel.implicitHeight + 20

                                    Label {
                                        id: errLabel
                                        anchors.fill: parent
                                        anchors.margins: 10
                                        wrapMode: Text.Wrap
                                        font.pixelSize: 12
                                        font.weight: Font.Medium
                                        color: MaterialTheme.onRecordContainer
                                        text: recorderBackend.errorMessage
                                    }
                                }

                                // Opt-in Live Transcript Toggle Card
                                Rectangle {
                                    Layout.fillWidth: true
                                    Layout.topMargin: 2
                                    radius: 18
                                    color: MaterialTheme.surface
                                    border.color: MaterialTheme.cardBorder
                                    border.width: 1
                                    implicitHeight: liveToggleRow.implicitHeight + 20

                                    RowLayout {
                                        id: liveToggleRow
                                        anchors.fill: parent
                                        anchors.leftMargin: 14
                                        anchors.rightMargin: 14
                                        anchors.topMargin: 10
                                        anchors.bottomMargin: 10
                                        spacing: 12

                                        Rectangle {
                                            Layout.preferredWidth: 34
                                            Layout.preferredHeight: 34
                                            radius: 17
                                            color: whisperTranscriber.liveEnabled
                                                   ? MaterialTheme.primaryContainer
                                                   : MaterialTheme.surfaceContainer
                                            Behavior on color { ColorAnimation { duration: 140 } }

                                            SonaIcon {
                                                anchors.centerIn: parent
                                                name: "captions"
                                                size: 16
                                                color: whisperTranscriber.liveEnabled
                                                       ? MaterialTheme.onPrimaryContainer
                                                       : MaterialTheme.onSurfaceVariant
                                            }
                                        }

                                        ColumnLayout {
                                            Layout.fillWidth: true
                                            Layout.minimumWidth: 0
                                            spacing: 2
                                            Label {
                                                text: qsTr("Live transcript")
                                                font.pixelSize: 14
                                                font.weight: Font.DemiBold
                                                color: MaterialTheme.onSurface
                                                elide: Text.ElideRight
                                                Layout.fillWidth: true
                                                Layout.minimumWidth: 0
                                            }
                                            Label {
                                                text: whisperTranscriber.liveEnabled
                                                      ? (MaterialTheme.modelDisplayName(whisperTranscriber.activeModelId) + qsTr(" · On-device · Refines on save"))
                                                      : qsTr("Opt-in · 100% local speech-to-text while recording")
                                                font.pixelSize: 11
                                                color: MaterialTheme.onSurfaceVariant
                                                elide: Text.ElideRight
                                                Layout.fillWidth: true
                                                Layout.minimumWidth: 0
                                            }
                                        }

                                        // Material 3 Switch Pill
                                        Rectangle {
                                            Layout.preferredWidth: 48
                                            Layout.preferredHeight: 28
                                            radius: 14
                                            color: whisperTranscriber.liveEnabled ? MaterialTheme.primary : MaterialTheme.surfaceContainerHigh
                                            border.color: whisperTranscriber.liveEnabled ? MaterialTheme.primary : MaterialTheme.outline
                                            border.width: whisperTranscriber.liveEnabled ? 0 : 1
                                            Behavior on color { ColorAnimation { duration: 140 } }

                                            Rectangle {
                                                width: 20
                                                height: 20
                                                radius: 10
                                                anchors.verticalCenter: parent.verticalCenter
                                                x: whisperTranscriber.liveEnabled ? (parent.width - width - 4) : 4
                                                color: whisperTranscriber.liveEnabled ? MaterialTheme.onPrimary : MaterialTheme.outline
                                                Behavior on x { NumberAnimation { duration: 140; easing.type: Easing.OutCubic } }
                                            }

                                            MouseArea {
                                                anchors.fill: parent
                                                cursorShape: Qt.PointingHandCursor
                                                onClicked: {
                                                    if (whisperTranscriber.liveEnabled) {
                                                        whisperTranscriber.liveEnabled = false
                                                    } else if (whisperTranscriber.hasInstalledModel) {
                                                        whisperTranscriber.liveEnabled = true
                                                    } else {
                                                        whisperModal.openForLiveMode()
                                                    }
                                                }
                                            }
                                        }
                                    }
                                }

                                // Ergonomic Material 3 Thumb-Zone Controls Dock (Matches Web Desktop & Mobile Exactly)
                                Item {
                                    Layout.fillWidth: true
                                    Layout.topMargin: 6
                                    implicitHeight: (!recorderBackend.recording && !recorderBackend.paused)
                                                    ? 64
                                                    : (window.compactLayout ? mobileActiveControls.implicitHeight : desktopActiveControls.implicitHeight)

                                    // Idle CTA: Wide Pill Start Recording Button with Soft Shadow
                                    Item {
                                        visible: !recorderBackend.recording && !recorderBackend.paused
                                        anchors.centerIn: parent
                                        width: Math.max(216, startRecRow.implicitWidth + 56)
                                        height: 62

                                        Rectangle {
                                            anchors.fill: startRecBtn
                                            anchors.topMargin: 4
                                            anchors.bottomMargin: -4
                                            radius: 30
                                            color: MaterialTheme.shadowSoft
                                        }

                                        Rectangle {
                                            id: startRecBtn
                                            anchors.fill: parent
                                            radius: 28
                                            color: MaterialTheme.record
                                            opacity: startRecMouse.containsMouse ? 0.94 : 1.0
                                            scale: startRecMouse.pressed ? 0.97 : 1.0
                                            Behavior on scale { NumberAnimation { duration: 100 } }

                                            RowLayout {
                                                id: startRecRow
                                                anchors.centerIn: parent
                                                spacing: 10

                                                SonaIcon {
                                                    name: "mic"
                                                    size: 20
                                                    color: MaterialTheme.onRecord
                                                }

                                                Label {
                                                    text: qsTr("Start recording")
                                                    font.pixelSize: 16
                                                    font.weight: Font.DemiBold
                                                    color: MaterialTheme.onRecord
                                                }
                                            }

                                            MouseArea {
                                                id: startRecMouse
                                                anchors.fill: parent
                                                hoverEnabled: true
                                                cursorShape: Qt.PointingHandCursor
                                                onClicked: recorderBackend.startRecording()
                                            }
                                        }
                                    }

                                    // Desktop Active Session Controls: Single Centered Row
                                    RowLayout {
                                        id: desktopActiveControls
                                        visible: (recorderBackend.recording || recorderBackend.paused) && !window.compactLayout
                                        anchors.centerIn: parent
                                        spacing: 10

                                        // Discard Pill
                                        Rectangle {
                                            height: 48
                                            width: dDiscardRow.implicitWidth + 32
                                            radius: 24
                                            color: dDiscardMouse.containsMouse ? MaterialTheme.recordContainer : MaterialTheme.surfaceContainer
                                            scale: dDiscardMouse.pressed ? 0.97 : 1.0
                                            Behavior on color { ColorAnimation { duration: 120 } }
                                            Behavior on scale { NumberAnimation { duration: 90 } }

                                            RowLayout {
                                                id: dDiscardRow
                                                anchors.centerIn: parent
                                                spacing: 6
                                                SonaIcon {
                                                    name: "trash"
                                                    size: 16
                                                    color: dDiscardMouse.containsMouse ? MaterialTheme.onRecordContainer : MaterialTheme.onSurfaceVariant
                                                }
                                                Label {
                                                    text: qsTr("Discard")
                                                    font.pixelSize: 13
                                                    font.weight: Font.Medium
                                                    color: dDiscardMouse.containsMouse ? MaterialTheme.onRecordContainer : MaterialTheme.onSurfaceVariant
                                                }
                                            }

                                            MouseArea {
                                                id: dDiscardMouse
                                                anchors.fill: parent
                                                hoverEnabled: true
                                                cursorShape: Qt.PointingHandCursor
                                                onClicked: recorderBackend.discardRecording()
                                            }
                                        }

                                        // Pause / Resume Pill
                                        Rectangle {
                                            height: 48
                                            width: dPauseRow.implicitWidth + 32
                                            radius: 24
                                            color: MaterialTheme.primaryContainer
                                            opacity: dPauseMouse.containsMouse ? 0.9 : 1.0
                                            scale: dPauseMouse.pressed ? 0.97 : 1.0
                                            Behavior on scale { NumberAnimation { duration: 90 } }

                                            RowLayout {
                                                id: dPauseRow
                                                anchors.centerIn: parent
                                                spacing: 6
                                                SonaIcon {
                                                    name: recorderBackend.paused ? "play" : "pause"
                                                    size: 16
                                                    color: MaterialTheme.onPrimaryContainer
                                                }
                                                Label {
                                                    text: recorderBackend.paused ? qsTr("Resume") : qsTr("Pause")
                                                    font.pixelSize: 13
                                                    font.weight: Font.DemiBold
                                                    color: MaterialTheme.onPrimaryContainer
                                                }
                                            }

                                            MouseArea {
                                                id: dPauseMouse
                                                anchors.fill: parent
                                                hoverEnabled: true
                                                cursorShape: Qt.PointingHandCursor
                                                onClicked: recorderBackend.paused
                                                           ? recorderBackend.resumeRecording()
                                                           : recorderBackend.pauseRecording()
                                            }
                                        }

                                        // Stop & Save Primary Pill
                                        Rectangle {
                                            height: 54
                                            width: dSaveRow.implicitWidth + 40
                                            radius: 24
                                            color: MaterialTheme.primary
                                            opacity: dSaveMouse.containsMouse ? 0.93 : 1.0
                                            scale: dSaveMouse.pressed ? 0.97 : 1.0
                                            Behavior on scale { NumberAnimation { duration: 90 } }

                                            RowLayout {
                                                id: dSaveRow
                                                anchors.centerIn: parent
                                                spacing: 8
                                                SonaIcon {
                                                    name: "check"
                                                    size: 18
                                                    color: MaterialTheme.onPrimary
                                                }
                                                Label {
                                                    text: qsTr("Stop & save")
                                                    font.pixelSize: 14
                                                    font.weight: Font.DemiBold
                                                    color: MaterialTheme.onPrimary
                                                }
                                            }

                                            MouseArea {
                                                id: dSaveMouse
                                                anchors.fill: parent
                                                hoverEnabled: true
                                                cursorShape: Qt.PointingHandCursor
                                                onClicked: recorderBackend.stopAndSave()
                                            }
                                        }

                                        // Mark Pill
                                        Rectangle {
                                            height: 48
                                            width: dMarkRow.implicitWidth + 32
                                            radius: 24
                                            color: dMarkMouse.containsMouse ? MaterialTheme.surfaceContainerHigh : MaterialTheme.surfaceContainer
                                            scale: dMarkMouse.pressed ? 0.97 : 1.0
                                            Behavior on color { ColorAnimation { duration: 120 } }
                                            Behavior on scale { NumberAnimation { duration: 90 } }

                                            RowLayout {
                                                id: dMarkRow
                                                anchors.centerIn: parent
                                                spacing: 6
                                                SonaIcon {
                                                    name: "flag"
                                                    size: 16
                                                    color: MaterialTheme.onSurface
                                                }
                                                Label {
                                                    text: qsTr("Mark")
                                                    font.pixelSize: 13
                                                    font.weight: Font.Medium
                                                    color: MaterialTheme.onSurface
                                                }
                                            }

                                            MouseArea {
                                                id: dMarkMouse
                                                anchors.fill: parent
                                                hoverEnabled: true
                                                cursorShape: Qt.PointingHandCursor
                                                onClicked: recorderBackend.addMarker("")
                                            }
                                        }
                                    }

                                    // Mobile / Android Active Session Controls: Two Balanced Centered Rows (matches web 390px)
                                    ColumnLayout {
                                        id: mobileActiveControls
                                        visible: (recorderBackend.recording || recorderBackend.paused) && window.compactLayout
                                        anchors.horizontalCenter: parent.horizontalCenter
                                        spacing: 10

                                        RowLayout {
                                            Layout.alignment: Qt.AlignHCenter
                                            spacing: 10

                                            Rectangle {
                                                height: 48
                                                width: mDiscardRow.implicitWidth + 32
                                                radius: 24
                                                color: mDiscardMouse.pressed ? MaterialTheme.recordContainer : MaterialTheme.surfaceContainer
                                                scale: mDiscardMouse.pressed ? 0.97 : 1.0
                                                Behavior on scale { NumberAnimation { duration: 90 } }

                                                RowLayout {
                                                    id: mDiscardRow
                                                    anchors.centerIn: parent
                                                    spacing: 6
                                                    SonaIcon {
                                                        name: "trash"
                                                        size: 16
                                                        color: mDiscardMouse.pressed ? MaterialTheme.onRecordContainer : MaterialTheme.onSurfaceVariant
                                                    }
                                                    Label {
                                                        text: qsTr("Discard")
                                                        font.pixelSize: 13
                                                        font.weight: Font.Medium
                                                        color: mDiscardMouse.pressed ? MaterialTheme.onRecordContainer : MaterialTheme.onSurfaceVariant
                                                    }
                                                }

                                                MouseArea {
                                                    id: mDiscardMouse
                                                    anchors.fill: parent
                                                    onClicked: recorderBackend.discardRecording()
                                                }
                                            }

                                            Rectangle {
                                                height: 48
                                                width: mPauseRow.implicitWidth + 32
                                                radius: 24
                                                color: MaterialTheme.primaryContainer
                                                scale: mPauseMouse.pressed ? 0.97 : 1.0
                                                Behavior on scale { NumberAnimation { duration: 90 } }

                                                RowLayout {
                                                    id: mPauseRow
                                                    anchors.centerIn: parent
                                                    spacing: 6
                                                    SonaIcon {
                                                        name: recorderBackend.paused ? "play" : "pause"
                                                        size: 16
                                                        color: MaterialTheme.onPrimaryContainer
                                                    }
                                                    Label {
                                                        text: recorderBackend.paused ? qsTr("Resume") : qsTr("Pause")
                                                        font.pixelSize: 13
                                                        font.weight: Font.DemiBold
                                                        color: MaterialTheme.onPrimaryContainer
                                                    }
                                                }

                                                MouseArea {
                                                    id: mPauseMouse
                                                    anchors.fill: parent
                                                    onClicked: recorderBackend.paused
                                                               ? recorderBackend.resumeRecording()
                                                               : recorderBackend.pauseRecording()
                                                }
                                            }
                                        }

                                        RowLayout {
                                            Layout.alignment: Qt.AlignHCenter
                                            spacing: 10

                                            Rectangle {
                                                height: 54
                                                width: mSaveRow.implicitWidth + 40
                                                radius: 24
                                                color: MaterialTheme.primary
                                                scale: mSaveMouse.pressed ? 0.97 : 1.0
                                                Behavior on scale { NumberAnimation { duration: 90 } }

                                                RowLayout {
                                                    id: mSaveRow
                                                    anchors.centerIn: parent
                                                    spacing: 8
                                                    SonaIcon {
                                                        name: "check"
                                                        size: 18
                                                        color: MaterialTheme.onPrimary
                                                    }
                                                    Label {
                                                        text: qsTr("Stop & save")
                                                        font.pixelSize: 14
                                                        font.weight: Font.DemiBold
                                                        color: MaterialTheme.onPrimary
                                                    }
                                                }

                                                MouseArea {
                                                    id: mSaveMouse
                                                    anchors.fill: parent
                                                    onClicked: recorderBackend.stopAndSave()
                                                }
                                            }

                                            Rectangle {
                                                height: 48
                                                width: mMarkRow.implicitWidth + 32
                                                radius: 24
                                                color: mMarkMouse.pressed ? MaterialTheme.surfaceContainerHigh : MaterialTheme.surfaceContainer
                                                scale: mMarkMouse.pressed ? 0.97 : 1.0
                                                Behavior on scale { NumberAnimation { duration: 90 } }

                                                RowLayout {
                                                    id: mMarkRow
                                                    anchors.centerIn: parent
                                                    spacing: 6
                                                    SonaIcon {
                                                        name: "flag"
                                                        size: 16
                                                        color: MaterialTheme.onSurface
                                                    }
                                                    Label {
                                                        text: qsTr("Mark")
                                                        font.pixelSize: 13
                                                        font.weight: Font.Medium
                                                        color: MaterialTheme.onSurface
                                                    }
                                                }

                                                MouseArea {
                                                    id: mMarkMouse
                                                    anchors.fill: parent
                                                    onClicked: recorderBackend.addMarker("")
                                                }
                                            }
                                        }
                                    }
                                }

                                // Live Transcript Panel shown below buttons during recording
                                Rectangle {
                                    visible: (recorderBackend.recording || recorderBackend.paused) && whisperTranscriber.liveEnabled
                                    Layout.fillWidth: true
                                    Layout.topMargin: 4
                                    radius: 18
                                    color: MaterialTheme.surface
                                    border.color: MaterialTheme.cardBorder
                                    border.width: 1
                                    implicitHeight: liveTranscriptCol.implicitHeight + 28

                                    ColumnLayout {
                                        id: liveTranscriptCol
                                        anchors.left: parent.left
                                        anchors.right: parent.right
                                        anchors.top: parent.top
                                        anchors.margins: 14
                                        spacing: 8

                                        RowLayout {
                                            Layout.fillWidth: true
                                            spacing: 6

                                            SonaIcon {
                                                name: "shield-check"
                                                size: 14
                                                color: MaterialTheme.primary
                                            }

                                            Label {
                                                text: qsTr("Live Transcript")
                                                font.pixelSize: 12
                                                font.weight: Font.DemiBold
                                                color: MaterialTheme.onSurface
                                            }

                                            Label {
                                                text: "· " + MaterialTheme.modelDisplayName(whisperTranscriber.activeModelId)
                                                font.pixelSize: 11
                                                color: MaterialTheme.onSurfaceVariant
                                                elide: Text.ElideRight
                                                Layout.fillWidth: true
                                            }

                                            Rectangle {
                                                visible: whisperTranscriber.liveUpdating
                                                width: 7
                                                height: 7
                                                radius: 3.5
                                                color: MaterialTheme.primary

                                                SequentialAnimation on opacity {
                                                    running: whisperTranscriber.liveUpdating
                                                    loops: Animation.Infinite
                                                    NumberAnimation { from: 1.0; to: 0.25; duration: 500 }
                                                    NumberAnimation { from: 0.25; to: 1.0; duration: 500 }
                                                }
                                            }

                                            Label {
                                                text: whisperTranscriber.liveStatus.length > 0
                                                      ? whisperTranscriber.liveStatus
                                                      : (recorderBackend.paused ? qsTr("Paused") : qsTr("Listening locally…"))
                                                font.pixelSize: 11
                                                font.weight: Font.Medium
                                                color: recorderBackend.paused ? MaterialTheme.onSurfaceVariant : MaterialTheme.primary
                                            }
                                        }

                                        Flickable {
                                            id: liveTextScroll
                                            Layout.fillWidth: true
                                            Layout.preferredHeight: Math.min(136, Math.max(48, liveBodyLabel.implicitHeight + 6))
                                            clip: true
                                            contentWidth: width
                                            contentHeight: liveBodyLabel.implicitHeight
                                            boundsBehavior: Flickable.StopAtBounds

                                            Label {
                                                id: liveBodyLabel
                                                width: liveTextScroll.width
                                                wrapMode: Text.Wrap
                                                lineHeight: 1.45
                                                font.pixelSize: whisperTranscriber.liveTranscript.length > 0 ? 13 : 12
                                                color: whisperTranscriber.liveTranscript.length > 0
                                                       ? MaterialTheme.onSurface
                                                       : MaterialTheme.onSurfaceVariant
                                                text: whisperTranscriber.liveTranscript.length > 0
                                                      ? whisperTranscriber.liveTranscript
                                                      : qsTr("Listening to your voice feed locally… words appear every few seconds and a final full-audio pass will refine the text in Library when you stop.")
                                                onImplicitHeightChanged: {
                                                    if (liveTextScroll.contentHeight > liveTextScroll.height) {
                                                        liveTextScroll.contentY = liveTextScroll.contentHeight - liveTextScroll.height
                                                    }
                                                }
                                            }
                                        }
                                    }
                                }

                                // Quiet Architectural Footer Note
                                Rectangle {
                                    Layout.fillWidth: true
                                    Layout.topMargin: 8
                                    height: 1
                                    color: MaterialTheme.hairline
                                }

                                RowLayout {
                                    Layout.fillWidth: true
                                    Layout.minimumWidth: 0
                                    spacing: 8
                                    Label {
                                        text: recorderBackend.platformLabel
                                        font.pixelSize: 12
                                        color: MaterialTheme.onSurfaceVariant
                                        elide: Text.ElideRight
                                        Layout.fillWidth: true
                                        Layout.minimumWidth: 0
                                    }
                                    Label {
                                        text: qsTr("Seed: ") + MaterialTheme.seedName
                                        font.pixelSize: 12
                                        color: MaterialTheme.onSurfaceVariant
                                        elide: Text.ElideRight
                                    }
                                }
                            }
                        }
                    }

                    // Right Column (or Below on Mobile): Full Interactive Recent Recordings Cards (matches Web RecorderView)
                    ColumnLayout {
                        Layout.fillWidth: true
                        Layout.minimumWidth: 0
                        Layout.columnSpan: window.wideDesktop ? 5 : 1
                        Layout.alignment: Qt.AlignTop
                        spacing: 14

                        RowLayout {
                            Layout.fillWidth: true

                            Label {
                                text: qsTr("Recent Recordings")
                                font.pixelSize: 18
                                font.weight: Font.DemiBold
                                font.letterSpacing: -0.2
                                color: MaterialTheme.onSurface
                            }

                            Item { Layout.fillWidth: true }

                            MouseArea {
                                id: viewAllMouse
                                implicitWidth: viewAllLabel.implicitWidth + 8
                                implicitHeight: 32
                                hoverEnabled: true
                                cursorShape: Qt.PointingHandCursor
                                onClicked: window.currentTab = 1

                                Label {
                                    id: viewAllLabel
                                    anchors.centerIn: parent
                                    text: qsTr("View all") + " (" + recordingModel.totalCount + ")"
                                    font.pixelSize: 13
                                    font.weight: Font.DemiBold
                                    color: MaterialTheme.primary
                                    opacity: viewAllMouse.containsMouse ? 0.8 : 1.0
                                }
                            }
                        }

                        // Empty Recent Recordings Card
                        Rectangle {
                            visible: recordingModel.count === 0
                            Layout.fillWidth: true
                            radius: MaterialTheme.radiusLarge
                            color: MaterialTheme.surfaceContainerLow
                            border.color: MaterialTheme.cardBorder
                            border.width: 1
                            implicitHeight: 136

                            ColumnLayout {
                                anchors.centerIn: parent
                                width: parent.width - 40
                                spacing: 6

                                Label {
                                    Layout.alignment: Qt.AlignHCenter
                                    text: qsTr("No recordings yet")
                                    font.pixelSize: 15
                                    font.weight: Font.DemiBold
                                    color: MaterialTheme.onSurface
                                }
                                Label {
                                    Layout.alignment: Qt.AlignHCenter
                                    Layout.fillWidth: true
                                    horizontalAlignment: Text.AlignHCenter
                                    wrapMode: Text.Wrap
                                    text: qsTr("Press Start recording to capture your first audio clip.")
                                    font.pixelSize: 12
                                    color: MaterialTheme.onSurfaceVariant
                                }
                            }
                        }

                        // Up to 3 Recent Full Interactive Mini-Player Cards (Matches Web RecordingCard compact mode!)
                        Repeater {
                            model: recordingModel

                            delegate: Rectangle {
                                id: recentCard
                                required property int index
                                required property string filePath
                                required property string title
                                required property string formatLabel
                                required property real sizeBytes
                                required property real durationMs
                                required property int sampleRate
                                required property bool starred
                                required property var peaks

                                readonly property bool isCurrent: recorderBackend.activePlaybackPath === filePath
                                readonly property bool isItemPlaying: isCurrent && recorderBackend.playing
                                readonly property real progressRatio: (isCurrent && durationMs > 0)
                                    ? Math.max(0, Math.min(1, recorderBackend.playbackPositionMs / durationMs))
                                    : 0

                                visible: index < 3
                                Layout.fillWidth: true
                                implicitHeight: visible ? (recentCardCol.implicitHeight + 32) : 0
                                radius: MaterialTheme.radiusLarge
                                color: isCurrent
                                       ? MaterialTheme.activeCardSurface
                                       : (recentCardHover.containsMouse ? MaterialTheme.hoverCardSurface : MaterialTheme.surfaceContainerLow)
                                border.color: MaterialTheme.cardBorder
                                border.width: 1
                                Behavior on color { ColorAnimation { duration: 140 } }

                                HoverHandler {
                                    id: recentCardHover
                                }

                                ColumnLayout {
                                    id: recentCardCol
                                    anchors.left: parent.left
                                    anchors.right: parent.right
                                    anchors.top: parent.top
                                    anchors.margins: 16
                                    spacing: 12

                                    // Top Row: Play Button + Title/Meta + Star Toggle
                                    RowLayout {
                                        Layout.fillWidth: true
                                        spacing: 12

                                        Rectangle {
                                            Layout.alignment: Qt.AlignTop
                                            width: 44
                                            height: 44
                                            radius: 22
                                            color: recentCard.isCurrent
                                                   ? MaterialTheme.primary
                                                   : (rPlayMouse.containsMouse ? MaterialTheme.primary : MaterialTheme.secondaryContainer)
                                            scale: rPlayMouse.pressed ? 0.94 : 1.0
                                            Behavior on color { ColorAnimation { duration: 120 } }
                                            Behavior on scale { NumberAnimation { duration: 90 } }

                                            SonaIcon {
                                                anchors.centerIn: parent
                                                name: recentCard.isItemPlaying ? "pause" : "play"
                                                filled: true
                                                size: 17
                                                color: (recentCard.isCurrent || rPlayMouse.containsMouse)
                                                       ? MaterialTheme.onPrimary
                                                       : MaterialTheme.onSecondaryContainer
                                            }

                                            MouseArea {
                                                id: rPlayMouse
                                                anchors.fill: parent
                                                hoverEnabled: true
                                                cursorShape: Qt.PointingHandCursor
                                                onClicked: recorderBackend.togglePlayback(recentCard.filePath)
                                            }
                                        }

                                        ColumnLayout {
                                            Layout.fillWidth: true
                                            spacing: 3

                                            Label {
                                                text: recentCard.title
                                                font.pixelSize: 15
                                                font.weight: Font.DemiBold
                                                color: MaterialTheme.onSurface
                                                elide: Text.ElideRight
                                                Layout.fillWidth: true

                                                MouseArea {
                                                    anchors.fill: parent
                                                    cursorShape: Qt.PointingHandCursor
                                                    onClicked: {
                                                        recordingsPage.openDetail(recentCard.filePath)
                                                        window.currentTab = 1
                                                    }
                                                }
                                            }

                                            Label {
                                                text: MaterialTheme.formatShortDuration(recentCard.durationMs)
                                                      + " · " + recentCard.formatLabel
                                                      + " · " + (recentCard.sampleRate === 44100 ? "44.1" : Math.round(recentCard.sampleRate / 1000)) + " kHz"
                                                      + " · " + MaterialTheme.formatFileSize(recentCard.sizeBytes)
                                                font.pixelSize: 12
                                                color: MaterialTheme.onSurfaceVariant
                                                elide: Text.ElideRight
                                                Layout.fillWidth: true
                                            }
                                        }

                                        // Interactive Star Toggle Button
                                        Rectangle {
                                            Layout.alignment: Qt.AlignTop
                                            width: 38
                                            height: 38
                                            radius: 19
                                            color: rStarMouse.containsMouse ? MaterialTheme.surfaceContainerHigh : "transparent"

                                            SonaIcon {
                                                anchors.centerIn: parent
                                                name: "star"
                                                filled: recentCard.starred
                                                size: 16
                                                color: recentCard.starred ? MaterialTheme.primary : MaterialTheme.onSurfaceVariant
                                            }

                                            MouseArea {
                                                id: rStarMouse
                                                anchors.fill: parent
                                                hoverEnabled: true
                                                cursorShape: Qt.PointingHandCursor
                                                onClicked: recordingModel.toggleStar(recentCard.filePath)
                                            }
                                        }
                                    }

                                    // HiDPI Interactive Seekable Waveform Bar
                                    Item {
                                        Layout.fillWidth: true
                                        Layout.preferredHeight: 34

                                        Canvas {
                                            id: recentWave
                                            anchors.fill: parent
                                            antialiasing: true
                                            smooth: true

                                            property real ratio: recentCard.progressRatio
                                            property var barPeaks: recentCard.peaks
                                            property color playedColor: MaterialTheme.primary
                                            property color restColor: MaterialTheme.outlineVariant

                                            onAvailableChanged: if (available) requestPaint()
                                            onRatioChanged: requestPaint()
                                            onBarPeaksChanged: requestPaint()
                                            onPlayedColorChanged: requestPaint()
                                            onRestColorChanged: requestPaint()
                                            onWidthChanged: if (width > 0 && height > 0) requestPaint()
                                            onHeightChanged: if (width > 0 && height > 0) requestPaint()
                                            onVisibleChanged: if (visible) requestPaint()

                                            onPaint: {
                                                if (width <= 0 || height <= 0) return
                                                const ctx = getContext("2d")
                                                if (!ctx) return
                                                ctx.reset()
                                                ctx.clearRect(0, 0, width, height)
                                                const arr = barPeaks || []
                                                const n = arr.length
                                                if (n === 0) return
                                                const gap = 2.5
                                                const bw = Math.max(2.2, (width - (n - 1) * gap) / n)
                                                const midY = height / 2
                                                for (let i = 0; i < n; i++) {
                                                    const h = Math.max(5, arr[i] * (height - 4))
                                                    const x = i * (bw + gap)
                                                    const isPlayed = recentCard.isCurrent && (i / n) <= ratio
                                                    ctx.fillStyle = (isPlayed ? playedColor : restColor).toString()
                                                    ctx.beginPath()
                                                    ctx.roundedRect(x, midY - h / 2, bw, h, bw / 2, bw / 2)
                                                    ctx.fill()
                                                }
                                            }
                                        }

                                        MouseArea {
                                            anchors.fill: parent
                                            cursorShape: Qt.PointingHandCursor
                                            onClicked: (mouse) => {
                                                const ratio = Math.max(0, Math.min(1, mouse.x / Math.max(1, width)))
                                                if (!recentCard.isCurrent) recorderBackend.togglePlayback(recentCard.filePath)
                                                recorderBackend.seekPlayback(Math.round(ratio * recentCard.durationMs))
                                            }
                                        }
                                    }

                                    // Footer Divider + Time & Inline Actions
                                    Rectangle {
                                        Layout.fillWidth: true
                                        height: 1
                                        color: MaterialTheme.hairline
                                    }

                                    RowLayout {
                                        Layout.fillWidth: true
                                        spacing: 6

                                        Label {
                                            text: MaterialTheme.formatShortDuration(recentCard.isCurrent ? recorderBackend.playbackPositionMs : 0)
                                                  + " / " + MaterialTheme.formatShortDuration(recentCard.durationMs)
                                            font.family: "monospace"
                                            font.pixelSize: 12
                                            color: MaterialTheme.onSurfaceVariant
                                        }

                                        Item { Layout.fillWidth: true }

                                        // Details / Open Action
                                        Rectangle {
                                            visible: window.recentConfirmDeletePath !== recentCard.filePath
                                            height: 32
                                            width: rDetailRow.implicitWidth + 16
                                            radius: 16
                                            color: rDetailMouse.containsMouse ? MaterialTheme.surfaceContainerHigh : "transparent"

                                            RowLayout {
                                                id: rDetailRow
                                                anchors.centerIn: parent
                                                spacing: 5
                                                SonaIcon { name: "file-text"; size: 13; color: MaterialTheme.onSurfaceVariant }
                                                Label { text: qsTr("Details"); font.pixelSize: 12; font.weight: Font.Medium; color: MaterialTheme.onSurfaceVariant }
                                            }

                                            MouseArea {
                                                id: rDetailMouse
                                                anchors.fill: parent
                                                hoverEnabled: true
                                                cursorShape: Qt.PointingHandCursor
                                                onClicked: {
                                                    recordingsPage.openDetail(recentCard.filePath)
                                                    window.currentTab = 1
                                                }
                                            }
                                        }

                                        // Inline Delete Confirmation
                                        RowLayout {
                                            visible: window.recentConfirmDeletePath === recentCard.filePath
                                            spacing: 6

                                            Rectangle {
                                                height: 30
                                                width: rConfirmLbl.implicitWidth + 18
                                                radius: 15
                                                color: MaterialTheme.record

                                                Label {
                                                    id: rConfirmLbl
                                                    anchors.centerIn: parent
                                                    text: qsTr("Confirm")
                                                    font.pixelSize: 11
                                                    font.weight: Font.DemiBold
                                                    color: MaterialTheme.onRecord
                                                }

                                                MouseArea {
                                                    anchors.fill: parent
                                                    cursorShape: Qt.PointingHandCursor
                                                    onClicked: {
                                                        window.recentConfirmDeletePath = ""
                                                        recorderBackend.deleteRecording(recentCard.filePath)
                                                    }
                                                }
                                            }

                                            Rectangle {
                                                height: 30
                                                width: rCancelLbl.implicitWidth + 16
                                                radius: 15
                                                color: MaterialTheme.surfaceContainerHigh

                                                Label {
                                                    id: rCancelLbl
                                                    anchors.centerIn: parent
                                                    text: qsTr("Cancel")
                                                    font.pixelSize: 11
                                                    color: MaterialTheme.onSurfaceVariant
                                                }

                                                MouseArea {
                                                    anchors.fill: parent
                                                    cursorShape: Qt.PointingHandCursor
                                                    onClicked: window.recentConfirmDeletePath = ""
                                                }
                                            }
                                        }

                                        Rectangle {
                                            visible: window.recentConfirmDeletePath !== recentCard.filePath
                                            height: 32
                                            width: rDelRow.implicitWidth + 16
                                            radius: 16
                                            color: rDelMouse.containsMouse ? MaterialTheme.recordContainer : "transparent"

                                            RowLayout {
                                                id: rDelRow
                                                anchors.centerIn: parent
                                                spacing: 5
                                                SonaIcon {
                                                    name: "trash"
                                                    size: 13
                                                    color: rDelMouse.containsMouse ? MaterialTheme.onRecordContainer : MaterialTheme.onSurfaceVariant
                                                }
                                                Label {
                                                    text: qsTr("Delete")
                                                    font.pixelSize: 12
                                                    font.weight: Font.Medium
                                                    color: rDelMouse.containsMouse ? MaterialTheme.onRecordContainer : MaterialTheme.onSurfaceVariant
                                                }
                                            }

                                            MouseArea {
                                                id: rDelMouse
                                                anchors.fill: parent
                                                hoverEnabled: true
                                                cursorShape: Qt.PointingHandCursor
                                                onClicked: window.recentConfirmDeletePath = recentCard.filePath
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }

        // Destination 1: Library Page
        RecordingsPage {
            id: recordingsPage
            compactLayout: window.compactLayout
            onRequestNewRecording: window.currentTab = 0
            onRequestWhisperSetup: (filePath, title) => {
                whisperModal.openForRecording(filePath, title)
            }
        }
    }

    // Material 3 Bottom Navigation Bar for Android / Compact Portrait (matches TopBar.tsx)
    footer: Rectangle {
        visible: window.compactLayout
        implicitHeight: 68
        color: MaterialTheme.surfaceContainerLow
        Behavior on color { ColorAnimation { duration: 160 } }

        Rectangle {
            anchors.top: parent.top
            width: parent.width
            height: 1
            color: MaterialTheme.hairline
        }

        RowLayout {
            anchors.fill: parent
            spacing: 0

            Repeater {
                model: [
                    { label: qsTr("Recorder"), icon: "mic", index: 0 },
                    { label: qsTr("Library"), icon: "library", index: 1 }
                ]

                delegate: Item {
                    id: bottomTabItem
                    required property var modelData
                    readonly property bool active: window.currentTab === modelData.index
                    Layout.fillWidth: true
                    Layout.fillHeight: true

                    MouseArea {
                        anchors.fill: parent
                        onClicked: window.currentTab = bottomTabItem.modelData.index
                    }

                    ColumnLayout {
                        anchors.centerIn: parent
                        spacing: 4

                        Rectangle {
                            Layout.alignment: Qt.AlignHCenter
                            width: bottomTabItem.active ? 64 : 44
                            height: 32
                            radius: 16
                            color: bottomTabItem.active ? MaterialTheme.primaryContainer : "transparent"
                            Behavior on width { NumberAnimation { duration: 160; easing.type: Easing.OutCubic } }
                            Behavior on color { ColorAnimation { duration: 140 } }

                            SonaIcon {
                                anchors.centerIn: parent
                                name: bottomTabItem.modelData.icon
                                size: 19
                                color: bottomTabItem.active
                                       ? MaterialTheme.onPrimaryContainer
                                       : MaterialTheme.onSurfaceVariant
                            }
                        }

                        Label {
                            Layout.alignment: Qt.AlignHCenter
                            text: bottomTabItem.modelData.index === 1 && recordingModel.totalCount > 0
                                  ? (bottomTabItem.modelData.label + " (" + recordingModel.totalCount + ")")
                                  : bottomTabItem.modelData.label
                            font.pixelSize: 12
                            font.weight: bottomTabItem.active ? Font.DemiBold : Font.Medium
                            color: bottomTabItem.active
                                   ? MaterialTheme.onSurface
                                   : MaterialTheme.onSurfaceVariant
                        }
                    }
                }
            }
        }
    }

    SettingsSheet {
        id: settingsSheet
        compactLayout: window.compactLayout
        onRequestWhisperModelSwitch: whisperModal.openForSettings()
    }

    WhisperModal {
        id: whisperModal
        compactLayout: window.compactLayout
    }
}
`;

  const recordingsPageQml = `import QtQuick
import QtQuick.Controls
import QtQuick.Controls.Material
import QtQuick.Layouts
import SonaRecorder

Item {
    id: root

    property bool compactLayout: false
    property bool briefView: false
    property bool mobileSearchOpen: false
    property string detailPath: ""
    property string editingPath: ""
    property string confirmDeletePath: ""
    property string copiedPath: ""
    property string actionTargetPath: ""
    property string actionTargetTitle: ""
    property string actionTargetMeta: ""
    property bool actionTargetStarred: false

    signal requestNewRecording()
    signal requestWhisperSetup(string filePath, string title)

    function openDetail(filePath) {
        root.detailPath = filePath
        root.editingPath = ""
        root.confirmDeletePath = ""
    }

    function requestTranscribe(filePath, title) {
        if (whisperTranscriber.hasInstalledModel) {
            whisperTranscriber.transcribeFile(filePath, whisperTranscriber.activeModelId)
        } else {
            root.requestWhisperSetup(filePath, title)
        }
    }

    Timer {
        id: copiedResetTimer
        interval: 1800
        onTriggered: root.copiedPath = ""
    }

    // Main Library List Container (hidden when Detail View is active)
    Item {
        visible: root.detailPath.length === 0
        anchors.fill: parent

        ColumnLayout {
            anchors.top: parent.top
            anchors.bottom: parent.bottom
            anchors.horizontalCenter: parent.horizontalCenter
            width: Math.min(parent.width, 1140)
            anchors.topMargin: root.compactLayout ? 18 : 24
            anchors.bottomMargin: 12
            spacing: 14

            // COMPACT / ANDROID HEADER: "Library" + circular Search & 4-Square View icons
            ColumnLayout {
                visible: root.compactLayout
                Layout.fillWidth: true
                Layout.leftMargin: 16
                Layout.rightMargin: 16
                spacing: 10

                RowLayout {
                    Layout.fillWidth: true
                    spacing: 10

                    Label {
                        text: qsTr("Library")
                        font.pixelSize: 24
                        font.weight: Font.Bold
                        font.letterSpacing: -0.4
                        color: MaterialTheme.onSurface
                        Layout.fillWidth: true
                    }

                    // Circular Search Icon Button
                    Rectangle {
                        width: 44
                        height: 44
                        radius: 22
                        color: root.mobileSearchOpen ? MaterialTheme.primaryContainer : MaterialTheme.surfaceContainerLow
                        border.color: root.mobileSearchOpen ? MaterialTheme.primary : MaterialTheme.cardBorder
                        border.width: 1
                        scale: mSearchArea.pressed ? 0.94 : 1.0
                        Behavior on scale { NumberAnimation { duration: 100 } }
                        Behavior on color { ColorAnimation { duration: 140 } }

                        SonaIcon {
                            anchors.centerIn: parent
                            name: "search"
                            size: 19
                            color: root.mobileSearchOpen ? MaterialTheme.onPrimaryContainer : MaterialTheme.onSurface
                        }

                        MouseArea {
                            id: mSearchArea
                            anchors.fill: parent
                            onClicked: {
                                root.mobileSearchOpen = !root.mobileSearchOpen
                                if (!root.mobileSearchOpen) recordingModel.searchQuery = ""
                            }
                        }
                    }

                    // Circular 4-Square View Options Icon Button
                    Rectangle {
                        id: mobileViewBtn
                        width: 44
                        height: 44
                        radius: 22
                        color: viewPopup.opened ? MaterialTheme.primaryContainer : MaterialTheme.surfaceContainerLow
                        border.color: viewPopup.opened ? MaterialTheme.primary : MaterialTheme.cardBorder
                        border.width: 1
                        scale: mViewArea.pressed ? 0.94 : 1.0
                        Behavior on scale { NumberAnimation { duration: 100 } }
                        Behavior on color { ColorAnimation { duration: 140 } }

                        SonaIcon {
                            anchors.centerIn: parent
                            name: "grid"
                            size: 19
                            color: viewPopup.opened ? MaterialTheme.onPrimaryContainer : MaterialTheme.onSurface
                        }

                        MouseArea {
                            id: mViewArea
                            anchors.fill: parent
                            onClicked: viewPopup.open()
                        }
                    }
                }

                // Expandable Mobile Search Pill
                Rectangle {
                    visible: root.mobileSearchOpen
                    Layout.fillWidth: true
                    height: 44
                    radius: 22
                    color: MaterialTheme.surfaceContainerLow
                    border.color: mSearchField.activeFocus ? MaterialTheme.primary : MaterialTheme.cardBorder
                    border.width: mSearchField.activeFocus ? 1.5 : 1

                    RowLayout {
                        anchors.fill: parent
                        anchors.leftMargin: 14
                        anchors.rightMargin: 10
                        spacing: 8

                        SonaIcon {
                            name: "search"
                            size: 16
                            color: MaterialTheme.onSurfaceVariant
                        }

                        TextField {
                            id: mSearchField
                            Layout.fillWidth: true
                            placeholderText: qsTr("Search recordings")
                            text: recordingModel.searchQuery
                            onTextChanged: recordingModel.searchQuery = text
                            font.pixelSize: 14
                            color: MaterialTheme.onSurface
                            placeholderTextColor: MaterialTheme.onSurfaceVariant
                            background: Item {}
                            topPadding: 0
                            bottomPadding: 0
                        }

                        Rectangle {
                            visible: recordingModel.searchQuery.length > 0
                            width: 28
                            height: 28
                            radius: 14
                            color: MaterialTheme.surfaceContainer

                            SonaIcon {
                                anchors.centerIn: parent
                                name: "close"
                                size: 14
                                color: MaterialTheme.onSurfaceVariant
                            }

                            MouseArea {
                                anchors.fill: parent
                                onClicked: recordingModel.searchQuery = ""
                            }
                        }
                    }
                }
            }

            // DESKTOP HEADER: Title + Stats + New Recording Pill + Search/Filter/View Bar
            ColumnLayout {
                visible: !root.compactLayout
                Layout.fillWidth: true
                Layout.leftMargin: 28
                Layout.rightMargin: 28
                spacing: 18

                RowLayout {
                    Layout.fillWidth: true

                    ColumnLayout {
                        spacing: 4
                        Label {
                            text: qsTr("Library")
                            font.pixelSize: 28
                            font.weight: Font.Bold
                            font.letterSpacing: -0.5
                            color: MaterialTheme.onSurface
                        }
                        Label {
                            text: recordingModel.totalCount
                                  + (recordingModel.totalCount === 1 ? " file · " : " files · ")
                                  + MaterialTheme.formatShortDuration(recordingModel.totalDurationMs) + " total · "
                                  + MaterialTheme.formatFileSize(recordingModel.totalSizeBytes)
                            font.pixelSize: 13
                            color: MaterialTheme.onSurfaceVariant
                        }
                    }

                    Item { Layout.fillWidth: true }

                    Rectangle {
                        height: 44
                        width: newRecRow.implicitWidth + 32
                        radius: 22
                        color: MaterialTheme.primaryContainer
                        border.color: newRecArea.containsMouse ? MaterialTheme.primary : "transparent"
                        border.width: 1
                        scale: newRecArea.pressed ? 0.97 : 1.0
                        Behavior on scale { NumberAnimation { duration: 100 } }
                        Behavior on color { ColorAnimation { duration: 140 } }

                        RowLayout {
                            id: newRecRow
                            anchors.centerIn: parent
                            spacing: 8
                            SonaIcon {
                                name: "mic"
                                size: 16
                                color: MaterialTheme.onPrimaryContainer
                            }
                            Label {
                                text: qsTr("New recording")
                                font.pixelSize: 13
                                font.weight: Font.DemiBold
                                color: MaterialTheme.onPrimaryContainer
                            }
                        }

                        MouseArea {
                            id: newRecArea
                            anchors.fill: parent
                            hoverEnabled: true
                            cursorShape: Qt.PointingHandCursor
                            onClicked: root.requestNewRecording()
                        }
                    }
                }

                // Desktop Search + Filter Segmented Pills + View Button
                RowLayout {
                    Layout.fillWidth: true
                    spacing: 12

                    Rectangle {
                        Layout.fillWidth: true
                        Layout.maximumWidth: 420
                        height: 44
                        radius: 22
                        color: MaterialTheme.surfaceContainerLow
                        border.color: dSearchField.activeFocus ? MaterialTheme.primary : MaterialTheme.cardBorder
                        border.width: dSearchField.activeFocus ? 1.5 : 1

                        RowLayout {
                            anchors.fill: parent
                            anchors.leftMargin: 14
                            anchors.rightMargin: 10
                            spacing: 8

                            SonaIcon {
                                name: "search"
                                size: 16
                                color: MaterialTheme.onSurfaceVariant
                            }

                            TextField {
                                id: dSearchField
                                Layout.fillWidth: true
                                placeholderText: qsTr("Search by title, format, or transcript")
                                text: recordingModel.searchQuery
                                onTextChanged: recordingModel.searchQuery = text
                                font.pixelSize: 14
                                color: MaterialTheme.onSurface
                                placeholderTextColor: MaterialTheme.onSurfaceVariant
                                background: Item {}
                                topPadding: 0
                                bottomPadding: 0
                            }

                            Rectangle {
                                visible: recordingModel.searchQuery.length > 0
                                width: 28
                                height: 28
                                radius: 14
                                color: MaterialTheme.surfaceContainer
                                SonaIcon {
                                    anchors.centerIn: parent
                                    name: "close"
                                    size: 14
                                    color: MaterialTheme.onSurfaceVariant
                                }
                                MouseArea {
                                    anchors.fill: parent
                                    cursorShape: Qt.PointingHandCursor
                                    onClicked: recordingModel.searchQuery = ""
                                }
                            }
                        }
                    }

                    Item { Layout.fillWidth: true }

                    // Segmented Filter Pill Strip (All / Starred)
                    Rectangle {
                        height: 42
                        radius: 21
                        color: MaterialTheme.surfaceContainer
                        border.color: MaterialTheme.cardBorder
                        border.width: 1
                        implicitWidth: filterRow.implicitWidth + 8

                        RowLayout {
                            id: filterRow
                            anchors.centerIn: parent
                            spacing: 4

                            Repeater {
                                model: [
                                    { id: "all", label: qsTr("All") },
                                    { id: "starred", label: qsTr("Starred") }
                                ]
                                delegate: Rectangle {
                                    id: fPill
                                    required property var modelData
                                    readonly property bool active: recordingModel.filterMode === modelData.id
                                    height: 34
                                    width: fLbl.implicitWidth + 26
                                    radius: 17
                                    color: active ? MaterialTheme.surfaceElevated : (fArea.containsMouse ? MaterialTheme.surfaceContainerHigh : "transparent")
                                    Behavior on color { ColorAnimation { duration: 140 } }

                                    Label {
                                        id: fLbl
                                        anchors.centerIn: parent
                                        text: fPill.modelData.label
                                        font.pixelSize: 12
                                        font.weight: Font.DemiBold
                                        color: fPill.active ? MaterialTheme.onSurface : MaterialTheme.onSurfaceVariant
                                    }

                                    MouseArea {
                                        id: fArea
                                        anchors.fill: parent
                                        hoverEnabled: true
                                        cursorShape: Qt.PointingHandCursor
                                        onClicked: recordingModel.filterMode = fPill.modelData.id
                                    }
                                }
                            }
                        }
                    }

                    // Desktop View Dropdown Pill
                    Rectangle {
                        id: desktopViewBtn
                        height: 42
                        width: deskViewRow.implicitWidth + 28
                        radius: 21
                        color: viewPopup.opened
                               ? MaterialTheme.primaryContainer
                               : (dViewArea.containsMouse ? MaterialTheme.hoverCardSurface : MaterialTheme.surfaceContainerLow)
                        border.color: viewPopup.opened ? MaterialTheme.primary : MaterialTheme.cardBorder
                        border.width: 1
                        Behavior on color { ColorAnimation { duration: 140 } }

                        RowLayout {
                            id: deskViewRow
                            anchors.centerIn: parent
                            spacing: 7
                            SonaIcon {
                                name: "grid"
                                size: 16
                                color: viewPopup.opened ? MaterialTheme.onPrimaryContainer : MaterialTheme.onSurface
                            }
                            Label {
                                text: qsTr("View")
                                font.pixelSize: 13
                                font.weight: Font.DemiBold
                                color: viewPopup.opened ? MaterialTheme.onPrimaryContainer : MaterialTheme.onSurface
                            }
                        }

                        MouseArea {
                            id: dViewArea
                            anchors.fill: parent
                            hoverEnabled: true
                            cursorShape: Qt.PointingHandCursor
                            onClicked: viewPopup.open()
                        }
                    }
                }
            }

            // Brief Mode Hint
            Label {
                visible: root.briefView && recordingModel.count > 0
                Layout.fillWidth: true
                Layout.leftMargin: root.compactLayout ? 16 : 28
                Layout.rightMargin: root.compactLayout ? 16 : 28
                wrapMode: Text.Wrap
                text: qsTr("Tap a recording for details & transcription · Long press for actions.")
                font.pixelSize: 12
                color: MaterialTheme.onSurfaceVariant
            }

            // Empty Library / Empty Search State
            Rectangle {
                visible: recordingModel.count === 0
                Layout.fillWidth: true
                Layout.leftMargin: root.compactLayout ? 16 : 28
                Layout.rightMargin: root.compactLayout ? 16 : 28
                radius: MaterialTheme.radiusLarge
                color: MaterialTheme.surfaceContainerLow
                border.color: MaterialTheme.cardBorder
                border.width: 1
                implicitHeight: emptyCol.implicitHeight + 60

                ColumnLayout {
                    id: emptyCol
                    anchors.centerIn: parent
                    width: parent.width - 48
                    spacing: 8

                    Label {
                        Layout.alignment: Qt.AlignHCenter
                        text: recordingModel.totalCount === 0
                              ? qsTr("No recordings saved yet")
                              : qsTr("No recordings match your search")
                        font.pixelSize: 16
                        font.weight: Font.DemiBold
                        color: MaterialTheme.onSurface
                    }

                    Label {
                        Layout.alignment: Qt.AlignHCenter
                        Layout.fillWidth: true
                        horizontalAlignment: Text.AlignHCenter
                        wrapMode: Text.Wrap
                        text: recordingModel.totalCount === 0
                              ? qsTr("Capture your first clip from the Recorder tab.")
                              : qsTr("Try clearing your search query or switching the filter to All.")
                        font.pixelSize: 13
                        color: MaterialTheme.onSurfaceVariant
                    }

                    Rectangle {
                        visible: recordingModel.totalCount > 0
                        Layout.alignment: Qt.AlignHCenter
                        Layout.topMargin: 8
                        height: 40
                        width: resetLbl.implicitWidth + 36
                        radius: 20
                        color: MaterialTheme.primary
                        scale: resetArea.pressed ? 0.96 : 1.0
                        Behavior on scale { NumberAnimation { duration: 100 } }

                        Label {
                            id: resetLbl
                            anchors.centerIn: parent
                            text: qsTr("Reset filters")
                            font.pixelSize: 12
                            font.weight: Font.DemiBold
                            color: MaterialTheme.onPrimary
                        }

                        MouseArea {
                            id: resetArea
                            anchors.fill: parent
                            cursorShape: Qt.PointingHandCursor
                            onClicked: {
                                recordingModel.searchQuery = ""
                                recordingModel.filterMode = "all"
                            }
                        }
                    }
                }
            }

            // Recordings ListView (Brief & Expanded Views)
            ListView {
                visible: recordingModel.count > 0
                Layout.fillWidth: true
                Layout.fillHeight: true
                Layout.leftMargin: root.compactLayout ? 16 : 28
                Layout.rightMargin: root.compactLayout ? 16 : 28
                clip: true
                spacing: root.briefView ? 10 : 14
                bottomMargin: 24
                model: recordingModel

                delegate: Rectangle {
                    id: card
                    required property string filePath
                    required property string title
                    required property string formatLabel
                    required property real sizeBytes
                    required property real durationMs
                    required property int sampleRate
                    required property string modifiedText
                    required property bool starred
                    required property var peaks

                    readonly property bool isCurrent: recorderBackend.activePlaybackPath === filePath
                    readonly property bool isItemPlaying: isCurrent && recorderBackend.playing
                    readonly property bool isItemTranscribing: whisperTranscriber.busy && whisperTranscriber.transcribingPath === filePath
                    readonly property string clipTranscript: whisperTranscriber.transcriptRevision >= 0 ? whisperTranscriber.transcriptFor(filePath) : ""
                    readonly property string clipModelId: whisperTranscriber.transcriptRevision >= 0 ? whisperTranscriber.transcriptModelFor(filePath) : ""
                    readonly property real progressRatio: (isCurrent && durationMs > 0)
                        ? Math.max(0, Math.min(1, recorderBackend.playbackPositionMs / durationMs))
                        : 0

                    HoverHandler { id: cardHover }

                    width: ListView.view.width
                    implicitHeight: root.briefView ? (briefRowLayout.implicitHeight + 28) : (expandedCol.implicitHeight + 36)
                    radius: root.briefView ? MaterialTheme.radiusMedium : MaterialTheme.radiusLarge
                    color: isCurrent
                           ? MaterialTheme.activeCardSurface
                           : (cardHover.hovered ? MaterialTheme.hoverCardSurface : MaterialTheme.surfaceContainerLow)
                    border.color: isCurrent ? MaterialTheme.primary : MaterialTheme.cardBorder
                    border.width: 1
                    Behavior on color { ColorAnimation { duration: 150 } }
                    Behavior on border.color { ColorAnimation { duration: 150 } }

                    // ==========================================
                    // BRIEF VIEW LAYOUT (matches BriefRecordingRow.tsx)
                    // ==========================================
                    MouseArea {
                        visible: root.briefView
                        anchors.fill: parent
                        acceptedButtons: Qt.LeftButton | Qt.RightButton
                        cursorShape: Qt.PointingHandCursor
                        onClicked: (mouse) => {
                            if (mouse.button === Qt.RightButton) {
                                root.actionTargetPath = card.filePath
                                root.actionTargetTitle = card.title
                                root.actionTargetMeta = MaterialTheme.formatShortDuration(card.durationMs) + " · " + card.formatLabel
                                root.actionTargetStarred = card.starred
                                briefActionSheet.open()
                            } else {
                                root.openDetail(card.filePath)
                            }
                        }
                        onPressAndHold: {
                            root.actionTargetPath = card.filePath
                            root.actionTargetTitle = card.title
                            root.actionTargetMeta = MaterialTheme.formatShortDuration(card.durationMs) + " · " + card.formatLabel
                            root.actionTargetStarred = card.starred
                            briefActionSheet.open()
                        }
                    }

                    RowLayout {
                        id: briefRowLayout
                        visible: root.briefView
                        anchors.left: parent.left
                        anchors.right: parent.right
                        anchors.verticalCenter: parent.verticalCenter
                        anchors.leftMargin: 14
                        anchors.rightMargin: 14
                        spacing: 12

                        Rectangle {
                            width: 44
                            height: 44
                            radius: 22
                            color: card.isCurrent ? MaterialTheme.primary : MaterialTheme.secondaryContainer
                            scale: briefPlayArea.pressed ? 0.93 : 1.0
                            Behavior on scale { NumberAnimation { duration: 100 } }
                            Behavior on color { ColorAnimation { duration: 140 } }

                            SonaIcon {
                                anchors.centerIn: parent
                                name: card.isItemPlaying ? "pause" : "play"
                                filled: true
                                size: 17
                                color: card.isCurrent ? MaterialTheme.onPrimary : MaterialTheme.onSecondaryContainer
                            }

                            MouseArea {
                                id: briefPlayArea
                                anchors.fill: parent
                                cursorShape: Qt.PointingHandCursor
                                onClicked: recorderBackend.togglePlayback(card.filePath)
                            }
                        }

                        ColumnLayout {
                            Layout.fillWidth: true
                            spacing: 4

                            RowLayout {
                                Layout.fillWidth: true
                                spacing: 6

                                Label {
                                    text: card.title
                                    font.pixelSize: 15
                                    font.weight: Font.DemiBold
                                    color: MaterialTheme.onSurface
                                    elide: Text.ElideRight
                                    Layout.fillWidth: true
                                }

                                SonaIcon {
                                    visible: card.starred
                                    name: "star"
                                    filled: true
                                    size: 14
                                    color: MaterialTheme.primary
                                }

                                Label {
                                    text: MaterialTheme.formatShortDuration(card.durationMs)
                                    font.family: "monospace"
                                    font.pixelSize: 12
                                    font.weight: Font.Medium
                                    color: MaterialTheme.onSurfaceVariant
                                }
                            }

                            Flow {
                                Layout.fillWidth: true
                                spacing: 6

                                Label {
                                    text: card.formatLabel + " · " + card.modifiedText
                                    font.pixelSize: 12
                                    color: MaterialTheme.onSurfaceVariant
                                }

                                Label {
                                    visible: card.clipTranscript.length > 0 || card.isItemTranscribing
                                    text: "·"
                                    font.pixelSize: 12
                                    color: MaterialTheme.onSurfaceVariant
                                }

                                RowLayout {
                                    visible: card.clipTranscript.length > 0 || card.isItemTranscribing
                                    spacing: 4
                                    SonaIcon {
                                        name: "file-text"
                                        size: 12
                                        color: MaterialTheme.primary
                                    }
                                    Label {
                                        text: card.isItemTranscribing ? qsTr("Refining…") : qsTr("Transcript")
                                        font.pixelSize: 12
                                        font.weight: Font.Medium
                                        color: MaterialTheme.primary
                                    }
                                }
                            }
                        }

                        SonaIcon {
                            name: "chevron-right"
                            size: 16
                            color: MaterialTheme.onSurfaceVariant
                        }
                    }

                    // ==========================================
                    // EXPANDED VIEW LAYOUT (matches RecordingCard.tsx)
                    // ==========================================
                    ColumnLayout {
                        id: expandedCol
                        visible: !root.briefView
                        anchors.left: parent.left
                        anchors.right: parent.right
                        anchors.top: parent.top
                        anchors.margins: 18
                        spacing: 12

                        // Top Row: Play button + Title/Meta (or Inline Rename) + Star button
                        RowLayout {
                            Layout.fillWidth: true
                            spacing: 12

                            Rectangle {
                                Layout.alignment: Qt.AlignTop
                                width: 44
                                height: 44
                                radius: 22
                                color: card.isCurrent ? MaterialTheme.primary : MaterialTheme.secondaryContainer
                                scale: expPlayArea.pressed ? 0.93 : 1.0
                                Behavior on scale { NumberAnimation { duration: 100 } }
                                Behavior on color { ColorAnimation { duration: 140 } }

                                SonaIcon {
                                    anchors.centerIn: parent
                                    name: card.isItemPlaying ? "pause" : "play"
                                    filled: true
                                    size: 17
                                    color: card.isCurrent ? MaterialTheme.onPrimary : MaterialTheme.onSecondaryContainer
                                }

                                MouseArea {
                                    id: expPlayArea
                                    anchors.fill: parent
                                    cursorShape: Qt.PointingHandCursor
                                    onClicked: recorderBackend.togglePlayback(card.filePath)
                                }
                            }

                            ColumnLayout {
                                Layout.fillWidth: true
                                spacing: 3

                                // Material 3 Tonal Inline Rename Editor (zero stock Qt TextField chrome)
                                RowLayout {
                                    visible: root.editingPath === card.filePath
                                    Layout.fillWidth: true
                                    spacing: 6

                                    Rectangle {
                                        Layout.fillWidth: true
                                        height: 38
                                        radius: 14
                                        color: MaterialTheme.surface
                                        border.color: MaterialTheme.primary
                                        border.width: 1.5

                                        TextField {
                                            id: inlineRenameField
                                            anchors.fill: parent
                                            anchors.leftMargin: 12
                                            anchors.rightMargin: 12
                                            text: card.title
                                            font.pixelSize: 14
                                            color: MaterialTheme.onSurface
                                            background: Item {}
                                            topPadding: 0
                                            bottomPadding: 0
                                            verticalAlignment: Text.AlignVCenter
                                            onAccepted: {
                                                recorderBackend.renameRecording(card.filePath, text)
                                                root.editingPath = ""
                                            }
                                        }
                                    }

                                    Rectangle {
                                        width: 36
                                        height: 36
                                        radius: 18
                                        color: MaterialTheme.primary
                                        SonaIcon {
                                            anchors.centerIn: parent
                                            name: "check"
                                            size: 15
                                            color: MaterialTheme.onPrimary
                                        }
                                        MouseArea {
                                            anchors.fill: parent
                                            cursorShape: Qt.PointingHandCursor
                                            onClicked: {
                                                recorderBackend.renameRecording(card.filePath, inlineRenameField.text)
                                                root.editingPath = ""
                                            }
                                        }
                                    }

                                    Rectangle {
                                        width: 36
                                        height: 36
                                        radius: 18
                                        color: MaterialTheme.surfaceContainer
                                        SonaIcon {
                                            anchors.centerIn: parent
                                            name: "close"
                                            size: 15
                                            color: MaterialTheme.onSurfaceVariant
                                        }
                                        MouseArea {
                                            anchors.fill: parent
                                            cursorShape: Qt.PointingHandCursor
                                            onClicked: root.editingPath = ""
                                        }
                                    }
                                }

                                // Normal Title + Metadata
                                Label {
                                    visible: root.editingPath !== card.filePath
                                    Layout.fillWidth: true
                                    text: card.title
                                    elide: Text.ElideRight
                                    font.pixelSize: 16
                                    font.weight: Font.DemiBold
                                    color: MaterialTheme.onSurface
                                }

                                Label {
                                    visible: root.editingPath !== card.filePath
                                    Layout.fillWidth: true
                                    elide: Text.ElideRight
                                    text: MaterialTheme.formatShortDuration(card.durationMs)
                                          + " · " + card.formatLabel
                                          + " · " + (card.sampleRate === 44100 ? "44.1" : Math.round(card.sampleRate / 1000)) + " kHz"
                                          + " · " + MaterialTheme.formatFileSize(card.sizeBytes)
                                          + " · " + card.modifiedText
                                    font.pixelSize: 12
                                    color: MaterialTheme.onSurfaceVariant
                                }
                            }

                            // Star Button
                            Rectangle {
                                visible: root.editingPath !== card.filePath
                                Layout.alignment: Qt.AlignTop
                                width: 38
                                height: 38
                                radius: 19
                                color: starBtnArea.containsMouse ? MaterialTheme.surfaceContainerHigh : "transparent"

                                SonaIcon {
                                    anchors.centerIn: parent
                                    name: "star"
                                    filled: card.starred
                                    size: 17
                                    color: card.starred ? MaterialTheme.primary : MaterialTheme.onSurfaceVariant
                                }

                                MouseArea {
                                    id: starBtnArea
                                    anchors.fill: parent
                                    hoverEnabled: true
                                    cursorShape: Qt.PointingHandCursor
                                    onClicked: recordingModel.toggleStar(card.filePath)
                                }
                            }
                        }

                        // HiDPI Interactive Seekable Waveform Bar
                        Item {
                            Layout.fillWidth: true
                            Layout.preferredHeight: 42

                            Canvas {
                                id: cardWave
                                anchors.fill: parent
                                antialiasing: true
                                smooth: true

                                property real ratio: card.progressRatio
                                property var barPeaks: card.peaks
                                property color playedColor: MaterialTheme.primary
                                property color restColor: MaterialTheme.outlineVariant

                                onAvailableChanged: if (available) requestPaint()
                                onRatioChanged: requestPaint()
                                onBarPeaksChanged: requestPaint()
                                onPlayedColorChanged: requestPaint()
                                onRestColorChanged: requestPaint()
                                onWidthChanged: if (width > 0 && height > 0) requestPaint()
                                onHeightChanged: if (width > 0 && height > 0) requestPaint()
                                onVisibleChanged: if (visible) requestPaint()

                                onPaint: {
                                    if (width <= 0 || height <= 0) return
                                    const ctx = getContext("2d")
                                    if (!ctx) return
                                    ctx.reset()
                                    ctx.clearRect(0, 0, width, height)
                                    const arr = barPeaks || []
                                    const n = arr.length
                                    if (n === 0) return
                                    const gap = 2.5
                                    const bw = Math.max(2.2, (width - (n - 1) * gap) / n)
                                    const midY = height / 2
                                    for (let i = 0; i < n; i++) {
                                        const h = Math.max(5, arr[i] * (height - 4))
                                        const x = i * (bw + gap)
                                        const isPlayed = card.isCurrent && (i / n) <= ratio
                                        ctx.fillStyle = (isPlayed ? playedColor : restColor).toString()
                                        ctx.beginPath()
                                        ctx.roundedRect(x, midY - h / 2, bw, h, bw / 2, bw / 2)
                                        ctx.fill()
                                    }
                                }
                            }

                            MouseArea {
                                anchors.fill: parent
                                cursorShape: Qt.PointingHandCursor
                                onClicked: (mouse) => {
                                    const ratio = Math.max(0, Math.min(1, mouse.x / Math.max(1, width)))
                                    if (!card.isCurrent) recorderBackend.togglePlayback(card.filePath)
                                    recorderBackend.seekPlayback(Math.round(ratio * card.durationMs))
                                }
                            }
                        }

                        // Small Transcribe Pill Right Below Waveform
                        Flow {
                            Layout.fillWidth: true
                            spacing: 8

                            Rectangle {
                                height: 32
                                width: transRow.implicitWidth + 24
                                radius: 16
                                color: MaterialTheme.primaryContainer
                                opacity: whisperTranscriber.busy && !card.isItemTranscribing ? 0.55 : 1.0
                                scale: transBtnArea.pressed ? 0.96 : 1.0
                                Behavior on scale { NumberAnimation { duration: 100 } }

                                RowLayout {
                                    id: transRow
                                    anchors.centerIn: parent
                                    spacing: 6
                                    SonaIcon {
                                        name: "file-text"
                                        size: 14
                                        color: MaterialTheme.onPrimaryContainer
                                    }
                                    Label {
                                        text: card.isItemTranscribing
                                              ? (whisperTranscriber.downloading
                                                 ? qsTr("Downloading model… ") + whisperTranscriber.downloadProgress + "%"
                                                 : (card.clipTranscript.length > 0
                                                    ? qsTr("Refining transcript…")
                                                    : qsTr("Transcribing locally…")))
                                              : (card.clipTranscript.length > 0 ? qsTr("Re-transcribe") : qsTr("Transcribe"))
                                        font.pixelSize: 12
                                        font.weight: Font.DemiBold
                                        color: MaterialTheme.onPrimaryContainer
                                    }
                                }

                                MouseArea {
                                    id: transBtnArea
                                    anchors.fill: parent
                                    enabled: !whisperTranscriber.busy
                                    cursorShape: Qt.PointingHandCursor
                                    onClicked: root.requestTranscribe(card.filePath, card.title)
                                }
                            }

                            Rectangle {
                                visible: card.clipTranscript.length > 0 || whisperTranscriber.hasInstalledModel
                                height: 32
                                width: modelSwitchLbl.implicitWidth + 20
                                radius: 16
                                color: modelSwitchArea.containsMouse ? MaterialTheme.surfaceContainerHigh : "transparent"

                                Label {
                                    id: modelSwitchLbl
                                    anchors.centerIn: parent
                                    text: qsTr("Change model")
                                    font.pixelSize: 12
                                    font.weight: Font.Medium
                                    color: MaterialTheme.onSurfaceVariant
                                }

                                MouseArea {
                                    id: modelSwitchArea
                                    anchors.fill: parent
                                    hoverEnabled: true
                                    enabled: !whisperTranscriber.busy
                                    cursorShape: Qt.PointingHandCursor
                                    onClicked: root.requestWhisperSetup(card.filePath, card.title)
                                }
                            }
                        }

                        // Footer Hairline + Time / Speed + Rename / Delete Actions
                        Rectangle {
                            Layout.fillWidth: true
                            height: 1
                            color: MaterialTheme.hairline
                        }

                        RowLayout {
                            Layout.fillWidth: true
                            spacing: 6

                            Label {
                                text: MaterialTheme.formatShortDuration(card.isCurrent ? recorderBackend.playbackPositionMs : 0)
                                      + " / " + MaterialTheme.formatShortDuration(card.durationMs)
                                font.family: "monospace"
                                font.pixelSize: 12
                                color: MaterialTheme.onSurfaceVariant
                            }

                            // Clickable Playback Rate Pill (1x / 1.5x / 2x)
                            Rectangle {
                                visible: card.isCurrent
                                height: 26
                                width: rateLbl.implicitWidth + 14
                                radius: 10
                                color: MaterialTheme.surfaceContainerHigh

                                Label {
                                    id: rateLbl
                                    anchors.centerIn: parent
                                    text: recorderBackend.playbackRate + "x"
                                    font.pixelSize: 11
                                    font.weight: Font.DemiBold
                                    color: MaterialTheme.primary
                                }

                                MouseArea {
                                    anchors.fill: parent
                                    cursorShape: Qt.PointingHandCursor
                                    onClicked: recorderBackend.cyclePlaybackRate()
                                }
                            }

                            Item { Layout.fillWidth: true }

                            // Rename Action
                            Rectangle {
                                visible: root.editingPath !== card.filePath
                                height: 34
                                width: renameActRow.implicitWidth + 18
                                radius: 17
                                color: renameActArea.containsMouse ? MaterialTheme.surfaceContainerHigh : "transparent"

                                RowLayout {
                                    id: renameActRow
                                    anchors.centerIn: parent
                                    spacing: 5
                                    SonaIcon { name: "pencil"; size: 13; color: MaterialTheme.onSurfaceVariant }
                                    Label { text: qsTr("Rename"); font.pixelSize: 12; font.weight: Font.Medium; color: MaterialTheme.onSurfaceVariant }
                                }

                                MouseArea {
                                    id: renameActArea
                                    anchors.fill: parent
                                    hoverEnabled: true
                                    cursorShape: Qt.PointingHandCursor
                                    onClicked: {
                                        root.confirmDeletePath = ""
                                        inlineRenameField.text = card.title
                                        root.editingPath = card.filePath
                                        inlineRenameField.forceActiveFocus()
                                    }
                                }
                            }

                            // Delete Action (with inline Confirm / Cancel)
                            RowLayout {
                                visible: root.confirmDeletePath === card.filePath
                                spacing: 6

                                Rectangle {
                                    height: 34
                                    width: confirmDelLbl.implicitWidth + 22
                                    radius: 17
                                    color: MaterialTheme.record

                                    Label {
                                        id: confirmDelLbl
                                        anchors.centerIn: parent
                                        text: qsTr("Confirm")
                                        font.pixelSize: 12
                                        font.weight: Font.DemiBold
                                        color: MaterialTheme.onRecord
                                    }

                                    MouseArea {
                                        anchors.fill: parent
                                        cursorShape: Qt.PointingHandCursor
                                        onClicked: {
                                            root.confirmDeletePath = ""
                                            recorderBackend.deleteRecording(card.filePath)
                                        }
                                    }
                                }

                                Rectangle {
                                    height: 34
                                    width: cancelDelLbl.implicitWidth + 16
                                    radius: 17
                                    color: MaterialTheme.surfaceContainerHigh

                                    Label {
                                        id: cancelDelLbl
                                        anchors.centerIn: parent
                                        text: qsTr("Cancel")
                                        font.pixelSize: 12
                                        color: MaterialTheme.onSurfaceVariant
                                    }

                                    MouseArea {
                                        anchors.fill: parent
                                        cursorShape: Qt.PointingHandCursor
                                        onClicked: root.confirmDeletePath = ""
                                    }
                                }
                            }

                            Rectangle {
                                visible: root.confirmDeletePath !== card.filePath
                                height: 34
                                width: delActRow.implicitWidth + 18
                                radius: 17
                                color: delActArea.containsMouse ? MaterialTheme.recordContainer : "transparent"

                                RowLayout {
                                    id: delActRow
                                    anchors.centerIn: parent
                                    spacing: 5
                                    SonaIcon {
                                        name: "trash"
                                        size: 13
                                        color: delActArea.containsMouse ? MaterialTheme.onRecordContainer : MaterialTheme.onSurfaceVariant
                                    }
                                    Label {
                                        text: qsTr("Delete")
                                        font.pixelSize: 12
                                        font.weight: Font.Medium
                                        color: delActArea.containsMouse ? MaterialTheme.onRecordContainer : MaterialTheme.onSurfaceVariant
                                    }
                                }

                                MouseArea {
                                    id: delActArea
                                    anchors.fill: parent
                                    hoverEnabled: true
                                    cursorShape: Qt.PointingHandCursor
                                    onClicked: root.confirmDeletePath = card.filePath
                                }
                            }
                        }

                        // Completed Local Whisper Transcript Box at Bottom
                        Rectangle {
                            visible: card.clipTranscript.length > 0
                            Layout.fillWidth: true
                            radius: 16
                            color: MaterialTheme.surface
                            border.color: MaterialTheme.cardBorder
                            border.width: 1
                            implicitHeight: transcriptCol.implicitHeight + 26

                            ColumnLayout {
                                id: transcriptCol
                                anchors.fill: parent
                                anchors.margins: 13
                                spacing: 8

                                RowLayout {
                                    Layout.fillWidth: true
                                    spacing: 6

                                    SonaIcon {
                                        name: "shield-check"
                                        size: 14
                                        color: MaterialTheme.primary
                                    }

                                    Label {
                                        text: card.isItemTranscribing
                                              ? qsTr("Final pass: refining transcript…")
                                              : qsTr("Transcript · ") + MaterialTheme.modelDisplayName(card.clipModelId) + qsTr(" (On-device)")
                                        font.pixelSize: 11
                                        font.weight: Font.DemiBold
                                        color: card.isItemTranscribing ? MaterialTheme.primary : MaterialTheme.onSurfaceVariant
                                        Layout.fillWidth: true
                                        elide: Text.ElideRight
                                    }

                                    Rectangle {
                                        height: 28
                                        width: copyRow.implicitWidth + 18
                                        radius: 14
                                        color: copyArea.containsMouse ? MaterialTheme.surfaceContainer : MaterialTheme.surfaceContainerLow
                                        border.color: MaterialTheme.cardBorder
                                        border.width: 1

                                        RowLayout {
                                            id: copyRow
                                            anchors.centerIn: parent
                                            spacing: 4
                                            SonaIcon {
                                                name: root.copiedPath === card.filePath ? "check" : "copy"
                                                size: 12
                                                color: root.copiedPath === card.filePath ? MaterialTheme.primary : MaterialTheme.onSurface
                                            }
                                            Label {
                                                text: root.copiedPath === card.filePath ? qsTr("Copied") : qsTr("Copy")
                                                font.pixelSize: 11
                                                font.weight: Font.DemiBold
                                                color: MaterialTheme.onSurface
                                            }
                                        }

                                        MouseArea {
                                            id: copyArea
                                            anchors.fill: parent
                                            hoverEnabled: true
                                            cursorShape: Qt.PointingHandCursor
                                            onClicked: {
                                                recorderBackend.copyToClipboard(card.clipTranscript)
                                                root.copiedPath = card.filePath
                                                copiedResetTimer.restart()
                                            }
                                        }
                                    }
                                }

                                Label {
                                    Layout.fillWidth: true
                                    wrapMode: Text.Wrap
                                    font.pixelSize: 13
                                    lineHeight: 1.4
                                    color: MaterialTheme.onSurface
                                    text: card.clipTranscript
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    // ==========================================
    // RECORDING DETAIL PAGE (matches RecordingDetailView.tsx)
    // ==========================================
    Flickable {
        id: detailFlick
        visible: root.detailPath.length > 0
        anchors.fill: parent
        clip: true
        contentWidth: width
        contentHeight: detailPageCol.implicitHeight + 48
        boundsBehavior: Flickable.StopAtBounds

        readonly property var entry: root.detailPath.length > 0 && recordingModel.count >= 0
            ? recordingModel.entryByPath(root.detailPath)
            : ({})
        readonly property string dTitle: entry.title || ""
        readonly property string dFormat: entry.formatLabel || "WAV"
        readonly property real dSize: entry.sizeBytes || 0
        readonly property real dDuration: entry.durationMs || 0
        readonly property int dRate: entry.sampleRate || 48000
        readonly property string dModified: entry.modifiedText || ""
        readonly property bool dStarred: Boolean(entry.starred)
        readonly property var dPeaks: entry.peaks || []
        readonly property bool dIsCurrent: recorderBackend.activePlaybackPath === root.detailPath
        readonly property bool dIsPlaying: dIsCurrent && recorderBackend.playing
        readonly property bool dIsTranscribing: whisperTranscriber.busy && whisperTranscriber.transcribingPath === root.detailPath
        readonly property string dTranscript: whisperTranscriber.transcriptRevision >= 0 ? whisperTranscriber.transcriptFor(root.detailPath) : ""
        readonly property string dModelId: whisperTranscriber.transcriptRevision >= 0 ? whisperTranscriber.transcriptModelFor(root.detailPath) : ""
        readonly property real dProgressRatio: (dIsCurrent && dDuration > 0)
            ? Math.max(0, Math.min(1, recorderBackend.playbackPositionMs / dDuration))
            : 0

        ColumnLayout {
            id: detailPageCol
            anchors.top: parent.top
            anchors.horizontalCenter: parent.horizontalCenter
            anchors.topMargin: root.compactLayout ? 18 : 24
            width: Math.min(parent.width - (root.compactLayout ? 32 : 56), 860)
            spacing: 16

            // Top Bar: Back to Library Pill + Star Button
            RowLayout {
                Layout.fillWidth: true

                Rectangle {
                    height: 44
                    width: backRow.implicitWidth + 28
                    radius: 22
                    color: backBtnArea.containsMouse ? MaterialTheme.hoverCardSurface : MaterialTheme.surfaceContainerLow
                    border.color: MaterialTheme.cardBorder
                    border.width: 1
                    scale: backBtnArea.pressed ? 0.96 : 1.0
                    Behavior on scale { NumberAnimation { duration: 100 } }

                    RowLayout {
                        id: backRow
                        anchors.centerIn: parent
                        spacing: 8
                        SonaIcon { name: "arrow-left"; size: 16; color: MaterialTheme.onSurface }
                        Label {
                            text: qsTr("Library")
                            font.pixelSize: 14
                            font.weight: Font.DemiBold
                            color: MaterialTheme.onSurface
                        }
                    }

                    MouseArea {
                        id: backBtnArea
                        anchors.fill: parent
                        hoverEnabled: true
                        cursorShape: Qt.PointingHandCursor
                        onClicked: {
                            root.detailPath = ""
                            root.editingPath = ""
                            root.confirmDeletePath = ""
                        }
                    }
                }

                Item { Layout.fillWidth: true }

                Rectangle {
                    width: 44
                    height: 44
                    radius: 22
                    color: detailFlick.dStarred ? MaterialTheme.primaryContainer : MaterialTheme.surfaceContainerLow
                    border.color: detailFlick.dStarred ? MaterialTheme.primary : MaterialTheme.cardBorder
                    border.width: 1
                    scale: detStarArea.pressed ? 0.94 : 1.0
                    Behavior on scale { NumberAnimation { duration: 100 } }

                    SonaIcon {
                        anchors.centerIn: parent
                        name: "star"
                        filled: detailFlick.dStarred
                        size: 19
                        color: detailFlick.dStarred ? MaterialTheme.onPrimaryContainer : MaterialTheme.onSurfaceVariant
                    }

                    MouseArea {
                        id: detStarArea
                        anchors.fill: parent
                        cursorShape: Qt.PointingHandCursor
                        onClicked: recordingModel.toggleStar(root.detailPath)
                    }
                }
            }

            // Main Expanded Player Card
            Rectangle {
                Layout.fillWidth: true
                radius: MaterialTheme.radiusExtraLarge
                color: MaterialTheme.surfaceContainerLow
                border.color: MaterialTheme.cardBorder
                border.width: 1
                implicitHeight: detailPlayerCol.implicitHeight + 44

                ColumnLayout {
                    id: detailPlayerCol
                    anchors.fill: parent
                    anchors.margins: 22
                    spacing: 16

                    RowLayout {
                        Layout.fillWidth: true
                        spacing: 14

                        Rectangle {
                            width: 52
                            height: 52
                            radius: 26
                            color: detailFlick.dIsCurrent ? MaterialTheme.primary : MaterialTheme.primaryContainer
                            scale: detPlayArea.pressed ? 0.93 : 1.0
                            Behavior on scale { NumberAnimation { duration: 100 } }

                            SonaIcon {
                                anchors.centerIn: parent
                                name: detailFlick.dIsPlaying ? "pause" : "play"
                                filled: true
                                size: 22
                                color: detailFlick.dIsCurrent ? MaterialTheme.onPrimary : MaterialTheme.onPrimaryContainer
                            }

                            MouseArea {
                                id: detPlayArea
                                anchors.fill: parent
                                cursorShape: Qt.PointingHandCursor
                                onClicked: recorderBackend.togglePlayback(root.detailPath)
                            }
                        }

                        ColumnLayout {
                            Layout.fillWidth: true
                            spacing: 4

                            Label {
                                Layout.fillWidth: true
                                wrapMode: Text.Wrap
                                text: detailFlick.dTitle
                                font.pixelSize: root.compactLayout ? 20 : 22
                                font.weight: Font.Bold
                                font.letterSpacing: -0.3
                                color: MaterialTheme.onSurface
                            }

                            Label {
                                text: detailFlick.dModified + " · " + (recorderBackend.isAndroid ? "Android" : "Debian")
                                font.pixelSize: 13
                                color: MaterialTheme.onSurfaceVariant
                            }
                        }
                    }

                    // Tall HiDPI Full-Width Seekable Waveform
                    Rectangle {
                        Layout.fillWidth: true
                        Layout.preferredHeight: 60
                        radius: 16
                        color: MaterialTheme.surface
                        border.color: MaterialTheme.cardBorder
                        border.width: 1

                        Canvas {
                            id: detailWave
                            anchors.fill: parent
                            anchors.margins: 10
                            antialiasing: true
                            smooth: true

                            property real ratio: detailFlick.dProgressRatio
                            property var barPeaks: detailFlick.dPeaks
                            property color playedColor: MaterialTheme.primary
                            property color restColor: MaterialTheme.outlineVariant

                            onAvailableChanged: if (available) requestPaint()
                            onRatioChanged: requestPaint()
                            onBarPeaksChanged: requestPaint()
                            onPlayedColorChanged: requestPaint()
                            onRestColorChanged: requestPaint()
                            onWidthChanged: if (width > 0 && height > 0) requestPaint()
                            onHeightChanged: if (width > 0 && height > 0) requestPaint()
                            onVisibleChanged: if (visible) requestPaint()

                            onPaint: {
                                if (width <= 0 || height <= 0) return
                                const ctx = getContext("2d")
                                if (!ctx) return
                                ctx.reset()
                                ctx.clearRect(0, 0, width, height)
                                const arr = barPeaks || []
                                const n = arr.length
                                if (n === 0) return
                                const gap = 3
                                const bw = Math.max(2.2, (width - (n - 1) * gap) / n)
                                const midY = height / 2
                                for (let i = 0; i < n; i++) {
                                    const h = Math.max(6, arr[i] * (height - 4))
                                    const x = i * (bw + gap)
                                    const isPlayed = detailFlick.dIsCurrent && (i / n) <= ratio
                                    ctx.fillStyle = (isPlayed ? playedColor : restColor).toString()
                                    ctx.beginPath()
                                    ctx.roundedRect(x, midY - h / 2, bw, h, bw / 2, bw / 2)
                                    ctx.fill()
                                }
                            }
                        }

                        MouseArea {
                            anchors.fill: parent
                            cursorShape: Qt.PointingHandCursor
                            onClicked: (mouse) => {
                                const ratio = Math.max(0, Math.min(1, mouse.x / Math.max(1, width)))
                                if (!detailFlick.dIsCurrent) recorderBackend.togglePlayback(root.detailPath)
                                recorderBackend.seekPlayback(Math.round(ratio * detailFlick.dDuration))
                            }
                        }
                    }

                    // Time + Speed Row
                    RowLayout {
                        Layout.fillWidth: true

                        Label {
                            text: MaterialTheme.formatShortDuration(detailFlick.dIsCurrent ? recorderBackend.playbackPositionMs : 0)
                                  + " / " + MaterialTheme.formatShortDuration(detailFlick.dDuration)
                            font.family: "monospace"
                            font.pixelSize: 12
                            color: MaterialTheme.onSurfaceVariant
                        }

                        Item { Layout.fillWidth: true }

                        Rectangle {
                            height: 28
                            width: detailSpeedLbl.implicitWidth + 20
                            radius: 14
                            color: MaterialTheme.surfaceContainer

                            Label {
                                id: detailSpeedLbl
                                anchors.centerIn: parent
                                text: recorderBackend.playbackRate + "x speed"
                                font.pixelSize: 12
                                font.weight: Font.DemiBold
                                color: MaterialTheme.primary
                            }

                            MouseArea {
                                anchors.fill: parent
                                cursorShape: Qt.PointingHandCursor
                                onClicked: recorderBackend.cyclePlaybackRate()
                            }
                        }
                    }

                    // Transcribe + Model Selector + Delete Row
                    Flow {
                        Layout.fillWidth: true
                        spacing: 8

                        Rectangle {
                            height: 38
                            width: detTransRow.implicitWidth + 28
                            radius: 19
                            color: MaterialTheme.primaryContainer
                            scale: detTransArea.pressed ? 0.96 : 1.0
                            Behavior on scale { NumberAnimation { duration: 100 } }

                            RowLayout {
                                id: detTransRow
                                anchors.centerIn: parent
                                spacing: 6
                                SonaIcon { name: "file-text"; size: 15; color: MaterialTheme.onPrimaryContainer }
                                Label {
                                    text: detailFlick.dIsTranscribing
                                          ? (whisperTranscriber.downloading
                                             ? qsTr("Downloading… ") + whisperTranscriber.downloadProgress + "%"
                                             : (detailFlick.dTranscript.length > 0
                                                ? qsTr("Refining transcript…")
                                                : qsTr("Transcribing locally…")))
                                          : (detailFlick.dTranscript.length > 0 ? qsTr("Re-transcribe") : qsTr("Transcribe"))
                                    font.pixelSize: 12
                                    font.weight: Font.DemiBold
                                    color: MaterialTheme.onPrimaryContainer
                                }
                            }

                            MouseArea {
                                id: detTransArea
                                anchors.fill: parent
                                enabled: !whisperTranscriber.busy
                                cursorShape: Qt.PointingHandCursor
                                onClicked: root.requestTranscribe(root.detailPath, detailFlick.dTitle)
                            }
                        }

                        Rectangle {
                            height: 38
                            width: detModelLbl.implicitWidth + 24
                            radius: 19
                            color: detModelArea.containsMouse ? MaterialTheme.surfaceContainerHigh : MaterialTheme.surfaceContainer

                            Label {
                                id: detModelLbl
                                anchors.centerIn: parent
                                text: whisperTranscriber.hasInstalledModel
                                      ? qsTr("Model: ") + MaterialTheme.modelDisplayName(whisperTranscriber.activeModelId)
                                      : qsTr("Whisper models")
                                font.pixelSize: 12
                                font.weight: Font.Medium
                                color: MaterialTheme.onSurfaceVariant
                            }

                            MouseArea {
                                id: detModelArea
                                anchors.fill: parent
                                hoverEnabled: true
                                enabled: !whisperTranscriber.busy
                                cursorShape: Qt.PointingHandCursor
                                onClicked: root.requestWhisperSetup(root.detailPath, detailFlick.dTitle)
                            }
                        }

                        Rectangle {
                            height: 38
                            width: detDelRow.implicitWidth + 22
                            radius: 19
                            color: MaterialTheme.recordContainer
                            scale: detDelArea.pressed ? 0.96 : 1.0
                            Behavior on scale { NumberAnimation { duration: 100 } }

                            RowLayout {
                                id: detDelRow
                                anchors.centerIn: parent
                                spacing: 5
                                SonaIcon { name: "trash"; size: 14; color: MaterialTheme.onRecordContainer }
                                Label {
                                    text: qsTr("Delete")
                                    font.pixelSize: 12
                                    font.weight: Font.DemiBold
                                    color: MaterialTheme.onRecordContainer
                                }
                            }

                            MouseArea {
                                id: detDelArea
                                anchors.fill: parent
                                cursorShape: Qt.PointingHandCursor
                                onClicked: {
                                    const target = root.detailPath
                                    root.detailPath = ""
                                    recorderBackend.deleteRecording(target)
                                }
                            }
                        }
                    }
                }
            }

            // Recording Details Metadata Card
            Rectangle {
                Layout.fillWidth: true
                radius: MaterialTheme.radiusExtraLarge
                color: MaterialTheme.surfaceContainerLow
                border.color: MaterialTheme.cardBorder
                border.width: 1
                implicitHeight: metaCardCol.implicitHeight + 44

                ColumnLayout {
                    id: metaCardCol
                    anchors.fill: parent
                    anchors.margins: 22
                    spacing: 14

                    Label {
                        text: qsTr("Recording Details")
                        font.pixelSize: 14
                        font.weight: Font.DemiBold
                        color: MaterialTheme.onSurface
                    }

                    GridLayout {
                        Layout.fillWidth: true
                        columns: root.compactLayout ? 2 : 3
                        columnSpacing: 16
                        rowSpacing: 14

                        Repeater {
                            model: [
                                { k: qsTr("Audio Format"), v: detailFlick.dFormat },
                                { k: qsTr("Sample Rate"), v: (detailFlick.dRate === 44100 ? "44.1" : Math.round(detailFlick.dRate / 1000)) + " kHz · Mono" },
                                { k: qsTr("File Size"), v: MaterialTheme.formatFileSize(detailFlick.dSize) },
                                { k: qsTr("Duration"), v: MaterialTheme.formatShortDuration(detailFlick.dDuration) },
                                { k: qsTr("Platform"), v: recorderBackend.isAndroid ? "Android (AAudio)" : "Debian (PipeWire)" },
                                { k: qsTr("Storage"), v: recorderBackend.storageShortPath }
                            ]

                            delegate: ColumnLayout {
                                required property var modelData
                                Layout.fillWidth: true
                                spacing: 2

                                Label {
                                    text: modelData.k
                                    font.pixelSize: 11
                                    color: MaterialTheme.onSurfaceVariant
                                }
                                Label {
                                    text: modelData.v
                                    font.pixelSize: 13
                                    font.weight: Font.DemiBold
                                    color: MaterialTheme.onSurface
                                    elide: Text.ElideRight
                                    Layout.fillWidth: true
                                }
                            }
                        }
                    }
                }
            }

            // Transcript Panel at Bottom
            Rectangle {
                visible: detailFlick.dTranscript.length > 0
                Layout.fillWidth: true
                radius: MaterialTheme.radiusExtraLarge
                color: MaterialTheme.surfaceContainerLow
                border.color: MaterialTheme.cardBorder
                border.width: 1
                implicitHeight: detTransCardCol.implicitHeight + 44

                ColumnLayout {
                    id: detTransCardCol
                    anchors.fill: parent
                    anchors.margins: 22
                    spacing: 12

                    RowLayout {
                        Layout.fillWidth: true

                        ColumnLayout {
                            Layout.fillWidth: true
                            spacing: 2
                            Label {
                                text: qsTr("Transcript")
                                font.pixelSize: 16
                                font.weight: Font.DemiBold
                                color: MaterialTheme.onSurface
                            }
                            RowLayout {
                                spacing: 5
                                SonaIcon { name: "shield-check"; size: 13; color: MaterialTheme.primary }
                                Label {
                                    text: detailFlick.dIsTranscribing
                                          ? qsTr("Final pass: refining transcript locally…")
                                          : MaterialTheme.modelDisplayName(detailFlick.dModelId) + qsTr(" · On-device whisper.cpp")
                                    font.pixelSize: 12
                                    color: detailFlick.dIsTranscribing ? MaterialTheme.primary : MaterialTheme.onSurfaceVariant
                                }
                            }
                        }

                        Rectangle {
                            height: 36
                            width: detCopyRow.implicitWidth + 24
                            radius: 18
                            color: detCopyArea.containsMouse ? MaterialTheme.surfaceContainerHigh : MaterialTheme.surfaceContainer

                            RowLayout {
                                id: detCopyRow
                                anchors.centerIn: parent
                                spacing: 6
                                SonaIcon {
                                    name: root.copiedPath === root.detailPath ? "check" : "copy"
                                    size: 14
                                    color: root.copiedPath === root.detailPath ? MaterialTheme.primary : MaterialTheme.onSurface
                                }
                                Label {
                                    text: root.copiedPath === root.detailPath ? qsTr("Copied") : qsTr("Copy")
                                    font.pixelSize: 12
                                    font.weight: Font.DemiBold
                                    color: MaterialTheme.onSurface
                                }
                            }

                            MouseArea {
                                id: detCopyArea
                                anchors.fill: parent
                                hoverEnabled: true
                                cursorShape: Qt.PointingHandCursor
                                onClicked: {
                                    recorderBackend.copyToClipboard(detailFlick.dTranscript)
                                    root.copiedPath = root.detailPath
                                    copiedResetTimer.restart()
                                }
                            }
                        }
                    }

                    Rectangle {
                        Layout.fillWidth: true
                        radius: 16
                        color: MaterialTheme.surface
                        border.color: MaterialTheme.cardBorder
                        border.width: 1
                        implicitHeight: detTransBody.implicitHeight + 28

                        Label {
                            id: detTransBody
                            anchors.fill: parent
                            anchors.margins: 14
                            wrapMode: Text.Wrap
                            font.pixelSize: 14
                            lineHeight: 1.45
                            color: MaterialTheme.onSurface
                            text: detailFlick.dTranscript
                        }
                    }
                }
            }
        }
    }

    // ==========================================
    // SORT & VIEW POPOVER (matches web renderViewDropdown)
    // ==========================================
    Popup {
        id: viewPopup
        modal: true
        dim: false
        closePolicy: Popup.CloseOnEscape | Popup.CloseOnPressOutside
        x: Math.max(16, root.width - width - (root.compactLayout ? 16 : 28))
        y: root.compactLayout ? 68 : 138
        width: 268
        padding: 12

        background: Item {
            Rectangle {
                anchors.fill: parent
                anchors.topMargin: 6
                anchors.leftMargin: -4
                anchors.rightMargin: -4
                anchors.bottomMargin: -8
                radius: MaterialTheme.radiusLarge + 2
                color: MaterialTheme.shadowSoft
            }
            Rectangle {
                anchors.fill: parent
                radius: MaterialTheme.radiusLarge
                color: MaterialTheme.surfaceElevated
                border.color: MaterialTheme.cardBorder
                border.width: 1
            }
        }

        contentItem: ColumnLayout {
            spacing: 8

            Label {
                text: qsTr("Sort by")
                font.pixelSize: 12
                font.weight: Font.DemiBold
                color: MaterialTheme.onSurfaceVariant
                leftPadding: 8
            }

            Repeater {
                model: [
                    { id: "newest", label: qsTr("Newest first") },
                    { id: "longest", label: qsTr("Longest first") },
                    { id: "name", label: qsTr("Name (A–Z)") }
                ]

                delegate: Rectangle {
                    id: sortOpt
                    required property var modelData
                    readonly property bool active: recordingModel.sortMode === modelData.id
                    Layout.fillWidth: true
                    height: 40
                    radius: 16
                    color: active ? MaterialTheme.primaryContainer : (sortArea.containsMouse ? MaterialTheme.surfaceContainer : "transparent")
                    Behavior on color { ColorAnimation { duration: 120 } }

                    RowLayout {
                        anchors.fill: parent
                        anchors.leftMargin: 12
                        anchors.rightMargin: 12
                        Label {
                            text: sortOpt.modelData.label
                            font.pixelSize: 13
                            font.weight: sortOpt.active ? Font.DemiBold : Font.Normal
                            color: sortOpt.active ? MaterialTheme.onPrimaryContainer : MaterialTheme.onSurface
                            Layout.fillWidth: true
                        }
                        SonaIcon {
                            visible: sortOpt.active
                            name: "check"
                            size: 15
                            color: MaterialTheme.onPrimaryContainer
                        }
                    }

                    MouseArea {
                        id: sortArea
                        anchors.fill: parent
                        hoverEnabled: true
                        cursorShape: Qt.PointingHandCursor
                        onClicked: recordingModel.sortMode = sortOpt.modelData.id
                    }
                }
            }

            Rectangle {
                Layout.fillWidth: true
                height: 1
                color: MaterialTheme.hairline
            }

            Label {
                text: qsTr("View")
                font.pixelSize: 12
                font.weight: Font.DemiBold
                color: MaterialTheme.onSurfaceVariant
                leftPadding: 8
            }

            GridLayout {
                Layout.fillWidth: true
                columns: 2
                columnSpacing: 8

                Rectangle {
                    Layout.fillWidth: true
                    height: 54
                    radius: 16
                    color: root.briefView ? MaterialTheme.primary : MaterialTheme.surfaceContainerLow
                    border.color: root.briefView ? MaterialTheme.primary : MaterialTheme.cardBorder
                    border.width: 1

                    ColumnLayout {
                        anchors.centerIn: parent
                        spacing: 4
                        SonaIcon {
                            Layout.alignment: Qt.AlignHCenter
                            name: "rows-brief"
                            size: 16
                            color: root.briefView ? MaterialTheme.onPrimary : MaterialTheme.onSurface
                        }
                        Label {
                            Layout.alignment: Qt.AlignHCenter
                            text: qsTr("Brief view")
                            font.pixelSize: 11
                            font.weight: Font.DemiBold
                            color: root.briefView ? MaterialTheme.onPrimary : MaterialTheme.onSurface
                        }
                    }

                    MouseArea {
                        anchors.fill: parent
                        cursorShape: Qt.PointingHandCursor
                        onClicked: {
                            root.briefView = true
                            viewPopup.close()
                        }
                    }
                }

                Rectangle {
                    Layout.fillWidth: true
                    height: 54
                    radius: 16
                    color: !root.briefView ? MaterialTheme.primary : MaterialTheme.surfaceContainerLow
                    border.color: !root.briefView ? MaterialTheme.primary : MaterialTheme.cardBorder
                    border.width: 1

                    ColumnLayout {
                        anchors.centerIn: parent
                        spacing: 4
                        SonaIcon {
                            Layout.alignment: Qt.AlignHCenter
                            name: "rows-expanded"
                            size: 16
                            color: !root.briefView ? MaterialTheme.onPrimary : MaterialTheme.onSurface
                        }
                        Label {
                            Layout.alignment: Qt.AlignHCenter
                            text: qsTr("Expanded view")
                            font.pixelSize: 11
                            font.weight: Font.DemiBold
                            color: !root.briefView ? MaterialTheme.onPrimary : MaterialTheme.onSurface
                        }
                    }

                    MouseArea {
                        anchors.fill: parent
                        cursorShape: Qt.PointingHandCursor
                        onClicked: {
                            root.briefView = false
                            viewPopup.close()
                        }
                    }
                }
            }
        }
    }

    // ==========================================
    // BRIEF LONG-PRESS ACTION SHEET (matches BriefRecordingRow.tsx)
    // ==========================================
    Popup {
        id: briefActionSheet
        modal: true
        closePolicy: Popup.CloseOnEscape | Popup.CloseOnPressOutside
        width: root.compactLayout ? root.width : Math.min(root.width - 32, 380)
        x: (root.width - width) / 2
        y: root.compactLayout ? (root.height - height) : ((root.height - height) / 2)
        padding: 20

        Overlay.modal: Rectangle { color: "#66000000" }

        background: Item {
            Rectangle {
                visible: !root.compactLayout
                anchors.fill: parent
                anchors.topMargin: 8
                anchors.leftMargin: -4
                anchors.rightMargin: -4
                anchors.bottomMargin: -10
                radius: MaterialTheme.radiusExtraLarge + 2
                color: MaterialTheme.shadowSoft
            }
            Rectangle {
                anchors.fill: parent
                radius: MaterialTheme.radiusExtraLarge
                color: MaterialTheme.surfaceElevated
                border.color: MaterialTheme.cardBorder
                border.width: root.compactLayout ? 0 : 1
            }
        }

        contentItem: ColumnLayout {
            spacing: 8

            Rectangle {
                visible: root.compactLayout
                Layout.alignment: Qt.AlignHCenter
                Layout.bottomMargin: 6
                width: 40
                height: 4
                radius: 2
                color: MaterialTheme.outlineVariant
            }

            Label {
                text: root.actionTargetTitle
                font.pixelSize: 16
                font.weight: Font.DemiBold
                color: MaterialTheme.onSurface
                elide: Text.ElideRight
                Layout.fillWidth: true
                leftPadding: 6
            }

            Label {
                text: root.actionTargetMeta
                font.pixelSize: 12
                color: MaterialTheme.onSurfaceVariant
                leftPadding: 6
                Layout.bottomMargin: 6
            }

            Rectangle {
                Layout.fillWidth: true
                height: 46
                radius: 16
                color: actDetailArea.containsMouse ? MaterialTheme.surfaceContainer : "transparent"
                RowLayout {
                    anchors.fill: parent
                    anchors.leftMargin: 12
                    spacing: 12
                    SonaIcon { name: "file-text"; size: 17; color: MaterialTheme.onSurfaceVariant }
                    Label { text: qsTr("Open details & transcribe"); font.pixelSize: 14; font.weight: Font.Medium; color: MaterialTheme.onSurface }
                }
                MouseArea {
                    id: actDetailArea
                    anchors.fill: parent
                    hoverEnabled: true
                    cursorShape: Qt.PointingHandCursor
                    onClicked: {
                        briefActionSheet.close()
                        root.openDetail(root.actionTargetPath)
                    }
                }
            }

            Rectangle {
                Layout.fillWidth: true
                height: 46
                radius: 16
                color: actStarArea.containsMouse ? MaterialTheme.surfaceContainer : "transparent"
                RowLayout {
                    anchors.fill: parent
                    anchors.leftMargin: 12
                    spacing: 12
                    SonaIcon { name: "star"; filled: root.actionTargetStarred; size: 17; color: MaterialTheme.primary }
                    Label {
                        text: root.actionTargetStarred ? qsTr("Remove star") : qsTr("Star recording")
                        font.pixelSize: 14
                        font.weight: Font.Medium
                        color: MaterialTheme.onSurface
                    }
                }
                MouseArea {
                    id: actStarArea
                    anchors.fill: parent
                    hoverEnabled: true
                    cursorShape: Qt.PointingHandCursor
                    onClicked: {
                        recordingModel.toggleStar(root.actionTargetPath)
                        briefActionSheet.close()
                    }
                }
            }

            Rectangle {
                Layout.fillWidth: true
                height: 46
                radius: 16
                color: actDelArea.containsMouse ? MaterialTheme.recordContainer : "transparent"
                RowLayout {
                    anchors.fill: parent
                    anchors.leftMargin: 12
                    spacing: 12
                    SonaIcon { name: "trash"; size: 17; color: MaterialTheme.record }
                    Label { text: qsTr("Delete"); font.pixelSize: 14; font.weight: Font.DemiBold; color: MaterialTheme.record }
                }
                MouseArea {
                    id: actDelArea
                    anchors.fill: parent
                    hoverEnabled: true
                    cursorShape: Qt.PointingHandCursor
                    onClicked: {
                        briefActionSheet.close()
                        recorderBackend.deleteRecording(root.actionTargetPath)
                    }
                }
            }

            Rectangle {
                Layout.fillWidth: true
                height: 1
                color: MaterialTheme.hairline
                Layout.topMargin: 4
            }

            Rectangle {
                Layout.fillWidth: true
                height: 44
                radius: 22
                color: actCancelArea.containsMouse ? MaterialTheme.surfaceContainer : "transparent"
                Label {
                    anchors.centerIn: parent
                    text: qsTr("Cancel")
                    font.pixelSize: 14
                    font.weight: Font.Medium
                    color: MaterialTheme.onSurfaceVariant
                }
                MouseArea {
                    id: actCancelArea
                    anchors.fill: parent
                    hoverEnabled: true
                    cursorShape: Qt.PointingHandCursor
                    onClicked: briefActionSheet.close()
                }
            }
        }
    }
}
`;

  const settingsSheetQml = `import QtQuick
import QtQuick.Controls
import QtQuick.Controls.Material
import QtQuick.Layouts
import SonaRecorder

Popup {
    id: root
    property bool compactLayout: false
    property string activeTab: "audio" // "audio" | "appearance" | "about"
    property string aboutSubpage: ""   // "" | "storage" | "about-app" | "license"

    signal requestWhisperModelSwitch()

    readonly property real overlayW: parent ? parent.width : 420
    readonly property real overlayH: parent ? parent.height : 720

    modal: true
    closePolicy: Popup.CloseOnEscape | Popup.CloseOnPressOutside
    parent: Overlay.overlay
    width: compactLayout ? overlayW : Math.min(overlayW - 32, 520)
    height: Math.min(overlayH * 0.88, sheetContent.implicitHeight + 52)
    x: (overlayW - width) / 2
    y: compactLayout ? (overlayH - height) : ((overlayH - height) / 2)
    padding: 0

    onClosed: root.aboutSubpage = ""

    Overlay.modal: Rectangle { color: "#66000000" }

    background: Item {
        Rectangle {
            visible: !root.compactLayout
            anchors.fill: parent
            anchors.topMargin: 10
            anchors.leftMargin: -5
            anchors.rightMargin: -5
            anchors.bottomMargin: -12
            radius: MaterialTheme.radiusExtraLarge + 4
            color: MaterialTheme.shadowSoft
        }
        Rectangle {
            anchors.fill: parent
            radius: MaterialTheme.radiusExtraLarge
            color: MaterialTheme.surface
            border.color: MaterialTheme.cardBorder
            border.width: root.compactLayout ? 0 : 1
        }
    }

    Flickable {
        anchors.fill: parent
        anchors.margins: 24
        clip: true
        contentWidth: width
        contentHeight: sheetContent.implicitHeight
        boundsBehavior: Flickable.StopAtBounds

        ColumnLayout {
            id: sheetContent
            width: parent.width
            spacing: 18

            // Mobile bottom-sheet grab handle
            Rectangle {
                visible: root.compactLayout
                Layout.alignment: Qt.AlignHCenter
                width: 40
                height: 4
                radius: 2
                color: MaterialTheme.outlineVariant
            }

            // Header
            RowLayout {
                Layout.fillWidth: true
                spacing: 12

                ColumnLayout {
                    Layout.fillWidth: true
                    spacing: 3
                    Label {
                        text: qsTr("Recorder Settings")
                        font.pixelSize: 22
                        font.weight: Font.Bold
                        font.letterSpacing: -0.35
                        color: MaterialTheme.onSurface
                    }
                    Label {
                        text: qsTr("Customize audio format, theme, storage, and license details")
                        font.pixelSize: 13
                        color: MaterialTheme.onSurfaceVariant
                        wrapMode: Text.Wrap
                        Layout.fillWidth: true
                    }
                }

                Rectangle {
                    Layout.alignment: Qt.AlignTop
                    width: 40
                    height: 40
                    radius: 20
                    color: closeArea.containsMouse ? MaterialTheme.surfaceContainer : "transparent"
                    scale: closeArea.pressed ? 0.93 : 1.0
                    Behavior on scale { NumberAnimation { duration: 100 } }

                    SonaIcon {
                        anchors.centerIn: parent
                        name: "close"
                        size: 19
                        color: MaterialTheme.onSurfaceVariant
                    }

                    MouseArea {
                        id: closeArea
                        anchors.fill: parent
                        hoverEnabled: true
                        cursorShape: Qt.PointingHandCursor
                        onClicked: root.close()
                    }
                }
            }

            // Material 3 Rounded Pill Tab Strip (Audio | Appearance | About)
            Rectangle {
                Layout.fillWidth: true
                height: 48
                radius: 24
                color: MaterialTheme.surfaceContainerLow
                border.color: MaterialTheme.cardBorder
                border.width: 1

                RowLayout {
                    anchors.fill: parent
                    anchors.margins: 4
                    spacing: 4

                    Repeater {
                        model: [
                            { id: "audio", label: qsTr("Audio") },
                            { id: "appearance", label: qsTr("Appearance") },
                            { id: "about", label: qsTr("About") }
                        ]

                        delegate: Rectangle {
                            id: tabPill
                            required property var modelData
                            readonly property bool selected: root.activeTab === modelData.id
                            Layout.fillWidth: true
                            Layout.fillHeight: true
                            radius: 20
                            color: selected
                                   ? MaterialTheme.primaryContainer
                                   : (tabArea.containsMouse ? MaterialTheme.surfaceContainer : "transparent")
                            Behavior on color { ColorAnimation { duration: 140 } }

                            Label {
                                anchors.centerIn: parent
                                text: tabPill.modelData.label
                                font.pixelSize: 14
                                font.weight: tabPill.selected ? Font.DemiBold : Font.Medium
                                color: tabPill.selected ? MaterialTheme.onPrimaryContainer : MaterialTheme.onSurfaceVariant
                            }

                            MouseArea {
                                id: tabArea
                                anchors.fill: parent
                                hoverEnabled: true
                                cursorShape: Qt.PointingHandCursor
                                onClicked: {
                                    root.activeTab = tabPill.modelData.id
                                    root.aboutSubpage = ""
                                }
                            }
                        }
                    }
                }
            }

            // ========================
            // TAB 1: AUDIO
            // ========================
            ColumnLayout {
                visible: root.activeTab === "audio"
                Layout.fillWidth: true
                spacing: 16

                ColumnLayout {
                    Layout.fillWidth: true
                    spacing: 8
                    Label {
                        text: qsTr("Audio Format")
                        font.pixelSize: 14
                        font.weight: Font.DemiBold
                        color: MaterialTheme.onSurface
                    }

                    Repeater {
                        model: [
                            { id: "wav", label: "WAV (16-bit PCM)", desc: qsTr("Uncompressed studio audio · direct on-device Whisper support") },
                            { id: "opus", label: "OGG Opus", desc: qsTr("Compact voice recording · great for long meetings") },
                            { id: "m4a", label: "M4A (AAC)", desc: qsTr("Broad mobile & desktop compatibility") }
                        ]

                        delegate: Rectangle {
                            id: fmtCard
                            required property var modelData
                            readonly property bool active: recorderBackend.formatId === modelData.id
                            Layout.fillWidth: true
                            implicitHeight: fmtRow.implicitHeight + 22
                            radius: 18
                            color: active
                                   ? MaterialTheme.activeCardSurface
                                   : (fmtArea.containsMouse ? MaterialTheme.hoverCardSurface : MaterialTheme.surfaceContainerLow)
                            border.color: active ? MaterialTheme.primary : MaterialTheme.cardBorder
                            border.width: active ? 1.5 : 1
                            Behavior on color { ColorAnimation { duration: 140 } }

                            RowLayout {
                                id: fmtRow
                                anchors.fill: parent
                                anchors.margins: 12
                                spacing: 12

                                ColumnLayout {
                                    Layout.fillWidth: true
                                    spacing: 2
                                    Label {
                                        text: fmtCard.modelData.label
                                        font.pixelSize: 14
                                        font.weight: Font.DemiBold
                                        color: MaterialTheme.onSurface
                                    }
                                    Label {
                                        text: fmtCard.modelData.desc
                                        font.pixelSize: 12
                                        color: MaterialTheme.onSurfaceVariant
                                        wrapMode: Text.Wrap
                                        Layout.fillWidth: true
                                    }
                                }

                                Rectangle {
                                    width: 22
                                    height: 22
                                    radius: 11
                                    color: fmtCard.active ? MaterialTheme.primary : "transparent"
                                    border.color: fmtCard.active ? MaterialTheme.primary : MaterialTheme.outline
                                    border.width: 2

                                    SonaIcon {
                                        visible: fmtCard.active
                                        anchors.centerIn: parent
                                        name: "check"
                                        size: 12
                                        color: MaterialTheme.onPrimary
                                    }
                                }
                            }

                            MouseArea {
                                id: fmtArea
                                anchors.fill: parent
                                hoverEnabled: true
                                cursorShape: Qt.PointingHandCursor
                                onClicked: recorderBackend.formatId = fmtCard.modelData.id
                            }
                        }
                    }
                }

                ColumnLayout {
                    Layout.fillWidth: true
                    spacing: 8
                    Label {
                        text: qsTr("Sample Rate")
                        font.pixelSize: 14
                        font.weight: Font.DemiBold
                        color: MaterialTheme.onSurface
                    }

                    GridLayout {
                        Layout.fillWidth: true
                        columns: 3
                        columnSpacing: 8

                        Repeater {
                            model: [
                                { rate: 16000, label: "16 kHz" },
                                { rate: 44100, label: "44.1 kHz" },
                                { rate: 48000, label: "48 kHz" }
                            ]
                            delegate: Rectangle {
                                id: srBtn
                                required property var modelData
                                readonly property bool active: recorderBackend.sampleRate === modelData.rate
                                Layout.fillWidth: true
                                height: 44
                                radius: 16
                                color: active
                                       ? MaterialTheme.primaryContainer
                                       : (srArea.containsMouse ? MaterialTheme.hoverCardSurface : MaterialTheme.surfaceContainerLow)
                                border.color: active ? MaterialTheme.primary : MaterialTheme.cardBorder
                                border.width: active ? 1.5 : 1
                                Behavior on color { ColorAnimation { duration: 140 } }

                                Label {
                                    anchors.centerIn: parent
                                    text: srBtn.modelData.label
                                    font.pixelSize: 13
                                    font.weight: Font.DemiBold
                                    color: srBtn.active ? MaterialTheme.onPrimaryContainer : MaterialTheme.onSurfaceVariant
                                }

                                MouseArea {
                                    id: srArea
                                    anchors.fill: parent
                                    hoverEnabled: true
                                    cursorShape: Qt.PointingHandCursor
                                    onClicked: recorderBackend.sampleRate = srBtn.modelData.rate
                                }
                            }
                        }
                    }
                }

                // Custom Material 3 Tonal Radio List for Microphone Input (no stock Qt ComboBox)
                ColumnLayout {
                    visible: recorderBackend.availableInputDevices.length > 0
                    Layout.fillWidth: true
                    spacing: 8
                    Label {
                        text: qsTr("Microphone Input")
                        font.pixelSize: 14
                        font.weight: Font.DemiBold
                        color: MaterialTheme.onSurface
                    }

                    Repeater {
                        model: recorderBackend.availableInputDevices

                        delegate: Rectangle {
                            id: micItem
                            required property int index
                            required property string modelData
                            readonly property bool active: recorderBackend.selectedDeviceIndex === index
                            Layout.fillWidth: true
                            height: 46
                            radius: 16
                            color: active
                                   ? MaterialTheme.activeCardSurface
                                   : (micArea.containsMouse ? MaterialTheme.hoverCardSurface : MaterialTheme.surfaceContainerLow)
                            border.color: active ? MaterialTheme.primary : MaterialTheme.cardBorder
                            border.width: active ? 1.5 : 1
                            Behavior on color { ColorAnimation { duration: 140 } }

                            RowLayout {
                                anchors.fill: parent
                                anchors.leftMargin: 14
                                anchors.rightMargin: 12
                                spacing: 10

                                SonaIcon {
                                    name: "mic"
                                    size: 16
                                    color: micItem.active ? MaterialTheme.primary : MaterialTheme.onSurfaceVariant
                                }

                                Label {
                                    Layout.fillWidth: true
                                    text: micItem.modelData
                                    elide: Text.ElideRight
                                    font.pixelSize: 13
                                    font.weight: micItem.active ? Font.DemiBold : Font.Medium
                                    color: MaterialTheme.onSurface
                                }

                                Rectangle {
                                    Layout.preferredWidth: 20
                                    Layout.preferredHeight: 20
                                    radius: 10
                                    color: micItem.active ? MaterialTheme.primary : "transparent"
                                    border.color: micItem.active ? MaterialTheme.primary : MaterialTheme.outline
                                    border.width: 2

                                    SonaIcon {
                                        visible: micItem.active
                                        anchors.centerIn: parent
                                        name: "check"
                                        size: 11
                                        color: MaterialTheme.onPrimary
                                    }
                                }
                            }

                            MouseArea {
                                id: micArea
                                anchors.fill: parent
                                hoverEnabled: true
                                cursorShape: Qt.PointingHandCursor
                                onClicked: recorderBackend.selectedDeviceIndex = micItem.index
                            }
                        }
                    }
                }

                // Hairline divider before Whisper Model section
                Rectangle {
                    Layout.fillWidth: true
                    Layout.preferredHeight: 1
                    color: MaterialTheme.hairline
                }

                // On-Device Whisper Model Section
                ColumnLayout {
                    Layout.fillWidth: true
                    spacing: 8

                    Label {
                        text: qsTr("Whisper Model")
                        font.pixelSize: 14
                        font.weight: Font.DemiBold
                        color: MaterialTheme.onSurface
                    }

                    RowLayout {
                        Layout.fillWidth: true
                        spacing: 6

                        SonaIcon {
                            Layout.alignment: Qt.AlignTop
                            Layout.topMargin: 2
                            name: "shield-check"
                            size: 14
                            color: MaterialTheme.primary
                        }

                        Label {
                            Layout.fillWidth: true
                            Layout.minimumWidth: 0
                            wrapMode: Text.Wrap
                            lineHeight: 1.35
                            text: qsTr("Running completely on-device. No audio or transcript data leaves your device.")
                            font.pixelSize: 12
                            color: MaterialTheme.onSurfaceVariant
                        }
                    }

                    Rectangle {
                        Layout.fillWidth: true
                        implicitHeight: whisperSetRow.implicitHeight + 24
                        radius: 18
                        color: MaterialTheme.surfaceContainerLow
                        border.color: MaterialTheme.cardBorder
                        border.width: 1

                        RowLayout {
                            id: whisperSetRow
                            anchors.fill: parent
                            anchors.margins: 12
                            spacing: 12

                            Rectangle {
                                Layout.preferredWidth: 38
                                Layout.preferredHeight: 38
                                radius: 19
                                color: MaterialTheme.primaryContainer

                                SonaIcon {
                                    anchors.centerIn: parent
                                    name: "cpu"
                                    size: 17
                                    color: MaterialTheme.onPrimaryContainer
                                }
                            }

                            ColumnLayout {
                                Layout.fillWidth: true
                                Layout.minimumWidth: 0
                                spacing: 2

                                Label {
                                    Layout.fillWidth: true
                                    Layout.minimumWidth: 0
                                    elide: Text.ElideRight
                                    text: whisperTranscriber.hasInstalledModel
                                          ? MaterialTheme.modelDisplayName(whisperTranscriber.activeModelId)
                                          : qsTr("Not downloaded")
                                    font.pixelSize: 14
                                    font.weight: Font.DemiBold
                                    color: MaterialTheme.onSurface
                                }

                                Label {
                                    Layout.fillWidth: true
                                    Layout.minimumWidth: 0
                                    wrapMode: Text.Wrap
                                    text: whisperTranscriber.downloading
                                          ? qsTr("Downloading… ") + whisperTranscriber.downloadProgress + "%"
                                          : (whisperTranscriber.hasInstalledModel
                                             ? qsTr("Local · whisper.cpp")
                                             : qsTr("Local offline speech-to-text"))
                                    font.pixelSize: 12
                                    color: MaterialTheme.onSurfaceVariant
                                }
                            }

                            Rectangle {
                                Layout.preferredHeight: 38
                                Layout.preferredWidth: switchWhisperLbl.implicitWidth + 24
                                radius: 19
                                color: MaterialTheme.primaryContainer
                                opacity: whisperTranscriber.busy ? 0.55 : 1.0
                                scale: switchWhisperArea.pressed ? 0.96 : 1.0
                                Behavior on scale { NumberAnimation { duration: 100 } }

                                Label {
                                    id: switchWhisperLbl
                                    anchors.centerIn: parent
                                    text: whisperTranscriber.hasInstalledModel ? qsTr("Switch") : qsTr("Choose")
                                    font.pixelSize: 12
                                    font.weight: Font.DemiBold
                                    color: MaterialTheme.onPrimaryContainer
                                }

                                MouseArea {
                                    id: switchWhisperArea
                                    anchors.fill: parent
                                    enabled: !whisperTranscriber.busy
                                    cursorShape: Qt.PointingHandCursor
                                    onClicked: root.requestWhisperModelSwitch()
                                }
                            }
                        }
                    }
                }
            }

            // ========================
            // TAB 2: APPEARANCE
            // ========================
            ColumnLayout {
                visible: root.activeTab === "appearance"
                Layout.fillWidth: true
                spacing: 14

                // Follow System Theme & Accent Card
                Rectangle {
                    Layout.fillWidth: true
                    radius: 18
                    color: MaterialTheme.surfaceContainerLow
                    border.color: MaterialTheme.cardBorder
                    border.width: 1
                    implicitHeight: sysCol.implicitHeight + 28

                    ColumnLayout {
                        id: sysCol
                        anchors.fill: parent
                        anchors.margins: 14
                        spacing: 10

                        RowLayout {
                            Layout.fillWidth: true
                            spacing: 12

                            ColumnLayout {
                                Layout.fillWidth: true
                                spacing: 2
                                Label {
                                    text: qsTr("Follow System Theme & Accent")
                                    font.pixelSize: 14
                                    font.weight: Font.DemiBold
                                    color: MaterialTheme.onSurface
                                }
                                Label {
                                    text: qsTr("Uses Debian (xdg-desktop-portal) or Android (Material You) theme & accent palette")
                                    font.pixelSize: 12
                                    color: MaterialTheme.onSurfaceVariant
                                    wrapMode: Text.Wrap
                                    Layout.fillWidth: true
                                }
                            }

                            // Material 3 Outlined Pill Switch
                            Rectangle {
                                width: 48
                                height: 28
                                radius: 14
                                color: MaterialTheme.followSystemTheme ? MaterialTheme.primary : MaterialTheme.surfaceContainerHigh
                                border.color: MaterialTheme.followSystemTheme ? MaterialTheme.primary : MaterialTheme.outline
                                border.width: 1
                                Behavior on color { ColorAnimation { duration: 140 } }

                                Rectangle {
                                    width: 20
                                    height: 20
                                    radius: 10
                                    anchors.verticalCenter: parent.verticalCenter
                                    x: MaterialTheme.followSystemTheme ? 24 : 4
                                    color: MaterialTheme.followSystemTheme ? MaterialTheme.onPrimary : MaterialTheme.onSurfaceVariant
                                    Behavior on x { NumberAnimation { duration: 140; easing.type: Easing.OutCubic } }
                                }

                                MouseArea {
                                    anchors.fill: parent
                                    cursorShape: Qt.PointingHandCursor
                                    onClicked: recorderBackend.followSystemTheme = !MaterialTheme.followSystemTheme
                                }
                            }
                        }

                        RowLayout {
                            visible: MaterialTheme.followSystemTheme
                            Layout.fillWidth: true
                            spacing: 8

                            Rectangle {
                                width: 14
                                height: 14
                                radius: 7
                                color: MaterialTheme.primary
                            }

                            Label {
                                text: qsTr("Synced to System ") + (MaterialTheme.darkMode ? qsTr("Dark") : qsTr("Light")) + qsTr(" · OS Palette")
                                font.pixelSize: 12
                                color: MaterialTheme.onSurfaceVariant
                            }
                        }
                    }
                }

                // Material 3 Color Seed 2x2 Grid
                ColumnLayout {
                    Layout.fillWidth: true
                    spacing: 8

                    RowLayout {
                        Layout.fillWidth: true
                        Label {
                            text: qsTr("Material 3 Color Seed")
                            font.pixelSize: 14
                            font.weight: Font.DemiBold
                            color: MaterialTheme.onSurface
                        }
                        Item { Layout.fillWidth: true }
                        Label {
                            visible: MaterialTheme.followSystemTheme
                            text: qsTr("Tap any swatch for manual")
                            font.pixelSize: 11
                            color: MaterialTheme.onSurfaceVariant
                        }
                    }

                    GridLayout {
                        Layout.fillWidth: true
                        columns: 2
                        columnSpacing: 8
                        rowSpacing: 8
                        opacity: MaterialTheme.followSystemTheme ? 0.78 : 1.0

                        Repeater {
                            model: [
                                { id: "teal", label: "Deep Teal", swatch: "#006874" },
                                { id: "indigo", label: "Slate Indigo", swatch: "#3B5BA9" },
                                { id: "forest", label: "Pine Sage", swatch: "#2B6A45" },
                                { id: "cobalt", label: "Nordic Cobalt", swatch: "#1D5FA7" }
                            ]

                            delegate: Rectangle {
                                id: seedBtn
                                required property var modelData
                                readonly property bool active: !MaterialTheme.followSystemTheme && MaterialTheme.seedId === modelData.id
                                Layout.fillWidth: true
                                height: 48
                                radius: 16
                                color: active
                                       ? MaterialTheme.activeCardSurface
                                       : (seedArea.containsMouse ? MaterialTheme.hoverCardSurface : MaterialTheme.surfaceContainerLow)
                                border.color: active ? MaterialTheme.primary : MaterialTheme.cardBorder
                                border.width: active ? 1.5 : 1
                                Behavior on color { ColorAnimation { duration: 140 } }

                                RowLayout {
                                    anchors.fill: parent
                                    anchors.leftMargin: 14
                                    anchors.rightMargin: 12
                                    spacing: 10

                                    Rectangle {
                                        width: 18
                                        height: 18
                                        radius: 9
                                        color: seedBtn.modelData.swatch
                                        border.color: "#44FFFFFF"
                                        border.width: 1.5
                                    }

                                    Label {
                                        text: seedBtn.modelData.label
                                        font.pixelSize: 13
                                        font.weight: seedBtn.active ? Font.DemiBold : Font.Medium
                                        color: MaterialTheme.onSurface
                                        elide: Text.ElideRight
                                        Layout.fillWidth: true
                                    }

                                    SonaIcon {
                                        visible: seedBtn.active
                                        name: "check"
                                        size: 14
                                        color: MaterialTheme.primary
                                    }
                                }

                                MouseArea {
                                    id: seedArea
                                    anchors.fill: parent
                                    hoverEnabled: true
                                    cursorShape: Qt.PointingHandCursor
                                    onClicked: {
                                        recorderBackend.followSystemTheme = false
                                        recorderBackend.themeSeedId = seedBtn.modelData.id
                                    }
                                }
                            }
                        }
                    }
                }

                // Dark Theme Toggle Card
                Rectangle {
                    Layout.fillWidth: true
                    radius: 18
                    color: MaterialTheme.surfaceContainerLow
                    border.color: MaterialTheme.cardBorder
                    border.width: 1
                    implicitHeight: darkRow.implicitHeight + 28

                    RowLayout {
                        id: darkRow
                        anchors.fill: parent
                        anchors.margins: 14
                        spacing: 12

                        ColumnLayout {
                            Layout.fillWidth: true
                            spacing: 2
                            Label {
                                text: qsTr("Dark Theme")
                                font.pixelSize: 14
                                font.weight: Font.DemiBold
                                color: MaterialTheme.onSurface
                            }
                            Label {
                                text: MaterialTheme.followSystemTheme
                                      ? qsTr("Following system color scheme (toggle to override)")
                                      : qsTr("Switch between light and dark Material 3 surfaces")
                                font.pixelSize: 12
                                color: MaterialTheme.onSurfaceVariant
                                wrapMode: Text.Wrap
                                Layout.fillWidth: true
                            }
                        }

                        Rectangle {
                            width: 48
                            height: 28
                            radius: 14
                            color: MaterialTheme.darkMode ? MaterialTheme.primary : MaterialTheme.surfaceContainerHigh
                            border.color: MaterialTheme.darkMode ? MaterialTheme.primary : MaterialTheme.outline
                            border.width: 1
                            Behavior on color { ColorAnimation { duration: 140 } }

                            Rectangle {
                                width: 20
                                height: 20
                                radius: 10
                                anchors.verticalCenter: parent.verticalCenter
                                x: MaterialTheme.darkMode ? 24 : 4
                                color: MaterialTheme.darkMode ? MaterialTheme.onPrimary : MaterialTheme.onSurfaceVariant
                                Behavior on x { NumberAnimation { duration: 140; easing.type: Easing.OutCubic } }
                            }

                            MouseArea {
                                anchors.fill: parent
                                cursorShape: Qt.PointingHandCursor
                                onClicked: {
                                    recorderBackend.followSystemTheme = false
                                    recorderBackend.manualDarkMode = !MaterialTheme.darkMode
                                }
                            }
                        }
                    }
                }
            }

            // ========================
            // TAB 3: ABOUT (grouped Material 3 list)
            // ========================
            Rectangle {
                visible: root.activeTab === "about" && root.aboutSubpage === ""
                Layout.fillWidth: true
                radius: MaterialTheme.radiusLarge
                color: MaterialTheme.surfaceContainerLow
                border.color: MaterialTheme.cardBorder
                border.width: 1
                clip: true
                implicitHeight: aboutListCol.implicitHeight

                ColumnLayout {
                    id: aboutListCol
                    width: parent.width
                    spacing: 0

                    Repeater {
                        model: [
                            { id: "storage", title: qsTr("Storage Policy"), subtitle: qsTr("Android & Debian save recordings into dedicated local folders.") },
                            { id: "about-app", title: qsTr("About Sona Recorder"), subtitle: qsTr("Cross-platform Material 3 audio recorder for Debian and Android.") },
                            { id: "license", title: qsTr("License"), subtitle: qsTr("GNU General Public License v3.0 (GPLv3)") }
                        ]

                        delegate: Item {
                            id: aboutItem
                            required property int index
                            required property var modelData
                            Layout.fillWidth: true
                            implicitHeight: aboutRow.implicitHeight + 28

                            Rectangle {
                                anchors.fill: parent
                                color: aboutRowMouse.containsMouse ? MaterialTheme.hoverCardSurface : "transparent"
                                Behavior on color { ColorAnimation { duration: 120 } }
                            }

                            Rectangle {
                                visible: aboutItem.index > 0
                                anchors.top: parent.top
                                anchors.left: parent.left
                                anchors.right: parent.right
                                height: 1
                                color: MaterialTheme.hairline
                            }

                            RowLayout {
                                id: aboutRow
                                anchors.fill: parent
                                anchors.leftMargin: 18
                                anchors.rightMargin: 16
                                anchors.topMargin: 14
                                anchors.bottomMargin: 14
                                spacing: 12

                                ColumnLayout {
                                    Layout.fillWidth: true
                                    spacing: 3
                                    Label {
                                        text: aboutItem.modelData.title
                                        font.pixelSize: 16
                                        font.weight: Font.DemiBold
                                        color: MaterialTheme.onSurface
                                    }
                                    Label {
                                        text: aboutItem.modelData.subtitle
                                        font.pixelSize: 13
                                        color: MaterialTheme.onSurfaceVariant
                                        wrapMode: Text.Wrap
                                        Layout.fillWidth: true
                                    }
                                }

                                SonaIcon {
                                    name: "chevron-right"
                                    size: 18
                                    color: MaterialTheme.onSurfaceVariant
                                }
                            }

                            MouseArea {
                                id: aboutRowMouse
                                anchors.fill: parent
                                hoverEnabled: true
                                cursorShape: Qt.PointingHandCursor
                                onClicked: root.aboutSubpage = aboutItem.modelData.id
                            }
                        }
                    }
                }
            }

            // About Subpage Card
            Rectangle {
                visible: root.activeTab === "about" && root.aboutSubpage !== ""
                Layout.fillWidth: true
                radius: MaterialTheme.radiusLarge
                color: MaterialTheme.surfaceContainerLow
                border.color: MaterialTheme.cardBorder
                border.width: 1
                implicitHeight: subpageCol.implicitHeight + 36

                ColumnLayout {
                    id: subpageCol
                    anchors.fill: parent
                    anchors.margins: 18
                    spacing: 12

                    Item {
                        implicitWidth: backAboutRow.implicitWidth + 8
                        implicitHeight: 32

                        RowLayout {
                            id: backAboutRow
                            anchors.verticalCenter: parent.verticalCenter
                            spacing: 6
                            SonaIcon { name: "arrow-left"; size: 15; color: MaterialTheme.primary }
                            Label {
                                text: qsTr("Back to About")
                                font.pixelSize: 13
                                font.weight: Font.DemiBold
                                color: MaterialTheme.primary
                            }
                        }

                        MouseArea {
                            anchors.fill: parent
                            cursorShape: Qt.PointingHandCursor
                            onClicked: root.aboutSubpage = ""
                        }
                    }

                    Label {
                        text: root.aboutSubpage === "storage"
                              ? qsTr("Storage Policy")
                              : (root.aboutSubpage === "license" ? qsTr("GNU General Public License v3.0") : qsTr("Sona Recorder · Version 1.0.0"))
                        font.pixelSize: 16
                        font.weight: Font.DemiBold
                        color: MaterialTheme.onSurface
                    }

                    Label {
                        Layout.fillWidth: true
                        wrapMode: Text.Wrap
                        font.pixelSize: 13
                        lineHeight: 1.45
                        color: MaterialTheme.onSurfaceVariant
                        text: {
                            if (root.aboutSubpage === "storage") {
                                return qsTr("All audio recordings and local Whisper models stay 100% on your device. No recordings are ever uploaded to the cloud.\\n\\nCurrent recordings folder:\\n") + recorderBackend.storageDirectory
                            }
                            if (root.aboutSubpage === "license") {
                                return qsTr("Sona Recorder is free software licensed under the GNU General Public License v3.0 or later (GPL-3.0-or-later).\\n\\nYou may redistribute and/or modify it under the terms of the GNU General Public License as published by the Free Software Foundation, either version 3 of the License, or any later version.\\n\\nThis program is distributed in the hope that it will be useful, but WITHOUT ANY WARRANTY; without even the implied warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.")
                            }
                            return qsTr("A focused, open-source Material 3 audio recorder built with Qt 6 QML, Qt Multimedia, and local whisper.cpp speech-to-text for Debian desktops (PipeWire / PulseAudio) and Android devices (AAudio / Oboe).")
                        }
                    }
                }
            }
        }
    }
}
`;

  const whisperModalQml = `import QtQuick
import QtQuick.Controls
import QtQuick.Controls.Material
import QtQuick.Layouts
import SonaRecorder

Popup {
    id: root
    property bool compactLayout: false
    property string targetPath: ""
    property string targetTitle: ""
    property string selectedModelId: "tiny"
    property bool liveSetupMode: false
    property bool settingsSwitchMode: false

    function openForRecording(filePath, title) {
        root.liveSetupMode = false
        root.settingsSwitchMode = false
        root.targetPath = filePath
        root.targetTitle = title
        root.selectedModelId = whisperTranscriber.activeModelId || "tiny"
        root.open()
    }

    function openForLiveMode() {
        root.liveSetupMode = true
        root.settingsSwitchMode = false
        root.targetPath = "__live__"
        root.targetTitle = ""
        root.selectedModelId = whisperTranscriber.hasInstalledModel ? (whisperTranscriber.activeModelId || "tiny") : "tiny"
        root.open()
    }

    function openForSettings() {
        root.liveSetupMode = false
        root.settingsSwitchMode = true
        root.targetPath = ""
        root.targetTitle = ""
        root.selectedModelId = whisperTranscriber.activeModelId || "tiny"
        root.open()
    }

    readonly property real overlayW: parent ? parent.width : 420
    readonly property real overlayH: parent ? parent.height : 720

    modal: true
    closePolicy: whisperTranscriber.downloading ? Popup.NoAutoClose : (Popup.CloseOnEscape | Popup.CloseOnPressOutside)
    parent: Overlay.overlay
    width: compactLayout ? overlayW : Math.min(overlayW - 32, 520)
    height: Math.min(overlayH * 0.90, whisperCol.implicitHeight + 52)
    x: (overlayW - width) / 2
    y: compactLayout ? (overlayH - height) : ((overlayH - height) / 2)
    padding: 0

    Overlay.modal: Rectangle { color: "#66000000" }

    background: Item {
        Rectangle {
            visible: !root.compactLayout
            anchors.fill: parent
            anchors.topMargin: 10
            anchors.leftMargin: -5
            anchors.rightMargin: -5
            anchors.bottomMargin: -12
            radius: MaterialTheme.radiusExtraLarge + 4
            color: MaterialTheme.shadowSoft
        }
        Rectangle {
            anchors.fill: parent
            radius: MaterialTheme.radiusExtraLarge
            color: MaterialTheme.surface
            border.color: MaterialTheme.cardBorder
            border.width: root.compactLayout ? 0 : 1
        }
    }

    Connections {
        target: whisperTranscriber
        function onInstalledModelsChanged() {
            if (root.opened && !whisperTranscriber.downloading) {
                root.close()
            }
        }
    }

    Flickable {
        anchors.fill: parent
        anchors.margins: 24
        clip: true
        contentWidth: width
        contentHeight: whisperCol.implicitHeight
        boundsBehavior: Flickable.StopAtBounds

        ColumnLayout {
            id: whisperCol
            width: parent.width
            spacing: 14

            Rectangle {
                visible: root.compactLayout
                Layout.alignment: Qt.AlignHCenter
                width: 40
                height: 4
                radius: 2
                color: MaterialTheme.outlineVariant
            }

            // Header
            RowLayout {
                Layout.fillWidth: true
                spacing: 12

                ColumnLayout {
                    Layout.fillWidth: true
                    spacing: 4
                    Label {
                        text: qsTr("On-Device Speech to Text")
                        font.pixelSize: 20
                        font.weight: Font.Bold
                        font.letterSpacing: -0.3
                        color: MaterialTheme.onSurface
                    }
                    Label {
                        text: root.liveSetupMode
                              ? qsTr("Enable live on-device speech-to-text during recording (Whisper Tiny recommended)")
                              : (root.settingsSwitchMode
                                 ? qsTr("Choose or switch your local Whisper model for on-device transcription")
                                 : (root.targetTitle.length > 0
                                    ? qsTr("Transcribe \\"%1\\" offline with Whisper").arg(root.targetTitle)
                                    : qsTr("Choose a local Whisper model for offline transcription")))
                        font.pixelSize: 12
                        lineHeight: 1.35
                        color: MaterialTheme.onSurfaceVariant
                        wrapMode: Text.Wrap
                        Layout.fillWidth: true
                    }
                }

                Rectangle {
                    Layout.alignment: Qt.AlignTop
                    width: 38
                    height: 38
                    radius: 19
                    opacity: whisperTranscriber.downloading ? 0.35 : 1.0
                    color: wCloseArea.containsMouse ? MaterialTheme.surfaceContainer : "transparent"

                    SonaIcon {
                        anchors.centerIn: parent
                        name: "close"
                        size: 18
                        color: MaterialTheme.onSurfaceVariant
                    }

                    MouseArea {
                        id: wCloseArea
                        anchors.fill: parent
                        enabled: !whisperTranscriber.downloading
                        hoverEnabled: true
                        cursorShape: Qt.PointingHandCursor
                        onClicked: root.close()
                    }
                }
            }

            // 100% Local Privacy Card
            Rectangle {
                Layout.fillWidth: true
                radius: 18
                color: MaterialTheme.primaryContainer
                border.color: MaterialTheme.cardBorder
                border.width: 1
                implicitHeight: privacyRow.implicitHeight + 26

                RowLayout {
                    id: privacyRow
                    anchors.fill: parent
                    anchors.margins: 14
                    spacing: 12

                    SonaIcon {
                        Layout.alignment: Qt.AlignTop
                        name: "shield-check"
                        size: 20
                        color: MaterialTheme.onPrimaryContainer
                    }

                    ColumnLayout {
                        Layout.fillWidth: true
                        spacing: 4
                        Label {
                            text: qsTr("100% Local · No Audio Cloud Upload")
                            font.pixelSize: 13
                            font.weight: Font.DemiBold
                            color: MaterialTheme.onPrimaryContainer
                        }
                        Label {
                            text: qsTr("Runs completely offline on your device via whisper.cpp (free, open-source MIT). Your recordings never leave your Debian PC or Android phone—only the one-time model file is downloaded.")
                            font.pixelSize: 12
                            lineHeight: 1.35
                            wrapMode: Text.Wrap
                            Layout.fillWidth: true
                            color: MaterialTheme.onPrimaryContainer
                            opacity: 0.9
                        }
                    }
                }
            }

            // Model List Header
            RowLayout {
                Layout.fillWidth: true
                Label {
                    text: qsTr("Select Whisper Model")
                    font.pixelSize: 14
                    font.weight: Font.DemiBold
                    color: MaterialTheme.onSurface
                    Layout.fillWidth: true
                }
                SonaIcon { name: "cpu"; size: 14; color: MaterialTheme.onSurfaceVariant }
                Label {
                    text: qsTr("Offline GGML")
                    font.pixelSize: 12
                    color: MaterialTheme.onSurfaceVariant
                }
            }

            // 3 Selectable Model Radio Cards
            Repeater {
                model: [
                    { id: "tiny", name: "Whisper Tiny", size: "75 MB", speed: "Fastest", file: "ggml-tiny.bin", desc: qsTr("Lightweight model ideal for live transcription, quick memos, and older Android phones."), recommended: false },
                    { id: "base", name: "Whisper Base", size: "142 MB", speed: "Balanced", file: "ggml-base.bin", desc: qsTr("Best balance of transcription accuracy and offline speed on Debian & Android."), recommended: true },
                    { id: "small", name: "Whisper Small", size: "466 MB", speed: "Accurate", file: "ggml-small.bin", desc: qsTr("High-accuracy multilingual speech recognition for interviews and lectures."), recommended: false }
                ]

                delegate: Rectangle {
                    id: modelCard
                    required property var modelData
                    readonly property bool selected: root.selectedModelId === modelData.id
                    readonly property bool installed: whisperTranscriber.isModelInstalled(modelData.id)
                    readonly property bool isRecommended: root.liveSetupMode ? (modelData.id === "tiny") : modelData.recommended

                    Layout.fillWidth: true
                    implicitHeight: mCardRow.implicitHeight + 26
                    radius: 18
                    color: selected
                           ? MaterialTheme.activeCardSurface
                           : (mCardArea.containsMouse ? MaterialTheme.hoverCardSurface : MaterialTheme.surfaceContainerLow)
                    border.color: selected ? MaterialTheme.primary : MaterialTheme.cardBorder
                    border.width: selected ? 1.5 : 1
                    opacity: whisperTranscriber.downloading ? 0.65 : 1.0
                    Behavior on color { ColorAnimation { duration: 140 } }

                    RowLayout {
                        id: mCardRow
                        anchors.fill: parent
                        anchors.margins: 13
                        spacing: 12

                        Rectangle {
                            Layout.alignment: Qt.AlignTop
                            Layout.topMargin: 2
                            width: 20
                            height: 20
                            radius: 10
                            color: modelCard.selected ? MaterialTheme.primary : "transparent"
                            border.color: modelCard.selected ? MaterialTheme.primary : MaterialTheme.outline
                            border.width: 2

                            SonaIcon {
                                visible: modelCard.selected
                                anchors.centerIn: parent
                                name: "check"
                                size: 12
                                color: MaterialTheme.onPrimary
                            }
                        }

                        ColumnLayout {
                            Layout.fillWidth: true
                            spacing: 4

                            RowLayout {
                                Layout.fillWidth: true
                                Label {
                                    text: modelCard.modelData.name
                                    font.pixelSize: 14
                                    font.weight: Font.DemiBold
                                    color: MaterialTheme.onSurface
                                    Layout.fillWidth: true
                                }
                                Label {
                                    text: modelCard.modelData.size + " · " + modelCard.modelData.speed
                                    font.family: "monospace"
                                    font.pixelSize: 12
                                    color: MaterialTheme.onSurfaceVariant
                                }
                            }

                            Label {
                                text: modelCard.modelData.desc
                                font.pixelSize: 12
                                lineHeight: 1.35
                                color: MaterialTheme.onSurfaceVariant
                                wrapMode: Text.Wrap
                                Layout.fillWidth: true
                            }

                            RowLayout {
                                spacing: 6
                                Label {
                                    text: modelCard.modelData.file
                                    font.family: "monospace"
                                    font.pixelSize: 11
                                    color: MaterialTheme.onSurfaceVariant
                                }
                                Label {
                                    visible: modelCard.installed || modelCard.isRecommended
                                    text: modelCard.installed ? qsTr("· Installed locally") : qsTr("· Recommended")
                                    font.pixelSize: 11
                                    font.weight: Font.DemiBold
                                    color: MaterialTheme.primary
                                }
                            }
                        }
                    }

                    MouseArea {
                        id: mCardArea
                        anchors.fill: parent
                        hoverEnabled: true
                        enabled: !whisperTranscriber.downloading
                        cursorShape: Qt.PointingHandCursor
                        onClicked: root.selectedModelId = modelCard.modelData.id
                    }
                }
            }

            // Live Download Progress Card
            Rectangle {
                visible: whisperTranscriber.downloading
                Layout.fillWidth: true
                radius: 16
                color: MaterialTheme.surfaceContainerLow
                border.color: MaterialTheme.cardBorder
                border.width: 1
                implicitHeight: dlCol.implicitHeight + 24

                ColumnLayout {
                    id: dlCol
                    anchors.fill: parent
                    anchors.margins: 12
                    spacing: 8

                    RowLayout {
                        Layout.fillWidth: true
                        Label {
                            text: whisperTranscriber.statusMessage
                            font.pixelSize: 12
                            font.weight: Font.DemiBold
                            color: MaterialTheme.onSurface
                            Layout.fillWidth: true
                        }
                        Label {
                            text: whisperTranscriber.downloadProgress + "%"
                            font.family: "monospace"
                            font.pixelSize: 12
                            font.weight: Font.DemiBold
                            color: MaterialTheme.primary
                        }
                    }

                    Rectangle {
                        Layout.fillWidth: true
                        height: 8
                        radius: 4
                        color: MaterialTheme.surfaceContainerHigh

                        Rectangle {
                            width: parent.width * (whisperTranscriber.downloadProgress / 100.0)
                            height: parent.height
                            radius: 4
                            color: MaterialTheme.primary
                            Behavior on width { NumberAnimation { duration: 120 } }
                        }
                    }
                }
            }

            // Footer Actions
            RowLayout {
                Layout.fillWidth: true
                Layout.topMargin: 4
                spacing: 8

                Item { Layout.fillWidth: true }

                Rectangle {
                    height: 44
                    width: wCancelLbl.implicitWidth + 28
                    radius: 22
                    opacity: whisperTranscriber.downloading ? 0.4 : 1.0
                    color: wCancelArea.containsMouse ? MaterialTheme.surfaceContainer : "transparent"

                    Label {
                        id: wCancelLbl
                        anchors.centerIn: parent
                        text: qsTr("Cancel")
                        font.pixelSize: 14
                        font.weight: Font.Medium
                        color: MaterialTheme.onSurfaceVariant
                    }

                    MouseArea {
                        id: wCancelArea
                        anchors.fill: parent
                        enabled: !whisperTranscriber.downloading
                        hoverEnabled: true
                        cursorShape: Qt.PointingHandCursor
                        onClicked: root.close()
                    }
                }

                Rectangle {
                    height: 44
                    width: wConfirmRow.implicitWidth + 32
                    radius: 22
                    color: MaterialTheme.primary
                    opacity: whisperTranscriber.downloading ? 0.65 : 1.0
                    scale: wConfirmArea.pressed ? 0.97 : 1.0
                    Behavior on scale { NumberAnimation { duration: 100 } }

                    RowLayout {
                        id: wConfirmRow
                        anchors.centerIn: parent
                        spacing: 8

                        SonaIcon {
                            visible: !whisperTranscriber.isModelInstalled(root.selectedModelId) && !whisperTranscriber.downloading
                            name: "download"
                            size: 16
                            color: MaterialTheme.onPrimary
                        }

                        Label {
                            text: {
                                if (whisperTranscriber.downloading) {
                                    return qsTr("Downloading… ") + whisperTranscriber.downloadProgress + "%"
                                }
                                if (whisperTranscriber.isModelInstalled(root.selectedModelId)) {
                                    if (root.liveSetupMode) return qsTr("Enable Live Transcript")
                                    if (root.settingsSwitchMode) return qsTr("Switch to ") + MaterialTheme.modelDisplayName(root.selectedModelId)
                                    return qsTr("Transcribe now")
                                }
                                if (root.liveSetupMode) return qsTr("Download & Enable")
                                if (root.settingsSwitchMode) return qsTr("Download & Switch")
                                return qsTr("Download & Transcribe")
                            }
                            font.pixelSize: 13
                            font.weight: Font.DemiBold
                            color: MaterialTheme.onPrimary
                        }
                    }

                    MouseArea {
                        id: wConfirmArea
                        anchors.fill: parent
                        enabled: !whisperTranscriber.downloading
                        cursorShape: Qt.PointingHandCursor
                        onClicked: {
                            const alreadyInstalled = whisperTranscriber.isModelInstalled(root.selectedModelId)
                            whisperTranscriber.downloadAndTranscribe(root.selectedModelId, root.targetPath)
                            if (alreadyInstalled) {
                                root.close()
                            }
                        }
                    }
                }
            }
        }
    }
}
`;

  return {
    materialThemeQml,
    sonaIconQml,
    waveformQml,
    mainQml,
    recordingsPageQml,
    settingsSheetQml,
    whisperModalQml,
  };
}

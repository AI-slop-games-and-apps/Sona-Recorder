pragma Singleton
import QtQuick

QtObject {
    id: root

    // Syncs with Debian (xdg-desktop-portal / KDE / GNOME) & Android 12+ (Material You)
    property string seedId: "teal"
    property bool followSystemTheme: true
    property bool manualDarkMode: false
    readonly property bool systemDark: Application.styleHints.colorScheme === Qt.ColorScheme.Dark
    readonly property bool darkMode: followSystemTheme ? systemDark : manualDarkMode

    property SystemPalette sysPalette: SystemPalette {
        colorGroup: SystemPalette.Active
    }
    readonly property color systemAccent: sysPalette.accent

    readonly property var seedMap: ({
    "teal": {
        "id": "teal",
        "label": "Deep Teal",
        "swatch": "#006874",
        "qtMaterialAccent": "Material.Teal",
        "light": {
            "surface": "#F7F9FA",
            "surfaceLow": "#EFF3F5",
            "surfaceContainer": "#E7ECEF",
            "surfaceHigh": "#DFE6EA",
            "surfaceElevated": "#FFFFFF",
            "onSurface": "#141C21",
            "onSurfaceVariant": "#4A5760",
            "outline": "#707D86",
            "outlineVariant": "#CFD8DE",
            "primary": "#006874",
            "onPrimary": "#FFFFFF",
            "primaryContainer": "#CFEFF4",
            "onPrimaryContainer": "#00363D",
            "secondaryContainer": "#DBE6EB",
            "onSecondaryContainer": "#1F333B",
            "record": "#C62828",
            "onRecord": "#FFFFFF",
            "recordContainer": "#FFDAD6",
            "onRecordContainer": "#410002"
        },
        "dark": {
            "surface": "#0F1417",
            "surfaceLow": "#151B1F",
            "surfaceContainer": "#1C2328",
            "surfaceHigh": "#242D33",
            "surfaceElevated": "#192025",
            "onSurface": "#E3EBEF",
            "onSurfaceVariant": "#A6B4BD",
            "outline": "#7E8D96",
            "outlineVariant": "#303C44",
            "primary": "#67D4E4",
            "onPrimary": "#00363D",
            "primaryContainer": "#004F58",
            "onPrimaryContainer": "#CFEFF4",
            "secondaryContainer": "#273840",
            "onSecondaryContainer": "#D3E5EC",
            "record": "#EF4444",
            "onRecord": "#FFFFFF",
            "recordContainer": "#5C1414",
            "onRecordContainer": "#FFDAD6"
        }
    },
    "indigo": {
        "id": "indigo",
        "label": "Slate Indigo",
        "swatch": "#3B5BA9",
        "qtMaterialAccent": "Material.Indigo",
        "light": {
            "surface": "#F8F9FC",
            "surfaceLow": "#F0F2F8",
            "surfaceContainer": "#E8ECF4",
            "surfaceHigh": "#DFE4F0",
            "surfaceElevated": "#FFFFFF",
            "onSurface": "#171B26",
            "onSurfaceVariant": "#4D5566",
            "outline": "#737B8C",
            "outlineVariant": "#D2D7E3",
            "primary": "#3B5BA9",
            "onPrimary": "#FFFFFF",
            "primaryContainer": "#DAE2FF",
            "onPrimaryContainer": "#0D2663",
            "secondaryContainer": "#E0E4F2",
            "onSecondaryContainer": "#252E47",
            "record": "#C62828",
            "onRecord": "#FFFFFF",
            "recordContainer": "#FFDAD6",
            "onRecordContainer": "#410002"
        },
        "dark": {
            "surface": "#11131A",
            "surfaceLow": "#171A23",
            "surfaceContainer": "#1E222D",
            "surfaceHigh": "#262B38",
            "surfaceElevated": "#1B1F29",
            "onSurface": "#E4E7F2",
            "onSurfaceVariant": "#AAB1C4",
            "outline": "#828A9E",
            "outlineVariant": "#33394A",
            "primary": "#ADC6FF",
            "onPrimary": "#0D2663",
            "primaryContainer": "#23428F",
            "onPrimaryContainer": "#DAE2FF",
            "secondaryContainer": "#2D344A",
            "onSecondaryContainer": "#DBE1F5",
            "record": "#EF4444",
            "onRecord": "#FFFFFF",
            "recordContainer": "#5C1414",
            "onRecordContainer": "#FFDAD6"
        }
    },
    "forest": {
        "id": "forest",
        "label": "Pine Sage",
        "swatch": "#2B6A45",
        "qtMaterialAccent": "Material.Green",
        "light": {
            "surface": "#F7FAF7",
            "surfaceLow": "#EEF4F0",
            "surfaceContainer": "#E6EEE8",
            "surfaceHigh": "#DDE7E0",
            "surfaceElevated": "#FFFFFF",
            "onSurface": "#151E18",
            "onSurfaceVariant": "#49584E",
            "outline": "#6E7F74",
            "outlineVariant": "#CEDAD2",
            "primary": "#2B6A45",
            "onPrimary": "#FFFFFF",
            "primaryContainer": "#C8F1D5",
            "onPrimaryContainer": "#07391E",
            "secondaryContainer": "#DCE7DF",
            "onSecondaryContainer": "#203528",
            "record": "#C62828",
            "onRecord": "#FFFFFF",
            "recordContainer": "#FFDAD6",
            "onRecordContainer": "#410002"
        },
        "dark": {
            "surface": "#0F1511",
            "surfaceLow": "#151C18",
            "surfaceContainer": "#1C2520",
            "surfaceHigh": "#242F29",
            "surfaceElevated": "#19211C",
            "onSurface": "#E2ECE5",
            "onSurfaceVariant": "#A4B5AA",
            "outline": "#7C8E82",
            "outlineVariant": "#303E35",
            "primary": "#8CD7A7",
            "onPrimary": "#07391E",
            "primaryContainer": "#15522F",
            "onPrimaryContainer": "#C8F1D5",
            "secondaryContainer": "#283B2F",
            "onSecondaryContainer": "#D4E6DA",
            "record": "#EF4444",
            "onRecord": "#FFFFFF",
            "recordContainer": "#5C1414",
            "onRecordContainer": "#FFDAD6"
        }
    },
    "cobalt": {
        "id": "cobalt",
        "label": "Nordic Cobalt",
        "swatch": "#1D5FA7",
        "qtMaterialAccent": "Material.Blue",
        "light": {
            "surface": "#F7F9FC",
            "surfaceLow": "#EEF3F8",
            "surfaceContainer": "#E6ECF3",
            "surfaceHigh": "#DDE5EE",
            "surfaceElevated": "#FFFFFF",
            "onSurface": "#151C24",
            "onSurfaceVariant": "#4A5663",
            "outline": "#707D8B",
            "outlineVariant": "#CFD8E2",
            "primary": "#1D5FA7",
            "onPrimary": "#FFFFFF",
            "primaryContainer": "#D4E6FF",
            "onPrimaryContainer": "#002B57",
            "secondaryContainer": "#DCE5F0",
            "onSecondaryContainer": "#1F3144",
            "record": "#C62828",
            "onRecord": "#FFFFFF",
            "recordContainer": "#FFDAD6",
            "onRecordContainer": "#410002"
        },
        "dark": {
            "surface": "#0F141A",
            "surfaceLow": "#151B22",
            "surfaceContainer": "#1C242D",
            "surfaceHigh": "#242E39",
            "surfaceElevated": "#182028",
            "onSurface": "#E3EAF2",
            "onSurfaceVariant": "#A6B3C2",
            "outline": "#7E8D9D",
            "outlineVariant": "#303D4B",
            "primary": "#9ECAFF",
            "onPrimary": "#002B57",
            "primaryContainer": "#0C4786",
            "onPrimaryContainer": "#D4E6FF",
            "secondaryContainer": "#273647",
            "onSecondaryContainer": "#D3E1F0",
            "record": "#EF4444",
            "onRecord": "#FFFFFF",
            "recordContainer": "#5C1414",
            "onRecordContainer": "#FFDAD6"
        }
    }
})
    readonly property var currentSeed: seedMap[seedId] || seedMap["teal"]

    // Check whether OS SystemPalette.accent is genuinely chromatic (avoids dull grey/black Qt fallbacks)
    readonly property real systemAccentSat: {
        const mx = Math.max(systemAccent.r, systemAccent.g, systemAccent.b)
        const mn = Math.min(systemAccent.r, systemAccent.g, systemAccent.b)
        const d = mx - mn
        if (d < 0.001) return 0
        const l = (mx + mn) * 0.5
        return l > 0.5 ? d / (2.0 - mx - mn) : d / (mx + mn)
    }
    readonly property bool useDynamicSystemAccent: followSystemTheme && systemAccentSat > 0.14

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
        return String(min).padStart(2, "0") + ":" + String(sec).padStart(2, "0") + "." + tenths
    }

    function formatShortDuration(ms) {
        const totalSec = Math.max(0, Math.floor(ms / 1000))
        const hours = Math.floor(totalSec / 3600)
        const min = Math.floor((totalSec % 3600) / 60)
        const sec = totalSec % 60
        if (hours > 0) {
            return hours + ":" + String(min).padStart(2, "0") + ":" + String(sec).padStart(2, "0")
        }
        return String(min).padStart(2, "0") + ":" + String(sec).padStart(2, "0")
    }

    function formatFileSize(bytes) {
        if (bytes < 1024) return bytes + " B"
        if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB"
        return (bytes / (1024 * 1024)).toFixed(2) + " MB"
    }
}

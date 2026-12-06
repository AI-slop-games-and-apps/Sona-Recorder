pragma Singleton
import QtQuick

QtObject {
    id: root

    // Syncs with Debian (xdg-desktop-portal / KDE / GNOME) & Android 12+ (Material You)
    property bool followSystemTheme: true
    property bool manualDarkMode: false
    readonly property bool systemDark: Application.styleHints.colorScheme === Qt.ColorScheme.Dark
    readonly property bool darkMode: followSystemTheme ? systemDark : manualDarkMode
    readonly property string seedName: followSystemTheme ? "System Palette" : "Deep Teal"

    property SystemPalette sysPalette: SystemPalette {
        colorGroup: SystemPalette.Active
    }
    readonly property color systemAccent: sysPalette.accent

    // Material 3 Tonal Surfaces
    readonly property color surface: darkMode ? "#0F1417" : "#F7F9FA"
    readonly property color surfaceContainerLow: darkMode ? "#151B1F" : "#EFF3F5"
    readonly property color surfaceContainer: darkMode ? "#1C2328" : "#E7ECEF"
    readonly property color surfaceContainerHigh: darkMode ? "#242D33" : "#DFE6EA"
    readonly property color onSurface: darkMode ? "#E3EBEF" : "#141C21"
    readonly property color onSurfaceVariant: darkMode ? "#A6B4BD" : "#4A5760"
    readonly property color outlineVariant: darkMode ? "#303C44" : "#CFD8DE"

    // Primary & Accent Roles (follows QPalette::Accent when followSystemTheme is enabled)
    readonly property color primary: followSystemTheme
        ? (darkMode ? Qt.lighter(systemAccent, 1.35) : Qt.darker(systemAccent, 1.05))
        : (darkMode ? "#67D4E4" : "#006874")
    readonly property color onPrimary: followSystemTheme
        ? (darkMode ? Qt.darker(systemAccent, 3.2) : "#FFFFFF")
        : (darkMode ? "#00363D" : "#FFFFFF")
    readonly property color primaryContainer: followSystemTheme
        ? (darkMode ? Qt.darker(systemAccent, 1.9) : Qt.tint("#FFFFFF", Qt.rgba(systemAccent.r, systemAccent.g, systemAccent.b, 0.18)))
        : (darkMode ? "#004F58" : "#CFEFF4")
    readonly property color onPrimaryContainer: followSystemTheme
        ? (darkMode ? Qt.lighter(systemAccent, 1.8) : Qt.darker(systemAccent, 2.2))
        : (darkMode ? "#CFEFF4" : "#00363D")

    // Recording Semantic Roles
    readonly property color record: darkMode ? "#EF4444" : "#C62828"
    readonly property color onRecord: darkMode ? "#FFFFFF" : "#FFFFFF"
    readonly property color recordContainer: darkMode ? "#5C1414" : "#FFDAD6"
    readonly property color onRecordContainer: darkMode ? "#FFDAD6" : "#410002"

    // Material 3 Shape Scale
    readonly property int radiusMedium: 16
    readonly property int radiusLarge: 24
    readonly property int radiusExtraLarge: 28
}

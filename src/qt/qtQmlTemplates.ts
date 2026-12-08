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
    property string seedId: "${config.seedId}"
    property bool followSystemTheme: ${followSystem ? 'true' : 'false'}
    property bool manualDarkMode: ${config.isDarkDefault ? 'true' : 'false'}
    readonly property bool systemDark: Application.styleHints.colorScheme === Qt.ColorScheme.Dark
    readonly property bool darkMode: followSystemTheme ? systemDark : manualDarkMode

    property SystemPalette sysPalette: SystemPalette {
        colorGroup: SystemPalette.Active
    }
    readonly property color systemAccent: sysPalette.accent

    readonly property var seedMap: (${seedsJson})
    readonly property var currentSeed: seedMap[seedId] || seedMap["teal"]
    readonly property var scheme: darkMode ? currentSeed.dark : currentSeed.light
    readonly property string seedName: followSystemTheme ? "System Palette" : currentSeed.label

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

    // Primary & Accent Roles (follows QPalette::Accent when followSystemTheme is enabled)
    readonly property color primary: followSystemTheme
        ? (darkMode ? Qt.lighter(systemAccent, 1.38) : Qt.darker(systemAccent, 1.08))
        : scheme.primary
    readonly property color onPrimary: followSystemTheme
        ? (darkMode ? Qt.darker(systemAccent, 3.2) : "#FFFFFF")
        : scheme.onPrimary
    readonly property color primaryContainer: followSystemTheme
        ? (darkMode ? Qt.darker(systemAccent, 1.95) : Qt.tint("#FFFFFF", Qt.rgba(systemAccent.r, systemAccent.g, systemAccent.b, 0.18)))
        : scheme.primaryContainer
    readonly property color onPrimaryContainer: followSystemTheme
        ? (darkMode ? Qt.lighter(systemAccent, 1.85) : Qt.darker(systemAccent, 2.3))
        : scheme.onPrimaryContainer

    readonly property color secondaryContainer: scheme.secondaryContainer
    readonly property color onSecondaryContainer: scheme.onSecondaryContainer

    // Recording Semantic Roles
    readonly property color record: scheme.record
    readonly property color onRecord: scheme.onRecord
    readonly property color recordContainer: scheme.recordContainer
    readonly property color onRecordContainer: scheme.onRecordContainer

    // Material 3 Shape Scale
    readonly property int radiusSmall: 12
    readonly property int radiusMedium: 16
    readonly property int radiusLarge: 24
    readonly property int radiusExtraLarge: 28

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
`;

  const sonaIconQml = `import QtQuick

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

        onPaint: {
            if (width <= 0 || height <= 0) return
            const ctx = getContext("2d")
            ctx.reset()
            ctx.clearRect(0, 0, width, height)
            const s = Math.min(width, height) / 24.0
            ctx.scale(s, s)
            ctx.strokeStyle = root.color
            ctx.fillStyle = root.color
            ctx.lineWidth = 2.0
            ctx.lineCap = "round"
            ctx.lineJoin = "round"

            const n = root.name
            if (n === "mic") {
                ctx.beginPath()
                ctx.roundedRect(9, 2, 6, 11, 3, 3)
                ctx.stroke()
                ctx.beginPath()
                ctx.arc(12, 10, 7, 0.12 * Math.PI, 0.88 * Math.PI, false)
                ctx.stroke()
                ctx.beginPath()
                ctx.moveTo(12, 17)
                ctx.lineTo(12, 22)
                ctx.moveTo(8, 22)
                ctx.lineTo(16, 22)
                ctx.stroke()
            } else if (n === "library") {
                ctx.beginPath()
                ctx.moveTo(3, 6)
                ctx.lineTo(13, 6)
                ctx.moveTo(3, 12)
                ctx.lineTo(13, 12)
                ctx.moveTo(3, 18)
                ctx.lineTo(9, 18)
                ctx.moveTo(18, 16)
                ctx.lineTo(18, 6)
                ctx.lineTo(22, 5)
                ctx.stroke()
                ctx.beginPath()
                ctx.arc(16, 17, 2.2, 0, Math.PI * 2)
                ctx.stroke()
            } else if (n === "moon") {
                ctx.beginPath()
                ctx.arc(12.5, 12.5, 8, 0.35 * Math.PI, 1.72 * Math.PI, false)
                ctx.quadraticCurveTo(11, 13, 15.8, 19.6)
                ctx.stroke()
            } else if (n === "sun") {
                ctx.beginPath()
                ctx.arc(12, 12, 4, 0, Math.PI * 2)
                ctx.stroke()
                const rays = [[12,2,12,4.2],[12,19.8,12,22],[2,12,4.2,12],[19.8,12,22,12],
                              [4.9,4.9,6.5,6.5],[17.5,17.5,19.1,19.1],[19.1,4.9,17.5,6.5],[6.5,17.5,4.9,19.1]]
                ctx.beginPath()
                for (let i = 0; i < rays.length; i++) {
                    ctx.moveTo(rays[i][0], rays[i][1])
                    ctx.lineTo(rays[i][2], rays[i][3])
                }
                ctx.stroke()
            } else if (n === "settings") {
                ctx.beginPath()
                ctx.arc(12, 12, 3.2, 0, Math.PI * 2)
                ctx.stroke()
                ctx.beginPath()
                ctx.arc(12, 12, 7.2, 0, Math.PI * 2)
                ctx.stroke()
                ctx.beginPath()
                for (let i = 0; i < 8; i++) {
                    const a = (i * Math.PI) / 4
                    ctx.moveTo(12 + Math.cos(a) * 7.2, 12 + Math.sin(a) * 7.2)
                    ctx.lineTo(12 + Math.cos(a) * 9.8, 12 + Math.sin(a) * 9.8)
                }
                ctx.stroke()
            } else if (n === "search") {
                ctx.beginPath()
                ctx.arc(11, 11, 7, 0, Math.PI * 2)
                ctx.stroke()
                ctx.beginPath()
                ctx.moveTo(16.3, 16.3)
                ctx.lineTo(21, 21)
                ctx.stroke()
            } else if (n === "grid") {
                ctx.beginPath()
                ctx.roundedRect(3, 3, 7.5, 7.5, 2, 2)
                ctx.roundedRect(13.5, 3, 7.5, 7.5, 2, 2)
                ctx.roundedRect(3, 13.5, 7.5, 7.5, 2, 2)
                ctx.roundedRect(13.5, 13.5, 7.5, 7.5, 2, 2)
                ctx.stroke()
            } else if (n === "play") {
                ctx.beginPath()
                ctx.moveTo(7, 4.5)
                ctx.lineTo(19.5, 12)
                ctx.lineTo(7, 19.5)
                ctx.closePath()
                ctx.fill()
            } else if (n === "pause") {
                ctx.beginPath()
                ctx.roundedRect(6, 4.5, 4.2, 15, 1.5, 1.5)
                ctx.roundedRect(13.8, 4.5, 4.2, 15, 1.5, 1.5)
                ctx.fill()
            } else if (n === "check") {
                ctx.beginPath()
                ctx.moveTo(4.5, 12.5)
                ctx.lineTo(9.8, 17.8)
                ctx.lineTo(19.8, 6.8)
                ctx.stroke()
            } else if (n === "trash") {
                ctx.beginPath()
                ctx.moveTo(4, 6.5)
                ctx.lineTo(20, 6.5)
                ctx.moveTo(9, 6.5)
                ctx.lineTo(9, 4)
                ctx.lineTo(15, 4)
                ctx.lineTo(15, 6.5)
                ctx.moveTo(6.5, 6.5)
                ctx.lineTo(7.5, 20)
                ctx.lineTo(16.5, 20)
                ctx.lineTo(17.5, 6.5)
                ctx.moveTo(10, 10.5)
                ctx.lineTo(10, 16.5)
                ctx.moveTo(14, 10.5)
                ctx.lineTo(14, 16.5)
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
                    const r = (i % 2 === 0) ? 9.2 : 4.2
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
                ctx.lineTo(8, 20)
                ctx.lineTo(3.5, 20.5)
                ctx.lineTo(4, 16)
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

Rectangle {
    id: root

    property bool active: false
    property bool paused: false
    property color barColor: active ? MaterialTheme.record : MaterialTheme.primary
    property color baselineColor: MaterialTheme.outlineVariant
    property var samples: []
    property int maxBars: 64

    radius: 20
    color: MaterialTheme.surface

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
        anchors.margins: 12
        antialiasing: true

        onPaint: {
            const ctx = getContext("2d")
            ctx.reset()
            ctx.clearRect(0, 0, width, height)

            const midY = height / 2

            // Subtle vertical acoustic ticks
            ctx.strokeStyle = root.baselineColor
            ctx.globalAlpha = 0.35
            ctx.lineWidth = 1
            for (let gx = 1; gx < 6; gx++) {
                const xPos = Math.round((width / 6) * gx)
                ctx.beginPath()
                ctx.moveTo(xPos, 6)
                ctx.lineTo(xPos, height - 6)
                ctx.stroke()
            }

            // Center reference axis
            ctx.globalAlpha = 0.75
            ctx.beginPath()
            ctx.moveTo(0, midY)
            ctx.lineTo(width, midY)
            ctx.stroke()
            ctx.globalAlpha = 1.0

            const gap = 4
            const barWidth = Math.max(3, (width - (root.maxBars - 1) * gap) / root.maxBars)
            const count = root.samples.length

            if (count === 0) {
                // Quiet resting waveform dots matching the web canvas idle state
                ctx.fillStyle = root.baselineColor
                ctx.globalAlpha = 0.85
                for (let i = 0; i < root.maxBars; i++) {
                    const x = i * (barWidth + gap)
                    const h = 4 + 3 * Math.abs(Math.sin(i * 0.45))
                    ctx.beginPath()
                    ctx.roundedRect(x, midY - h / 2, barWidth, h, barWidth / 2, barWidth / 2)
                    ctx.fill()
                }
                ctx.globalAlpha = 1.0
                return
            }

            ctx.fillStyle = root.barColor
            for (let i = 0; i < count; i++) {
                const amp = root.samples[i]
                const barH = Math.max(6, amp * (height - 16))
                const x = width - (count - i) * (barWidth + gap)
                const y = midY - barH / 2
                ctx.beginPath()
                ctx.roundedRect(x, y, barWidth, barH, barWidth / 2, barWidth / 2)
                ctx.fill()
            }
        }
    }
}
`;

  const mainQml = `import QtQuick
import QtQuick.Controls
import QtQuick.Controls.Material
import QtQuick.Layouts

ApplicationWindow {
    id: window
    width: 1120
    height: 740
    minimumWidth: 360
    minimumHeight: 620
    visible: true
    title: qsTr("Sona Recorder")

    readonly property bool compactLayout: recorderBackend.isAndroid || width < 760
    readonly property bool wideDesktop: !compactLayout && width >= 920
    property int currentTab: 0 // 0 = Recorder, 1 = Library

    Material.theme: MaterialTheme.darkMode ? Material.Dark : Material.Light
    Material.primary: MaterialTheme.primary
    Material.accent: MaterialTheme.primary
    color: MaterialTheme.surface

    Component.onCompleted: {
        MaterialTheme.seedId = recorderBackend.themeSeedId
        MaterialTheme.followSystemTheme = recorderBackend.followSystemTheme
        MaterialTheme.manualDarkMode = recorderBackend.manualDarkMode
    }

    Connections {
        target: recorderBackend
        function onThemeSettingsChanged() {
            MaterialTheme.seedId = recorderBackend.themeSeedId
            MaterialTheme.followSystemTheme = recorderBackend.followSystemTheme
            MaterialTheme.manualDarkMode = recorderBackend.manualDarkMode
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
        implicitHeight: window.compactLayout ? 56 : 64
        color: MaterialTheme.surface

        Rectangle {
            anchors.bottom: parent.bottom
            width: parent.width
            height: 1
            color: MaterialTheme.outlineVariant
        }

        RowLayout {
            anchors.fill: parent
            anchors.leftMargin: window.compactLayout ? 16 : 28
            anchors.rightMargin: window.compactLayout ? 12 : 24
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
                    font.pixelSize: 19
                    font.weight: Font.Bold
                    color: MaterialTheme.onSurface
                }
            }

            Item { Layout.fillWidth: true }

            // Clean Desktop Navigation Tabs (hidden on compact / Android)
            RowLayout {
                visible: !window.compactLayout
                spacing: 28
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
                        implicitWidth: navText.implicitWidth + 8

                        MouseArea {
                            anchors.fill: parent
                            cursorShape: Qt.PointingHandCursor
                            onClicked: window.currentTab = desktopNavItem.modelData.index
                        }

                        Label {
                            id: navText
                            anchors.centerIn: parent
                            text: desktopNavItem.modelData.label
                            font.pixelSize: 14
                            font.weight: desktopNavItem.active ? Font.DemiBold : Font.Medium
                            color: desktopNavItem.active ? MaterialTheme.primary : MaterialTheme.onSurfaceVariant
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
                    width: 42
                    height: 42
                    radius: 21
                    color: themeBtnArea.containsMouse ? MaterialTheme.surfaceContainer : "transparent"

                    SonaIcon {
                        anchors.centerIn: parent
                        name: MaterialTheme.darkMode ? "sun" : "moon"
                        size: 20
                        color: MaterialTheme.onSurfaceVariant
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
                    width: 42
                    height: 42
                    radius: 21
                    color: settingsBtnArea.containsMouse ? MaterialTheme.surfaceContainer : "transparent"

                    SonaIcon {
                        anchors.centerIn: parent
                        name: "settings"
                        size: 20
                        color: MaterialTheme.onSurfaceVariant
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
                implicitHeight: recorderGrid.implicitHeight + (window.compactLayout ? 32 : 48)

                GridLayout {
                    id: recorderGrid
                    anchors.left: parent.left
                    anchors.right: parent.right
                    anchors.top: parent.top
                    anchors.leftMargin: window.compactLayout ? 16 : 28
                    anchors.rightMargin: window.compactLayout ? 16 : 28
                    anchors.topMargin: window.compactLayout ? 20 : 28
                    columns: window.wideDesktop ? 12 : 1
                    columnSpacing: 28
                    rowSpacing: 24

                    // Left Dominant Focal Anchor: Material 3 Recording Deck
                    Rectangle {
                        Layout.fillWidth: true
                        Layout.columnSpan: window.wideDesktop ? 7 : 1
                        Layout.alignment: Qt.AlignTop
                        implicitHeight: deckCol.implicitHeight + (window.compactLayout ? 52 : 68)
                        radius: MaterialTheme.radiusExtraLarge
                        color: MaterialTheme.surfaceContainerLow

                        ColumnLayout {
                            id: deckCol
                            anchors.left: parent.left
                            anchors.right: parent.right
                            anchors.top: parent.top
                            anchors.leftMargin: window.compactLayout ? 20 : 32
                            anchors.rightMargin: window.compactLayout ? 20 : 32
                            anchors.topMargin: window.compactLayout ? 30 : 38
                            spacing: 18

                            // Top Quiet Status & Format Metadata
                            RowLayout {
                                Layout.fillWidth: true
                                spacing: 8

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

                                Item { Layout.fillWidth: true }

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
                                    elide: Text.ElideRight
                                    Layout.maximumWidth: window.compactLayout ? 210 : 360
                                }
                            }

                            // Large Centered Monospace Timer + Destination
                            ColumnLayout {
                                Layout.fillWidth: true
                                Layout.topMargin: 6
                                Layout.bottomMargin: 6
                                spacing: 6

                                Label {
                                    Layout.alignment: Qt.AlignHCenter
                                    text: MaterialTheme.formatTimer(recorderBackend.elapsedMs)
                                    font.family: "monospace"
                                    font.pixelSize: window.compactLayout ? 50 : 62
                                    font.weight: Font.Medium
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
                                spacing: 10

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
                                implicitHeight: errLabel.implicitHeight + 18

                                Label {
                                    id: errLabel
                                    anchors.fill: parent
                                    anchors.margins: 10
                                    wrapMode: Text.Wrap
                                    font.pixelSize: 12
                                    color: MaterialTheme.onRecordContainer
                                    text: recorderBackend.errorMessage
                                }
                            }

                            // Opt-in Live Transcript Toggle
                            Rectangle {
                                Layout.fillWidth: true
                                Layout.topMargin: 2
                                radius: 18
                                color: MaterialTheme.surface
                                implicitHeight: liveToggleRow.implicitHeight + 18

                                RowLayout {
                                    id: liveToggleRow
                                    anchors.fill: parent
                                    anchors.leftMargin: 14
                                    anchors.rightMargin: 14
                                    anchors.topMargin: 9
                                    anchors.bottomMargin: 9
                                    spacing: 12

                                    Rectangle {
                                        width: 34
                                        height: 34
                                        radius: 17
                                        color: whisperTranscriber.liveEnabled
                                               ? MaterialTheme.primaryContainer
                                               : MaterialTheme.surfaceContainer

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
                                        spacing: 2
                                        Label {
                                            text: qsTr("Live transcript")
                                            font.pixelSize: 14
                                            font.weight: Font.DemiBold
                                            color: MaterialTheme.onSurface
                                        }
                                        Label {
                                            text: whisperTranscriber.liveEnabled
                                                  ? (qsTr("Whisper (%1) · On-device · Refines on save").arg(whisperTranscriber.activeModelId))
                                                  : qsTr("Opt-in · 100% local speech-to-text while recording")
                                            font.pixelSize: 11
                                            color: MaterialTheme.onSurfaceVariant
                                            elide: Text.ElideRight
                                            Layout.fillWidth: true
                                        }
                                    }

                                    // Material 3 Switch Pill
                                    Rectangle {
                                        width: 48
                                        height: 28
                                        radius: 14
                                        color: whisperTranscriber.liveEnabled ? MaterialTheme.primary : MaterialTheme.surfaceContainerHigh
                                        border.color: whisperTranscriber.liveEnabled ? MaterialTheme.primary : MaterialTheme.outline
                                        border.width: whisperTranscriber.liveEnabled ? 0 : 1

                                        Rectangle {
                                            width: 20
                                            height: 20
                                            radius: 10
                                            anchors.verticalCenter: parent.verticalCenter
                                            x: whisperTranscriber.liveEnabled ? (parent.width - width - 4) : 4
                                            color: whisperTranscriber.liveEnabled ? MaterialTheme.onPrimary : MaterialTheme.outline
                                            Behavior on x { NumberAnimation { duration: 140 } }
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

                            // Ergonomic Material 3 Thumb-Zone Controls Dock
                            Item {
                                Layout.fillWidth: true
                                Layout.topMargin: 6
                                implicitHeight: (recorderBackend.recording || recorderBackend.paused)
                                                ? activeControlsFlow.implicitHeight
                                                : 64

                                // Idle CTA: Wide Pill Start Recording Button
                                Rectangle {
                                    visible: !recorderBackend.recording && !recorderBackend.paused
                                    anchors.centerIn: parent
                                    width: Math.max(216, startRecRow.implicitWidth + 48)
                                    height: 60
                                    radius: 28
                                    color: MaterialTheme.record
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
                                        cursorShape: Qt.PointingHandCursor
                                        onClicked: recorderBackend.startRecording()
                                    }
                                }

                                // Active Session Pill Controls: Discard, Pause/Resume, Stop & Save, Mark
                                Flow {
                                    id: activeControlsFlow
                                    visible: recorderBackend.recording || recorderBackend.paused
                                    anchors.horizontalCenter: parent.horizontalCenter
                                    width: Math.min(parent.width, implicitWidth)
                                    spacing: 10

                                    // Discard Pill
                                    Rectangle {
                                        height: 48
                                        width: discardRow.implicitWidth + 28
                                        radius: 24
                                        color: discardMouse.containsMouse ? MaterialTheme.recordContainer : MaterialTheme.surfaceContainer

                                        RowLayout {
                                            id: discardRow
                                            anchors.centerIn: parent
                                            spacing: 6
                                            SonaIcon {
                                                name: "trash"
                                                size: 16
                                                color: discardMouse.containsMouse ? MaterialTheme.onRecordContainer : MaterialTheme.onSurfaceVariant
                                            }
                                            Label {
                                                text: qsTr("Discard")
                                                font.pixelSize: 13
                                                font.weight: Font.Medium
                                                color: discardMouse.containsMouse ? MaterialTheme.onRecordContainer : MaterialTheme.onSurfaceVariant
                                            }
                                        }

                                        MouseArea {
                                            id: discardMouse
                                            anchors.fill: parent
                                            hoverEnabled: true
                                            cursorShape: Qt.PointingHandCursor
                                            onClicked: recorderBackend.discardRecording()
                                        }
                                    }

                                    // Pause / Resume Pill
                                    Rectangle {
                                        height: 48
                                        width: pauseRow.implicitWidth + 28
                                        radius: 24
                                        color: MaterialTheme.primaryContainer

                                        RowLayout {
                                            id: pauseRow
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
                                            anchors.fill: parent
                                            cursorShape: Qt.PointingHandCursor
                                            onClicked: recorderBackend.paused
                                                       ? recorderBackend.resumeRecording()
                                                       : recorderBackend.pauseRecording()
                                        }
                                    }

                                    // Stop & Save Primary Pill
                                    Rectangle {
                                        height: 52
                                        width: saveRow.implicitWidth + 36
                                        radius: 24
                                        color: MaterialTheme.primary
                                        scale: saveMouse.pressed ? 0.97 : 1.0
                                        Behavior on scale { NumberAnimation { duration: 100 } }

                                        RowLayout {
                                            id: saveRow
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
                                            id: saveMouse
                                            anchors.fill: parent
                                            cursorShape: Qt.PointingHandCursor
                                            onClicked: recorderBackend.stopAndSave()
                                        }
                                    }

                                    // Mark Pill
                                    Rectangle {
                                        height: 48
                                        width: markRow.implicitWidth + 28
                                        radius: 24
                                        color: markMouse.containsMouse ? MaterialTheme.surfaceContainerHigh : MaterialTheme.surfaceContainer

                                        RowLayout {
                                            id: markRow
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
                                            id: markMouse
                                            anchors.fill: parent
                                            hoverEnabled: true
                                            cursorShape: Qt.PointingHandCursor
                                            onClicked: recorderBackend.addMarker("")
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
                                            text: qsTr("Live Transcript") + " · " + whisperTranscriber.activeModelId.toUpperCase()
                                            font.pixelSize: 12
                                            font.weight: Font.DemiBold
                                            color: MaterialTheme.onSurface
                                            Layout.fillWidth: true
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
                                        Layout.preferredHeight: Math.min(132, Math.max(46, liveBodyLabel.implicitHeight + 6))
                                        clip: true
                                        contentWidth: width
                                        contentHeight: liveBodyLabel.implicitHeight
                                        boundsBehavior: Flickable.StopAtBounds

                                        Label {
                                            id: liveBodyLabel
                                            width: liveTextScroll.width
                                            wrapMode: Text.Wrap
                                            lineHeight: 1.4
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
                                Layout.topMargin: 10
                                height: 1
                                color: MaterialTheme.outlineVariant
                                opacity: 0.7
                            }

                            RowLayout {
                                Layout.fillWidth: true
                                Label {
                                    text: recorderBackend.platformLabel
                                    font.pixelSize: 12
                                    color: MaterialTheme.onSurfaceVariant
                                    elide: Text.ElideRight
                                    Layout.fillWidth: true
                                }
                                Label {
                                    text: qsTr("Palette: ") + MaterialTheme.seedName
                                    font.pixelSize: 12
                                    color: MaterialTheme.onSurfaceVariant
                                }
                            }
                        }
                    }

                    // Right Column (or Below on Mobile): Recent Recordings
                    ColumnLayout {
                        Layout.fillWidth: true
                        Layout.columnSpan: window.wideDesktop ? 5 : 1
                        Layout.alignment: Qt.AlignTop
                        spacing: 14

                        RowLayout {
                            Layout.fillWidth: true

                            Label {
                                text: qsTr("Recent Recordings")
                                font.pixelSize: 18
                                font.weight: Font.DemiBold
                                color: MaterialTheme.onSurface
                            }

                            Item { Layout.fillWidth: true }

                            MouseArea {
                                implicitWidth: viewAllLabel.implicitWidth
                                implicitHeight: 32
                                cursorShape: Qt.PointingHandCursor
                                onClicked: window.currentTab = 1

                                Label {
                                    id: viewAllLabel
                                    anchors.verticalCenter: parent.verticalCenter
                                    text: qsTr("View all") + " (" + recordingModel.totalCount + ")"
                                    font.pixelSize: 13
                                    font.weight: Font.DemiBold
                                    color: MaterialTheme.primary
                                }
                            }
                        }

                        // Empty Recent Recordings Card
                        Rectangle {
                            visible: recordingModel.count === 0
                            Layout.fillWidth: true
                            radius: MaterialTheme.radiusLarge
                            color: MaterialTheme.surfaceContainerLow
                            implicitHeight: 128

                            ColumnLayout {
                                anchors.centerIn: parent
                                width: parent.width - 40
                                spacing: 6

                                Label {
                                    Layout.alignment: Qt.AlignHCenter
                                    text: qsTr("No recordings yet")
                                    font.pixelSize: 14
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

                        // Up to 3 Recent Interactive Cards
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

                                readonly property bool isCurrent: recorderBackend.activePlaybackPath === filePath

                                visible: index < 3
                                Layout.fillWidth: true
                                implicitHeight: visible ? (recentRow.implicitHeight + 28) : 0
                                radius: 22
                                color: isCurrent ? MaterialTheme.primaryContainer : MaterialTheme.surfaceContainerLow

                                MouseArea {
                                    anchors.fill: parent
                                    cursorShape: Qt.PointingHandCursor
                                    onClicked: {
                                        recordingsPage.openDetail(recentCard.filePath)
                                        window.currentTab = 1
                                    }
                                }

                                RowLayout {
                                    id: recentRow
                                    anchors.left: parent.left
                                    anchors.right: parent.right
                                    anchors.verticalCenter: parent.verticalCenter
                                    anchors.margins: 14
                                    spacing: 12

                                    Rectangle {
                                        width: 42
                                        height: 42
                                        radius: 21
                                        color: recentCard.isCurrent ? MaterialTheme.primary : MaterialTheme.secondaryContainer

                                        SonaIcon {
                                            anchors.centerIn: parent
                                            name: (recentCard.isCurrent && recorderBackend.playing) ? "pause" : "play"
                                            size: 16
                                            color: recentCard.isCurrent ? MaterialTheme.onPrimary : MaterialTheme.onSecondaryContainer
                                        }

                                        MouseArea {
                                            anchors.fill: parent
                                            cursorShape: Qt.PointingHandCursor
                                            onClicked: recorderBackend.togglePlayback(recentCard.filePath)
                                        }
                                    }

                                    ColumnLayout {
                                        Layout.fillWidth: true
                                        spacing: 3

                                        RowLayout {
                                            Layout.fillWidth: true
                                            spacing: 6
                                            Label {
                                                text: recentCard.title
                                                font.pixelSize: 14
                                                font.weight: Font.DemiBold
                                                color: MaterialTheme.onSurface
                                                elide: Text.ElideRight
                                                Layout.fillWidth: true
                                            }
                                            SonaIcon {
                                                visible: recentCard.starred
                                                name: "star"
                                                filled: true
                                                size: 13
                                                color: MaterialTheme.primary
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

                                    SonaIcon {
                                        name: "chevron-right"
                                        size: 16
                                        color: MaterialTheme.onSurfaceVariant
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
        implicitHeight: 64
        color: MaterialTheme.surfaceContainerLow

        Rectangle {
            anchors.top: parent.top
            width: parent.width
            height: 1
            color: MaterialTheme.outlineVariant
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
                        spacing: 3

                        Rectangle {
                            Layout.alignment: Qt.AlignHCenter
                            width: 64
                            height: 30
                            radius: 15
                            color: bottomTabItem.active ? MaterialTheme.primaryContainer : "transparent"

                            SonaIcon {
                                anchors.centerIn: parent
                                name: bottomTabItem.modelData.icon
                                size: 18
                                color: bottomTabItem.active
                                       ? MaterialTheme.onPrimaryContainer
                                       : MaterialTheme.onSurfaceVariant
                            }
                        }

                        Label {
                            Layout.alignment: Qt.AlignHCenter
                            text: bottomTabItem.modelData.label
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
                        color: MaterialTheme.onSurface
                        Layout.fillWidth: true
                    }

                    // Circular Search Icon Button
                    Rectangle {
                        width: 44
                        height: 44
                        radius: 22
                        color: root.mobileSearchOpen ? MaterialTheme.primaryContainer : MaterialTheme.surfaceContainer

                        SonaIcon {
                            anchors.centerIn: parent
                            name: "search"
                            size: 19
                            color: root.mobileSearchOpen ? MaterialTheme.onPrimaryContainer : MaterialTheme.onSurface
                        }

                        MouseArea {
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
                        color: viewPopup.opened ? MaterialTheme.primaryContainer : MaterialTheme.surfaceContainer

                        SonaIcon {
                            anchors.centerIn: parent
                            name: "grid"
                            size: 19
                            color: viewPopup.opened ? MaterialTheme.onPrimaryContainer : MaterialTheme.onSurface
                        }

                        MouseArea {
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
                            anchors.fill: parent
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
                                Layout.fillWidth: true
                                placeholderText: qsTr("Search by title or format")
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
                                    color: active ? MaterialTheme.surfaceElevated : "transparent"

                                    Label {
                                        id: fLbl
                                        anchors.centerIn: parent
                                        text: fPill.modelData.label
                                        font.pixelSize: 12
                                        font.weight: Font.DemiBold
                                        color: fPill.active ? MaterialTheme.onSurface : MaterialTheme.onSurfaceVariant
                                    }

                                    MouseArea {
                                        anchors.fill: parent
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
                        color: viewPopup.opened ? MaterialTheme.primaryContainer : MaterialTheme.surfaceContainerLow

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
                            anchors.fill: parent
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
                implicitHeight: emptyCol.implicitHeight + 56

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

                        Label {
                            id: resetLbl
                            anchors.centerIn: parent
                            text: qsTr("Reset filters")
                            font.pixelSize: 12
                            font.weight: Font.DemiBold
                            color: MaterialTheme.onPrimary
                        }

                        MouseArea {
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

                    width: ListView.view.width
                    implicitHeight: root.briefView ? (briefRowLayout.implicitHeight + 26) : (expandedCol.implicitHeight + 32)
                    radius: root.briefView ? MaterialTheme.radiusMedium : MaterialTheme.radiusLarge
                    color: isCurrent ? MaterialTheme.primaryContainer : MaterialTheme.surfaceContainerLow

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

                            SonaIcon {
                                anchors.centerIn: parent
                                name: card.isItemPlaying ? "pause" : "play"
                                size: 16
                                color: card.isCurrent ? MaterialTheme.onPrimary : MaterialTheme.onSecondaryContainer
                            }

                            MouseArea {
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

                                // Star icon right next to title (no "Starred" text)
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
                                    text: card.formatLabel
                                    font.pixelSize: 12
                                    color: MaterialTheme.onSurfaceVariant
                                }

                                Label {
                                    visible: card.clipTranscript.length > 0
                                    text: "·"
                                    font.pixelSize: 12
                                    color: MaterialTheme.onSurfaceVariant
                                }

                                RowLayout {
                                    visible: card.clipTranscript.length > 0
                                    spacing: 4
                                    SonaIcon {
                                        name: "file-text"
                                        size: 12
                                        color: MaterialTheme.primary
                                    }
                                    Label {
                                        text: qsTr("Transcript")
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
                        anchors.margins: 16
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

                                SonaIcon {
                                    anchors.centerIn: parent
                                    name: card.isItemPlaying ? "pause" : "play"
                                    size: 17
                                    color: card.isCurrent ? MaterialTheme.onPrimary : MaterialTheme.onSecondaryContainer
                                }

                                MouseArea {
                                    anchors.fill: parent
                                    cursorShape: Qt.PointingHandCursor
                                    onClicked: recorderBackend.togglePlayback(card.filePath)
                                }
                            }

                            ColumnLayout {
                                Layout.fillWidth: true
                                spacing: 3

                                // Inline Rename Editor
                                RowLayout {
                                    visible: root.editingPath === card.filePath
                                    Layout.fillWidth: true
                                    spacing: 6

                                    TextField {
                                        id: inlineRenameField
                                        Layout.fillWidth: true
                                        text: card.title
                                        font.pixelSize: 14
                                        color: MaterialTheme.onSurface
                                        onAccepted: {
                                            recorderBackend.renameRecording(card.filePath, text)
                                            root.editingPath = ""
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

                        // Interactive Seekable Waveform Bar
                        Item {
                            Layout.fillWidth: true
                            Layout.preferredHeight: 40

                            Canvas {
                                id: cardWave
                                anchors.fill: parent
                                antialiasing: true

                                property real ratio: card.progressRatio
                                property var barPeaks: card.peaks
                                property color playedColor: MaterialTheme.primary
                                property color restColor: MaterialTheme.outlineVariant

                                onRatioChanged: requestPaint()
                                onBarPeaksChanged: requestPaint()
                                onPlayedColorChanged: requestPaint()
                                onRestColorChanged: requestPaint()
                                onWidthChanged: requestPaint()
                                onVisibleChanged: if (visible) requestPaint()

                                onPaint: {
                                    const ctx = getContext("2d")
                                    ctx.reset()
                                    ctx.clearRect(0, 0, width, height)
                                    const arr = barPeaks || []
                                    const n = arr.length
                                    if (n === 0) return
                                    const gap = 2.5
                                    const bw = Math.max(2, (width - (n - 1) * gap) / n)
                                    const midY = height / 2
                                    for (let i = 0; i < n; i++) {
                                        const h = Math.max(5, arr[i] * (height - 6))
                                        const x = i * (bw + gap)
                                        const isPlayed = card.isCurrent && (i / n) <= ratio
                                        ctx.fillStyle = isPlayed ? playedColor : restColor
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
                                                 : qsTr("Transcribing locally…"))
                                              : (card.clipTranscript.length > 0 ? qsTr("Re-transcribe") : qsTr("Transcribe"))
                                        font.pixelSize: 12
                                        font.weight: Font.DemiBold
                                        color: MaterialTheme.onPrimaryContainer
                                    }
                                }

                                MouseArea {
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
                            color: MaterialTheme.outlineVariant
                            opacity: 0.7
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
                            implicitHeight: transcriptCol.implicitHeight + 24

                            ColumnLayout {
                                id: transcriptCol
                                anchors.fill: parent
                                anchors.margins: 12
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
                                        text: qsTr("Transcript · Whisper ") + card.clipModelId + qsTr(" (On-device)")
                                        font.pixelSize: 11
                                        font.weight: Font.DemiBold
                                        color: MaterialTheme.onSurfaceVariant
                                        Layout.fillWidth: true
                                        elide: Text.ElideRight
                                    }

                                    Rectangle {
                                        height: 28
                                        width: copyRow.implicitWidth + 18
                                        radius: 14
                                        color: MaterialTheme.surfaceContainerLow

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
                                            anchors.fill: parent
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
                                    lineHeight: 1.35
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
                    color: MaterialTheme.surfaceContainerLow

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
                        anchors.fill: parent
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

                    SonaIcon {
                        anchors.centerIn: parent
                        name: "star"
                        filled: detailFlick.dStarred
                        size: 19
                        color: detailFlick.dStarred ? MaterialTheme.onPrimaryContainer : MaterialTheme.onSurfaceVariant
                    }

                    MouseArea {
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
                implicitHeight: detailPlayerCol.implicitHeight + 40

                ColumnLayout {
                    id: detailPlayerCol
                    anchors.fill: parent
                    anchors.margins: 20
                    spacing: 16

                    RowLayout {
                        Layout.fillWidth: true
                        spacing: 14

                        Rectangle {
                            width: 52
                            height: 52
                            radius: 26
                            color: detailFlick.dIsCurrent ? MaterialTheme.primary : MaterialTheme.primaryContainer

                            SonaIcon {
                                anchors.centerIn: parent
                                name: detailFlick.dIsPlaying ? "pause" : "play"
                                size: 22
                                color: detailFlick.dIsCurrent ? MaterialTheme.onPrimary : MaterialTheme.onPrimaryContainer
                            }

                            MouseArea {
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
                                color: MaterialTheme.onSurface
                            }

                            Label {
                                text: detailFlick.dModified + " · " + (recorderBackend.isAndroid ? "Android" : "Debian")
                                font.pixelSize: 13
                                color: MaterialTheme.onSurfaceVariant
                            }
                        }
                    }

                    // Tall Full-Width Seekable Waveform
                    Rectangle {
                        Layout.fillWidth: true
                        Layout.preferredHeight: 56
                        radius: 16
                        color: MaterialTheme.surface

                        Canvas {
                            id: detailWave
                            anchors.fill: parent
                            anchors.margins: 10
                            antialiasing: true

                            property real ratio: detailFlick.dProgressRatio
                            property var barPeaks: detailFlick.dPeaks
                            property color playedColor: MaterialTheme.primary
                            property color restColor: MaterialTheme.outlineVariant

                            onRatioChanged: requestPaint()
                            onBarPeaksChanged: requestPaint()
                            onPlayedColorChanged: requestPaint()
                            onRestColorChanged: requestPaint()
                            onWidthChanged: requestPaint()
                            onVisibleChanged: if (visible) requestPaint()

                            onPaint: {
                                const ctx = getContext("2d")
                                ctx.reset()
                                ctx.clearRect(0, 0, width, height)
                                const arr = barPeaks || []
                                const n = arr.length
                                if (n === 0) return
                                const gap = 3
                                const bw = Math.max(2, (width - (n - 1) * gap) / n)
                                const midY = height / 2
                                for (let i = 0; i < n; i++) {
                                    const h = Math.max(6, arr[i] * (height - 4))
                                    const x = i * (bw + gap)
                                    const isPlayed = detailFlick.dIsCurrent && (i / n) <= ratio
                                    ctx.fillStyle = isPlayed ? playedColor : restColor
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
                            height: 36
                            width: detTransRow.implicitWidth + 26
                            radius: 18
                            color: MaterialTheme.primaryContainer

                            RowLayout {
                                id: detTransRow
                                anchors.centerIn: parent
                                spacing: 6
                                SonaIcon { name: "file-text"; size: 15; color: MaterialTheme.onPrimaryContainer }
                                Label {
                                    text: detailFlick.dIsTranscribing
                                          ? (whisperTranscriber.downloading
                                             ? qsTr("Downloading… ") + whisperTranscriber.downloadProgress + "%"
                                             : qsTr("Transcribing locally…"))
                                          : (detailFlick.dTranscript.length > 0 ? qsTr("Re-transcribe") : qsTr("Transcribe"))
                                    font.pixelSize: 12
                                    font.weight: Font.DemiBold
                                    color: MaterialTheme.onPrimaryContainer
                                }
                            }

                            MouseArea {
                                anchors.fill: parent
                                enabled: !whisperTranscriber.busy
                                cursorShape: Qt.PointingHandCursor
                                onClicked: root.requestTranscribe(root.detailPath, detailFlick.dTitle)
                            }
                        }

                        Rectangle {
                            height: 36
                            width: detModelLbl.implicitWidth + 24
                            radius: 18
                            color: MaterialTheme.surfaceContainer

                            Label {
                                id: detModelLbl
                                anchors.centerIn: parent
                                text: whisperTranscriber.hasInstalledModel
                                      ? qsTr("Model: Whisper ") + whisperTranscriber.activeModelId
                                      : qsTr("Whisper models")
                                font.pixelSize: 12
                                font.weight: Font.Medium
                                color: MaterialTheme.onSurfaceVariant
                            }

                            MouseArea {
                                anchors.fill: parent
                                enabled: !whisperTranscriber.busy
                                cursorShape: Qt.PointingHandCursor
                                onClicked: root.requestWhisperSetup(root.detailPath, detailFlick.dTitle)
                            }
                        }

                        Rectangle {
                            height: 36
                            width: detDelRow.implicitWidth + 22
                            radius: 18
                            color: MaterialTheme.recordContainer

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
                implicitHeight: metaCardCol.implicitHeight + 40

                ColumnLayout {
                    id: metaCardCol
                    anchors.fill: parent
                    anchors.margins: 20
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
                implicitHeight: detTransCardCol.implicitHeight + 40

                ColumnLayout {
                    id: detTransCardCol
                    anchors.fill: parent
                    anchors.margins: 20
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
                                    text: qsTr("Processed locally via whisper.cpp")
                                    font.pixelSize: 12
                                    color: MaterialTheme.onSurfaceVariant
                                }
                            }
                        }

                        Rectangle {
                            height: 36
                            width: detCopyRow.implicitWidth + 24
                            radius: 18
                            color: MaterialTheme.surfaceContainer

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
                                anchors.fill: parent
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

        background: Rectangle {
            radius: MaterialTheme.radiusLarge
            color: MaterialTheme.surface
            border.color: MaterialTheme.outlineVariant
            border.width: 1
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
                color: MaterialTheme.outlineVariant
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

        Overlay.modal: Rectangle { color: "#73000000" }

        background: Rectangle {
            radius: MaterialTheme.radiusExtraLarge
            color: MaterialTheme.surface
            border.color: MaterialTheme.outlineVariant
            border.width: root.compactLayout ? 0 : 1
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
                color: MaterialTheme.outlineVariant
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

Popup {
    id: root
    property bool compactLayout: false
    property string activeTab: "audio" // "audio" | "appearance" | "about"
    property string aboutSubpage: ""   // "" | "storage" | "about-app" | "license"

    readonly property real overlayW: parent ? parent.width : 420
    readonly property real overlayH: parent ? parent.height : 720

    modal: true
    closePolicy: Popup.CloseOnEscape | Popup.CloseOnPressOutside
    parent: Overlay.overlay
    width: compactLayout ? overlayW : Math.min(overlayW - 32, 510)
    height: Math.min(overlayH * 0.88, sheetContent.implicitHeight + 48)
    x: (overlayW - width) / 2
    y: compactLayout ? (overlayH - height) : ((overlayH - height) / 2)
    padding: 0

    onClosed: root.aboutSubpage = ""

    Overlay.modal: Rectangle { color: "#73000000" }

    background: Rectangle {
        radius: MaterialTheme.radiusExtraLarge
        color: MaterialTheme.surface
        border.color: MaterialTheme.outlineVariant
        border.width: root.compactLayout ? 0 : 1
    }

    Flickable {
        anchors.fill: parent
        anchors.margins: 22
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
                color: MaterialTheme.surface
                border.color: MaterialTheme.outlineVariant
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
                            color: selected ? MaterialTheme.primaryContainer : "transparent"

                            Label {
                                anchors.centerIn: parent
                                text: tabPill.modelData.label
                                font.pixelSize: 14
                                font.weight: tabPill.selected ? Font.DemiBold : Font.Medium
                                color: tabPill.selected ? MaterialTheme.onPrimaryContainer : MaterialTheme.onSurfaceVariant
                            }

                            MouseArea {
                                anchors.fill: parent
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
                            implicitHeight: fmtCol.implicitHeight + 20
                            radius: 18
                            color: active ? MaterialTheme.primaryContainer : MaterialTheme.surfaceContainerLow

                            ColumnLayout {
                                id: fmtCol
                                anchors.fill: parent
                                anchors.margins: 12
                                spacing: 2
                                Label {
                                    text: fmtCard.modelData.label
                                    font.pixelSize: 14
                                    font.weight: Font.DemiBold
                                    color: fmtCard.active ? MaterialTheme.onPrimaryContainer : MaterialTheme.onSurface
                                }
                                Label {
                                    text: fmtCard.modelData.desc
                                    font.pixelSize: 12
                                    color: fmtCard.active ? MaterialTheme.onPrimaryContainer : MaterialTheme.onSurfaceVariant
                                    wrapMode: Text.Wrap
                                    Layout.fillWidth: true
                                    opacity: fmtCard.active ? 0.85 : 1.0
                                }
                            }

                            MouseArea {
                                anchors.fill: parent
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
                                color: active ? MaterialTheme.primaryContainer : MaterialTheme.surfaceContainerLow

                                Label {
                                    anchors.centerIn: parent
                                    text: srBtn.modelData.label
                                    font.pixelSize: 13
                                    font.weight: Font.DemiBold
                                    color: srBtn.active ? MaterialTheme.onPrimaryContainer : MaterialTheme.onSurfaceVariant
                                }

                                MouseArea {
                                    anchors.fill: parent
                                    cursorShape: Qt.PointingHandCursor
                                    onClicked: recorderBackend.sampleRate = srBtn.modelData.rate
                                }
                            }
                        }
                    }
                }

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

                    ComboBox {
                        Layout.fillWidth: true
                        model: recorderBackend.availableInputDevices
                        currentIndex: recorderBackend.selectedDeviceIndex
                        onActivated: (idx) => recorderBackend.selectedDeviceIndex = idx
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

                            // Material 3 Pill Switch
                            Rectangle {
                                width: 48
                                height: 28
                                radius: 14
                                color: MaterialTheme.followSystemTheme ? MaterialTheme.primary : MaterialTheme.outlineVariant

                                Rectangle {
                                    width: 20
                                    height: 20
                                    radius: 10
                                    anchors.verticalCenter: parent.verticalCenter
                                    x: MaterialTheme.followSystemTheme ? 24 : 4
                                    color: MaterialTheme.surface
                                    Behavior on x { NumberAnimation { duration: 140 } }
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
                                height: 46
                                radius: 16
                                color: active ? MaterialTheme.primaryContainer : MaterialTheme.surfaceContainerLow

                                RowLayout {
                                    anchors.fill: parent
                                    anchors.leftMargin: 14
                                    anchors.rightMargin: 12
                                    spacing: 10

                                    Rectangle {
                                        width: 16
                                        height: 16
                                        radius: 8
                                        color: seedBtn.modelData.swatch
                                    }

                                    Label {
                                        text: seedBtn.modelData.label
                                        font.pixelSize: 13
                                        font.weight: seedBtn.active ? Font.DemiBold : Font.Medium
                                        color: seedBtn.active ? MaterialTheme.onPrimaryContainer : MaterialTheme.onSurface
                                        elide: Text.ElideRight
                                        Layout.fillWidth: true
                                    }
                                }

                                MouseArea {
                                    anchors.fill: parent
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
                            color: MaterialTheme.darkMode ? MaterialTheme.primary : MaterialTheme.outlineVariant

                            Rectangle {
                                width: 20
                                height: 20
                                radius: 10
                                anchors.verticalCenter: parent.verticalCenter
                                x: MaterialTheme.darkMode ? 24 : 4
                                color: MaterialTheme.surface
                                Behavior on x { NumberAnimation { duration: 140 } }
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
            // TAB 3: ABOUT (grouped Material 3 list matching reference screenshot)
            // ========================
            Rectangle {
                visible: root.activeTab === "about" && root.aboutSubpage === ""
                Layout.fillWidth: true
                radius: MaterialTheme.radiusLarge
                color: MaterialTheme.surfaceContainerLow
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
                                color: aboutRowMouse.containsMouse ? MaterialTheme.surfaceContainer : "transparent"
                            }

                            Rectangle {
                                visible: aboutItem.index > 0
                                anchors.top: parent.top
                                anchors.left: parent.left
                                anchors.right: parent.right
                                height: 1
                                color: MaterialTheme.outlineVariant
                                opacity: 0.6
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

Popup {
    id: root
    property bool compactLayout: false
    property string targetPath: ""
    property string targetTitle: ""
    property string selectedModelId: "tiny"
    property bool liveSetupMode: false

    function openForRecording(filePath, title) {
        root.liveSetupMode = false
        root.targetPath = filePath
        root.targetTitle = title
        root.selectedModelId = whisperTranscriber.activeModelId || "tiny"
        root.open()
    }

    function openForLiveMode() {
        root.liveSetupMode = true
        root.targetPath = "__live__"
        root.targetTitle = ""
        root.selectedModelId = whisperTranscriber.hasInstalledModel ? (whisperTranscriber.activeModelId || "tiny") : "tiny"
        root.open()
    }

    readonly property real overlayW: parent ? parent.width : 420
    readonly property real overlayH: parent ? parent.height : 720

    modal: true
    closePolicy: whisperTranscriber.downloading ? Popup.NoAutoClose : (Popup.CloseOnEscape | Popup.CloseOnPressOutside)
    parent: Overlay.overlay
    width: compactLayout ? overlayW : Math.min(overlayW - 32, 510)
    height: Math.min(overlayH * 0.90, whisperCol.implicitHeight + 48)
    x: (overlayW - width) / 2
    y: compactLayout ? (overlayH - height) : ((overlayH - height) / 2)
    padding: 0

    Overlay.modal: Rectangle { color: "#73000000" }

    background: Rectangle {
        radius: MaterialTheme.radiusExtraLarge
        color: MaterialTheme.surface
        border.color: MaterialTheme.outlineVariant
        border.width: root.compactLayout ? 0 : 1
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
        anchors.margins: 22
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
                    spacing: 3
                    Label {
                        text: qsTr("On-Device Speech to Text")
                        font.pixelSize: 20
                        font.weight: Font.Bold
                        color: MaterialTheme.onSurface
                    }
                    Label {
                        text: root.liveSetupMode
                              ? qsTr("Enable live on-device speech-to-text during recording (Whisper Tiny recommended)")
                              : (root.targetTitle.length > 0
                                 ? qsTr("Transcribe \\"%1\\" offline with Whisper").arg(root.targetTitle)
                                 : qsTr("Choose a local Whisper model for offline transcription"))
                        font.pixelSize: 12
                        color: MaterialTheme.onSurfaceVariant
                        elide: Text.ElideRight
                        Layout.fillWidth: true
                    }
                }

                Rectangle {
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
                implicitHeight: privacyRow.implicitHeight + 24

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
                    { id: "tiny", name: "Whisper Tiny", size: "75 MB", speed: "Fastest", file: "ggml-tiny.bin", desc: qsTr("Lightweight model ideal for quick voice memos and older Android phones."), recommended: false },
                    { id: "base", name: "Whisper Base", size: "142 MB", speed: "Balanced", file: "ggml-base.bin", desc: qsTr("Best balance of transcription accuracy and offline speed on Debian & Android."), recommended: true },
                    { id: "small", name: "Whisper Small", size: "466 MB", speed: "Accurate", file: "ggml-small.bin", desc: qsTr("High-accuracy multilingual speech recognition for interviews and lectures."), recommended: false }
                ]

                delegate: Rectangle {
                    id: modelCard
                    required property var modelData
                    readonly property bool selected: root.selectedModelId === modelData.id
                    readonly property bool installed: whisperTranscriber.isModelInstalled(modelData.id)

                    Layout.fillWidth: true
                    implicitHeight: mCardRow.implicitHeight + 24
                    radius: 18
                    color: selected ? MaterialTheme.primaryContainer : MaterialTheme.surfaceContainerLow
                    border.color: selected ? MaterialTheme.primary : "transparent"
                    border.width: selected ? 1.5 : 0
                    opacity: whisperTranscriber.downloading ? 0.65 : 1.0

                    RowLayout {
                        id: mCardRow
                        anchors.fill: parent
                        anchors.margins: 12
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
                                    visible: modelCard.installed || modelCard.modelData.recommended
                                    text: modelCard.installed ? qsTr("· Installed locally") : qsTr("· Recommended")
                                    font.pixelSize: 11
                                    font.weight: Font.DemiBold
                                    color: MaterialTheme.primary
                                }
                            }
                        }
                    }

                    MouseArea {
                        anchors.fill: parent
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
                                    return root.liveSetupMode ? qsTr("Enable Live Transcript") : qsTr("Transcribe now")
                                }
                                return root.liveSetupMode ? qsTr("Download & Enable") : qsTr("Download & Transcribe")
                            }
                            font.pixelSize: 13
                            font.weight: Font.DemiBold
                            color: MaterialTheme.onPrimary
                        }
                    }

                    MouseArea {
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

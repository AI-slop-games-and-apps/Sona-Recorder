import QtQuick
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

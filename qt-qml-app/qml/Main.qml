import QtQuick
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

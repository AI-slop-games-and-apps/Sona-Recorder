import QtQuick
import QtQuick.Controls
import QtQuick.Controls.Material
import QtQuick.Layouts
import QtQuick.Window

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

    readonly property real dpr: Math.max(1.0, Math.min(4.0, Screen.devicePixelRatio || 1.0))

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
                                canvasSize: Qt.size(Math.max(1, Math.round(width * root.dpr)), Math.max(1, Math.round(height * root.dpr)))

                                property real ratio: card.progressRatio
                                property var barPeaks: card.peaks
                                property color playedColor: MaterialTheme.primary
                                property color restColor: MaterialTheme.outlineVariant
                                property real pixelRatio: root.dpr

                                onRatioChanged: requestPaint()
                                onBarPeaksChanged: requestPaint()
                                onPlayedColorChanged: requestPaint()
                                onRestColorChanged: requestPaint()
                                onPixelRatioChanged: requestPaint()
                                onWidthChanged: requestPaint()
                                onVisibleChanged: if (visible) requestPaint()

                                onPaint: {
                                    const ctx = getContext("2d")
                                    ctx.reset()
                                    ctx.scale(pixelRatio, pixelRatio)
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
                            canvasSize: Qt.size(Math.max(1, Math.round(width * root.dpr)), Math.max(1, Math.round(height * root.dpr)))

                            property real ratio: detailFlick.dProgressRatio
                            property var barPeaks: detailFlick.dPeaks
                            property color playedColor: MaterialTheme.primary
                            property color restColor: MaterialTheme.outlineVariant
                            property real pixelRatio: root.dpr

                            onRatioChanged: requestPaint()
                            onBarPeaksChanged: requestPaint()
                            onPlayedColorChanged: requestPaint()
                            onRestColorChanged: requestPaint()
                            onPixelRatioChanged: requestPaint()
                            onWidthChanged: requestPaint()
                            onVisibleChanged: if (visible) requestPaint()

                            onPaint: {
                                const ctx = getContext("2d")
                                ctx.reset()
                                ctx.scale(pixelRatio, pixelRatio)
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

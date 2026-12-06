import QtQuick
import QtQuick.Controls
import QtQuick.Controls.Material
import QtQuick.Layouts

Item {
    id: root

    property bool briefView: false
    property bool searchVisible: false
    property string sortMode: "newest"
    property string actionTargetPath: ""
    property string actionTargetTitle: ""
    property string pendingTranscribePath: ""
    property string detailPath: ""
    property string detailTitle: ""
    property string detailMeta: ""
    property string selectedModelId: "base"

    function requestTranscribe(filePath) {
        if (whisperTranscriber.hasInstalledModel) {
            whisperTranscriber.transcribeFile(filePath, whisperTranscriber.activeModelId)
        } else {
            root.pendingTranscribePath = filePath
            whisperSetupDialog.open()
        }
    }

    ColumnLayout {
        anchors.fill: parent
        anchors.margins: 20
        spacing: 14

        RowLayout {
            Layout.fillWidth: true
            ToolButton {
                visible: root.detailPath.length > 0
                text: qsTr("< Library")
                onClicked: root.detailPath = ""
            }
            Label {
                text: root.detailPath.length > 0 ? root.detailTitle : qsTr("Library")
                font.pixelSize: 24
                font.weight: Font.DemiBold
                color: MaterialTheme.onSurface
                elide: Text.ElideRight
                Layout.fillWidth: true
            }
            ToolButton {
                visible: root.detailPath.length === 0
                text: qsTr("Search")
                onClicked: root.searchVisible = !root.searchVisible
            }
            ToolButton {
                id: viewMenuButton
                visible: root.detailPath.length === 0
                text: qsTr("View")
                onClicked: viewMenu.open()
            }
        }

        // Detail Page opened on click from Brief view
        ColumnLayout {
            visible: root.detailPath.length > 0
            Layout.fillWidth: true
            Layout.fillHeight: true
            spacing: 14

            Rectangle {
                Layout.fillWidth: true
                radius: MaterialTheme.radiusLarge
                color: MaterialTheme.surfaceContainerLow
                implicitHeight: detailCol.implicitHeight + 32

                ColumnLayout {
                    id: detailCol
                    anchors.fill: parent
                    anchors.margins: 16
                    spacing: 12

                    Label {
                        text: root.detailMeta
                        font.pixelSize: 12
                        color: MaterialTheme.onSurfaceVariant
                    }

                    RowLayout {
                        spacing: 10
                        Button {
                            text: (recorderBackend.activePlaybackPath === root.detailPath && recorderBackend.playing)
                                ? qsTr("Pause") : qsTr("Play")
                            highlighted: true
                            onClicked: recorderBackend.togglePlayback(root.detailPath)
                        }
                        Button {
                            text: whisperTranscriber.busy ? qsTr("Transcribing...") : qsTr("Transcribe")
                            enabled: !whisperTranscriber.busy
                            onClicked: root.requestTranscribe(root.detailPath)
                        }
                    }

                    Label {
                        visible: whisperTranscriber.transcriptFor(root.detailPath).length > 0
                        Layout.fillWidth: true
                        wrapMode: Text.Wrap
                        text: whisperTranscriber.transcriptFor(root.detailPath)
                        color: MaterialTheme.onSurface
                    }
                }
            }

            Item { Layout.fillHeight: true }
        }

        TextField {
            visible: root.detailPath.length === 0 && root.searchVisible
            Layout.fillWidth: true
            placeholderText: qsTr("Search recordings")
        }

        ListView {
            visible: root.detailPath.length === 0
            Layout.fillWidth: true
            Layout.fillHeight: true
            clip: true
            spacing: root.briefView ? 8 : 12
            model: recordingModel

            delegate: Rectangle {
                required property string filePath
                required property string title
                required property string formatLabel
                required property int sizeBytes
                required property string modifiedText

                readonly property bool isCurrent: recorderBackend.activePlaybackPath === filePath
                readonly property string clipTranscript: whisperTranscriber.transcriptFor(filePath)

                width: ListView.view.width
                implicitHeight: delegateCol.implicitHeight + 28
                radius: root.briefView ? MaterialTheme.radiusMedium : MaterialTheme.radiusLarge
                color: isCurrent ? MaterialTheme.primaryContainer : MaterialTheme.surfaceContainerLow

                MouseArea {
                    anchors.fill: parent
                    onClicked: {
                        if (root.briefView) {
                            root.detailPath = filePath
                            root.detailTitle = title
                            root.detailMeta = formatLabel + " · " + Math.max(1, Math.round(sizeBytes / 1024)) + " KB · " + modifiedText
                        }
                    }
                    onPressAndHold: {
                        if (root.briefView) {
                            root.actionTargetPath = filePath
                            root.actionTargetTitle = title
                            itemActionMenu.open()
                        }
                    }
                }

                ColumnLayout {
                    id: delegateCol
                    anchors.left: parent.left
                    anchors.right: parent.right
                    anchors.top: parent.top
                    anchors.margins: 14
                    spacing: 8

                    RowLayout {
                        Layout.fillWidth: true
                        spacing: 12

                        RoundButton {
                            implicitWidth: 42
                            implicitHeight: 42
                            text: (isCurrent && recorderBackend.playing) ? "||" : ">"
                            Material.background: MaterialTheme.primary
                            Material.foreground: MaterialTheme.onPrimary
                            onClicked: recorderBackend.togglePlayback(filePath)
                        }

                        ColumnLayout {
                            Layout.fillWidth: true
                            spacing: 2

                            Label {
                                Layout.fillWidth: true
                                text: title
                                elide: Text.ElideRight
                                font.pixelSize: 15
                                font.weight: Font.DemiBold
                                color: MaterialTheme.onSurface
                            }

                            Label {
                                text: formatLabel + " · " + Math.max(1, Math.round(sizeBytes / 1024)) + " KB · " + modifiedText
                                font.pixelSize: 12
                                color: MaterialTheme.onSurfaceVariant
                            }
                        }

                        Button {
                            visible: !root.briefView
                            text: qsTr("Delete")
                            flat: true
                            onClicked: recorderBackend.deleteRecording(filePath)
                        }
                    }

                    // Small Transcribe button below waveform in Expanded view
                    RowLayout {
                        visible: !root.briefView
                        Layout.fillWidth: true
                        Button {
                            text: clipTranscript.length > 0 ? qsTr("Re-transcribe") : qsTr("Transcribe")
                            enabled: !whisperTranscriber.busy
                            onClicked: root.requestTranscribe(filePath)
                        }
                    }

                    // Completed local Whisper transcript at the bottom
                    Label {
                        visible: !root.briefView && clipTranscript.length > 0
                        Layout.fillWidth: true
                        wrapMode: Text.Wrap
                        font.pixelSize: 12
                        color: MaterialTheme.onSurface
                        text: clipTranscript
                    }
                }
            }
        }
    }

    // Fully-Local Whisper Model Download & Selection Dialog
    Dialog {
        id: whisperSetupDialog
        title: qsTr("On-Device Speech to Text")
        modal: true
        anchors.centerIn: parent
        width: Math.min(parent.width - 32, 420)
        standardButtons: Dialog.Cancel | Dialog.Ok

        ColumnLayout {
            width: parent.width
            spacing: 10

            Label {
                Layout.fillWidth: true
                wrapMode: Text.Wrap
                font.pixelSize: 12
                color: MaterialTheme.onSurfaceVariant
                text: qsTr("100% local via whisper.cpp — no audio is ever uploaded to the cloud. Select a GGML model to download once for offline transcription.")
            }

            RadioButton { text: qsTr("Whisper Tiny (75 MB · Fastest)"); checked: root.selectedModelId === "tiny"; onClicked: root.selectedModelId = "tiny" }
            RadioButton { text: qsTr("Whisper Base (142 MB · Recommended)"); checked: root.selectedModelId === "base"; onClicked: root.selectedModelId = "base" }
            RadioButton { text: qsTr("Whisper Small (466 MB · Highest accuracy)"); checked: root.selectedModelId === "small"; onClicked: root.selectedModelId = "small" }
        }

        onAccepted: whisperTranscriber.downloadAndTranscribe(root.selectedModelId, root.pendingTranscribePath)
    }

    Menu {
        id: viewMenu
        x: viewMenuButton.x - width + viewMenuButton.width
        y: viewMenuButton.y + viewMenuButton.height

        MenuItem { text: qsTr("Sort: Newest first"); checkable: true; checked: root.sortMode === "newest"; onTriggered: root.sortMode = "newest" }
        MenuItem { text: qsTr("Sort: Longest first"); checkable: true; checked: root.sortMode === "longest"; onTriggered: root.sortMode = "longest" }
        MenuItem { text: qsTr("Sort: Name (A–Z)"); checkable: true; checked: root.sortMode === "name"; onTriggered: root.sortMode = "name" }
        MenuSeparator {}
        MenuItem { text: qsTr("Brief view"); checkable: true; checked: root.briefView; onTriggered: root.briefView = true }
        MenuItem { text: qsTr("Expanded view"); checkable: true; checked: !root.briefView; onTriggered: root.briefView = false }
    }

    Menu {
        id: itemActionMenu
        anchors.centerIn: parent
        MenuItem { text: qsTr("Rename") }
        MenuItem { text: qsTr("Download") }
        MenuItem {
            text: qsTr("Delete")
            onTriggered: recorderBackend.deleteRecording(root.actionTargetPath)
        }
    }
}

import QtQuick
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
                                    ? qsTr("Transcribe \"%1\" offline with Whisper").arg(root.targetTitle)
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

import QtQuick
import QtQuick.Controls
import QtQuick.Controls.Material
import QtQuick.Layouts

ApplicationWindow {
    id: window
    width: 1040
    height: 700
    minimumWidth: 360
    minimumHeight: 640
    visible: true
    title: qsTr("Sona Recorder")

    readonly property bool compactLayout: recorderBackend.isAndroid || width < 720
    property int currentTab: 0 // 0 = Record, 1 = Recordings

    Material.theme: MaterialTheme.darkMode ? Material.Dark : Material.Light
    Material.primary: MaterialTheme.primary
    Material.accent: MaterialTheme.primary
    color: MaterialTheme.surface

    function formatTimer(ms) {
        const totalSec = Math.floor(ms / 1000)
        const min = Math.floor(totalSec / 60)
        const sec = totalSec % 60
        const tenths = Math.floor((ms % 1000) / 100)
        return String(min).padStart(2, "0") + ":" + String(sec).padStart(2, "0") + "." + tenths
    }

    header: ToolBar {
        Material.elevation: 0
        background: Rectangle {
            color: MaterialTheme.surface
            Rectangle {
                anchors.bottom: parent.bottom
                width: parent.width
                height: 1
                color: MaterialTheme.outlineVariant
            }
        }

        RowLayout {
            anchors.fill: parent
            anchors.leftMargin: 20
            anchors.rightMargin: 16
            spacing: 12

            Label {
                text: qsTr("Sona Recorder")
                font.pixelSize: 20
                font.weight: Font.DemiBold
                color: MaterialTheme.onSurface
            }

            Item { Layout.fillWidth: true }

            Label {
                visible: !window.compactLayout
                text: recorderBackend.platformLabel
                font.pixelSize: 13
                color: MaterialTheme.onSurfaceVariant
            }

            ToolButton {
                text: MaterialTheme.darkMode ? qsTr("Light") : qsTr("Dark")
                onClicked: {
                    MaterialTheme.followSystemTheme = false
                    MaterialTheme.manualDarkMode = !MaterialTheme.darkMode
                }
            }

            ToolButton {
                text: qsTr("Settings")
                onClicked: settingsSheet.open()
            }
        }
    }

    RowLayout {
        anchors.fill: parent
        spacing: 0

        // Material 3 Navigation Rail for Debian Desktop / Tablets
        Rectangle {
            visible: !window.compactLayout
            Layout.preferredWidth: 92
            Layout.fillHeight: true
            color: MaterialTheme.surfaceContainerLow

            ColumnLayout {
                anchors.top: parent.top
                anchors.left: parent.left
                anchors.right: parent.right
                anchors.topMargin: 20
                spacing: 16

                Repeater {
                    model: [
                        { label: qsTr("Record"), index: 0 },
                        { label: qsTr("Library"), index: 1 }
                    ]
                    delegate: ItemDelegate {
                        id: railItem
                        Layout.alignment: Qt.AlignHCenter
                        Layout.preferredWidth: 72
                        Layout.preferredHeight: 56
                        checked: window.currentTab === modelData.index
                        onClicked: window.currentTab = modelData.index

                        background: Rectangle {
                            radius: 16
                            color: railItem.checked ? MaterialTheme.primaryContainer : "transparent"
                        }

                        contentItem: Label {
                            text: modelData.label
                            horizontalAlignment: Text.AlignHCenter
                            verticalAlignment: Text.AlignVCenter
                            font.pixelSize: 13
                            font.weight: railItem.checked ? Font.DemiBold : Font.Medium
                            color: railItem.checked ? MaterialTheme.onPrimaryContainer : MaterialTheme.onSurfaceVariant
                        }
                    }
                }
            }
        }

        // Main Adaptive Workspace
        StackLayout {
            Layout.fillWidth: true
            Layout.fillHeight: true
            currentIndex: window.currentTab

            // Destination 0: Live Recorder View
            Item {
                ColumnLayout {
                    anchors.fill: parent
                    anchors.margins: window.compactLayout ? 16 : 32
                    spacing: 24

                    // Tonal Material 3 Recording Surface
                    Rectangle {
                        Layout.fillWidth: true
                        Layout.fillHeight: true
                        radius: MaterialTheme.radiusExtraLarge
                        color: MaterialTheme.surfaceContainerLow

                        ColumnLayout {
                            anchors.fill: parent
                            anchors.margins: window.compactLayout ? 20 : 32
                            spacing: 20

                            RowLayout {
                                Layout.fillWidth: true
                                Label {
                                    text: recorderBackend.recording
                                          ? qsTr("Recording")
                                          : (recorderBackend.paused ? qsTr("Paused") : qsTr("Ready"))
                                    font.pixelSize: 14
                                    font.weight: Font.DemiBold
                                    color: recorderBackend.recording ? MaterialTheme.record : MaterialTheme.onSurfaceVariant
                                }
                                Item { Layout.fillWidth: true }
                                Label {
                                    text: recorderBackend.formatId.toUpperCase() + " · " + (recorderBackend.sampleRate / 1000) + " kHz"
                                    font.pixelSize: 13
                                    color: MaterialTheme.onSurfaceVariant
                                }
                            }

                            Label {
                                Layout.alignment: Qt.AlignHCenter
                                text: window.formatTimer(recorderBackend.elapsedMs)
                                font.family: "JetBrains Mono"
                                font.pixelSize: window.compactLayout ? 48 : 64
                                font.weight: Font.Medium
                                color: MaterialTheme.onSurface
                            }

                            WaveformView {
                                id: waveform
                                Layout.fillWidth: true
                                Layout.fillHeight: true
                                Layout.minimumHeight: 140
                                active: recorderBackend.recording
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

                            // Ergonomic Thumb-Zone Material 3 Controls
                            RowLayout {
                                Layout.alignment: Qt.AlignHCenter
                                spacing: 16

                                Button {
                                    visible: recorderBackend.recording || recorderBackend.paused
                                    text: qsTr("Discard")
                                    flat: true
                                    onClicked: recorderBackend.discardRecording()
                                }

                                Button {
                                    visible: recorderBackend.recording || recorderBackend.paused
                                    text: recorderBackend.paused ? qsTr("Resume") : qsTr("Pause")
                                    Material.background: MaterialTheme.primaryContainer
                                    Material.foreground: MaterialTheme.onPrimaryContainer
                                    onClicked: recorderBackend.paused
                                               ? recorderBackend.resumeRecording()
                                               : recorderBackend.pauseRecording()
                                }

                                RoundButton {
                                    implicitWidth: 76
                                    implicitHeight: 76
                                    radius: 28
                                    text: (recorderBackend.recording || recorderBackend.paused) ? qsTr("Save") : qsTr("Rec")
                                    font.weight: Font.DemiBold
                                    Material.background: (recorderBackend.recording || recorderBackend.paused)
                                                         ? MaterialTheme.primary
                                                         : MaterialTheme.record
                                    Material.foreground: (recorderBackend.recording || recorderBackend.paused)
                                                         ? MaterialTheme.onPrimary
                                                         : MaterialTheme.onRecord
                                    onClicked: {
                                        if (recorderBackend.recording || recorderBackend.paused)
                                            recorderBackend.stopAndSave()
                                        else
                                            recorderBackend.startRecording()
                                    }
                                }

                                Button {
                                    visible: recorderBackend.recording || recorderBackend.paused
                                    text: qsTr("Mark")
                                    flat: true
                                    onClicked: recorderBackend.addMarker("")
                                }
                            }
                        }
                    }
                }
            }

            // Destination 1: Recordings Library Page
            RecordingsPage {}
        }
    }

    // Material 3 Bottom Navigation Bar for Android / Compact Portrait
    footer: ToolBar {
        visible: window.compactLayout
        implicitHeight: 64
        Material.elevation: 0
        background: Rectangle {
            color: MaterialTheme.surfaceContainerLow
            Rectangle {
                anchors.top: parent.top
                width: parent.width
                height: 1
                color: MaterialTheme.outlineVariant
            }
        }

        RowLayout {
            anchors.fill: parent
            spacing: 0

            Repeater {
                model: [
                    { label: qsTr("Recorder"), index: 0 },
                    { label: qsTr("Library"), index: 1 }
                ]
                delegate: ItemDelegate {
                    id: tabItem
                    Layout.fillWidth: true
                    Layout.fillHeight: true
                    checked: window.currentTab === modelData.index
                    onClicked: window.currentTab = modelData.index

                    contentItem: Label {
                        text: modelData.label
                        horizontalAlignment: Text.AlignHCenter
                        verticalAlignment: Text.AlignVCenter
                        font.pixelSize: 13
                        font.weight: tabItem.checked ? Font.DemiBold : Font.Medium
                        color: tabItem.checked ? MaterialTheme.primary : MaterialTheme.onSurfaceVariant
                    }
                }
            }
        }
    }

    SettingsSheet {
        id: settingsSheet
    }
}

import QtQuick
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
                                return qsTr("All audio recordings and local Whisper models stay 100% on your device. No recordings are ever uploaded to the cloud.\n\nCurrent recordings folder:\n") + recorderBackend.storageDirectory
                            }
                            if (root.aboutSubpage === "license") {
                                return qsTr("Sona Recorder is free software licensed under the GNU General Public License v3.0 or later (GPL-3.0-or-later).\n\nYou may redistribute and/or modify it under the terms of the GNU General Public License as published by the Free Software Foundation, either version 3 of the License, or any later version.\n\nThis program is distributed in the hope that it will be useful, but WITHOUT ANY WARRANTY; without even the implied warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.")
                            }
                            return qsTr("A focused, open-source Material 3 audio recorder built with Qt 6 QML, Qt Multimedia, and local whisper.cpp speech-to-text for Debian desktops (PipeWire / PulseAudio) and Android devices (AAudio / Oboe).")
                        }
                    }
                }
            }
        }
    }
}

import QtQuick
import QtQuick.Controls
import QtQuick.Controls.Material
import QtQuick.Layouts

Dialog {
    id: root
    title: qsTr("Audio & Theme Settings")
    modal: true
    anchors.centerIn: parent
    width: Math.min(parent.width - 32, 460)
    standardButtons: Dialog.Close

    Material.background: MaterialTheme.surfaceContainerLow

    ColumnLayout {
        width: parent.width
        spacing: 18

        ColumnLayout {
            Layout.fillWidth: true
            spacing: 6
            Label {
                text: qsTr("Audio Format")
                font.weight: Font.DemiBold
                color: MaterialTheme.onSurface
            }
            ComboBox {
                Layout.fillWidth: true
                model: [
                    { label: "WAV (16-bit PCM)", id: "wav" },
                    { label: "OGG Opus", id: "opus" },
                    { label: "M4A (AAC)", id: "m4a" }
                ]
                textRole: "label"
                currentIndex: recorderBackend.formatId === "opus" ? 1 : (recorderBackend.formatId === "m4a" ? 2 : 0)
                onActivated: (idx) => recorderBackend.formatId = model[idx].id
            }
        }

        ColumnLayout {
            Layout.fillWidth: true
            spacing: 6
            Label {
                text: qsTr("Sample Rate")
                font.weight: Font.DemiBold
                color: MaterialTheme.onSurface
            }
            ComboBox {
                Layout.fillWidth: true
                model: [16000, 44100, 48000]
                currentIndex: model.indexOf(recorderBackend.sampleRate)
                onActivated: (idx) => recorderBackend.sampleRate = model[idx]
            }
        }

        SwitchDelegate {
            Layout.fillWidth: true
            text: qsTr("Follow System Theme & Accent")
            checked: MaterialTheme.followSystemTheme
            onToggled: MaterialTheme.followSystemTheme = checked
        }

        SwitchDelegate {
            Layout.fillWidth: true
            text: qsTr("Dark Theme")
            checked: MaterialTheme.darkMode
            onToggled: {
                MaterialTheme.followSystemTheme = false
                MaterialTheme.manualDarkMode = checked
            }
        }

        Label {
            Layout.fillWidth: true
            wrapMode: Text.Wrap
            font.pixelSize: 12
            color: MaterialTheme.onSurfaceVariant
            text: qsTr("Storage path: %1").arg(recorderBackend.storageDirectory)
        }
    }
}

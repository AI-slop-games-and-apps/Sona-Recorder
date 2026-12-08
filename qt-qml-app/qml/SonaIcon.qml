import QtQuick
import QtQuick.Window

Item {
    id: root
    property string name: ""
    property color color: MaterialTheme.onSurface
    property int size: 20
    property bool filled: false
    readonly property real dpr: Math.max(1.0, Math.min(4.0, Screen.devicePixelRatio || 1.0))

    implicitWidth: size
    implicitHeight: size
    width: size
    height: size

    onNameChanged: canvas.requestPaint()
    onColorChanged: canvas.requestPaint()
    onFilledChanged: canvas.requestPaint()
    onSizeChanged: canvas.requestPaint()
    onDprChanged: canvas.requestPaint()
    onWidthChanged: if (width > 0 && height > 0) canvas.requestPaint()
    onHeightChanged: if (width > 0 && height > 0) canvas.requestPaint()
    onVisibleChanged: if (visible) canvas.requestPaint()
    Component.onCompleted: canvas.requestPaint()

    Canvas {
        id: canvas
        anchors.fill: parent
        antialiasing: true
        smooth: true
        canvasSize: Qt.size(Math.max(1, Math.ceil(width * root.dpr)), Math.max(1, Math.ceil(height * root.dpr)))

        onPaint: {
            if (width <= 0 || height <= 0) return
            const ctx = getContext("2d")
            ctx.reset()
            ctx.clearRect(0, 0, canvasSize.width, canvasSize.height)
            const s = (Math.min(width, height) * root.dpr) / 24.0
            ctx.scale(s, s)
            ctx.strokeStyle = root.color
            ctx.fillStyle = root.color
            ctx.lineWidth = 1.9
            ctx.lineCap = "round"
            ctx.lineJoin = "round"

            const n = root.name
            if (n === "mic") {
                ctx.beginPath()
                ctx.roundedRect(9, 2.2, 6, 11.2, 3, 3)
                ctx.stroke()
                ctx.beginPath()
                ctx.arc(12, 10.2, 6.8, 0.1 * Math.PI, 0.9 * Math.PI, false)
                ctx.stroke()
                ctx.beginPath()
                ctx.moveTo(12, 17)
                ctx.lineTo(12, 21.8)
                ctx.moveTo(8.2, 21.8)
                ctx.lineTo(15.8, 21.8)
                ctx.stroke()
            } else if (n === "library") {
                ctx.beginPath()
                ctx.moveTo(3.5, 6.5)
                ctx.lineTo(13, 6.5)
                ctx.moveTo(3.5, 12)
                ctx.lineTo(13, 12)
                ctx.moveTo(3.5, 17.5)
                ctx.lineTo(9.5, 17.5)
                ctx.moveTo(18, 16)
                ctx.lineTo(18, 6.2)
                ctx.lineTo(21.5, 5.2)
                ctx.stroke()
                ctx.beginPath()
                ctx.arc(15.8, 16.8, 2.2, 0, Math.PI * 2)
                ctx.stroke()
            } else if (n === "moon") {
                ctx.beginPath()
                ctx.arc(12.2, 12.2, 8.0, 0.34 * Math.PI, 1.72 * Math.PI, false)
                ctx.quadraticCurveTo(10.6, 13.0, 15.6, 19.3)
                ctx.stroke()
            } else if (n === "sun") {
                ctx.beginPath()
                ctx.arc(12, 12, 4, 0, Math.PI * 2)
                ctx.stroke()
                const rays = [[12,2.2,12,4.3],[12,19.7,12,21.8],[2.2,12,4.3,12],[19.7,12,21.8,12],
                              [5.0,5.0,6.6,6.6],[17.4,17.4,19.0,19.0],[19.0,5.0,17.4,6.6],[6.6,17.4,5.0,19.0]]
                ctx.beginPath()
                for (let i = 0; i < rays.length; i++) {
                    ctx.moveTo(rays[i][0], rays[i][1])
                    ctx.lineTo(rays[i][2], rays[i][3])
                }
                ctx.stroke()
            } else if (n === "settings") {
                ctx.beginPath()
                ctx.arc(12, 12, 3.1, 0, Math.PI * 2)
                ctx.stroke()
                ctx.beginPath()
                ctx.arc(12, 12, 7.1, 0, Math.PI * 2)
                ctx.stroke()
                ctx.beginPath()
                for (let i = 0; i < 8; i++) {
                    const a = (i * Math.PI) / 4
                    ctx.moveTo(12 + Math.cos(a) * 7.1, 12 + Math.sin(a) * 7.1)
                    ctx.lineTo(12 + Math.cos(a) * 9.6, 12 + Math.sin(a) * 9.6)
                }
                ctx.stroke()
            } else if (n === "search") {
                ctx.beginPath()
                ctx.arc(11, 11, 6.8, 0, Math.PI * 2)
                ctx.stroke()
                ctx.beginPath()
                ctx.moveTo(16.1, 16.1)
                ctx.lineTo(20.8, 20.8)
                ctx.stroke()
            } else if (n === "grid") {
                ctx.beginPath()
                ctx.roundedRect(3.2, 3.2, 7.3, 7.3, 2, 2)
                ctx.roundedRect(13.5, 3.2, 7.3, 7.3, 2, 2)
                ctx.roundedRect(3.2, 13.5, 7.3, 7.3, 2, 2)
                ctx.roundedRect(13.5, 13.5, 7.3, 7.3, 2, 2)
                ctx.stroke()
            } else if (n === "play") {
                // Optically centered Lucide play triangle
                ctx.beginPath()
                ctx.moveTo(7.5, 4.8)
                ctx.lineTo(19.2, 12)
                ctx.lineTo(7.5, 19.2)
                ctx.closePath()
                ctx.stroke()
                if (root.filled) ctx.fill()
            } else if (n === "pause") {
                ctx.beginPath()
                ctx.roundedRect(6.2, 4.8, 3.8, 14.4, 1.4, 1.4)
                ctx.roundedRect(14.0, 4.8, 3.8, 14.4, 1.4, 1.4)
                ctx.stroke()
                if (root.filled) ctx.fill()
            } else if (n === "check") {
                ctx.beginPath()
                ctx.moveTo(4.5, 12.5)
                ctx.lineTo(9.8, 17.8)
                ctx.lineTo(19.6, 6.8)
                ctx.stroke()
            } else if (n === "trash") {
                ctx.beginPath()
                ctx.moveTo(4, 6.5)
                ctx.lineTo(20, 6.5)
                ctx.moveTo(9, 6.5)
                ctx.lineTo(9, 4.2)
                ctx.lineTo(15, 4.2)
                ctx.lineTo(15, 6.5)
                ctx.moveTo(6.5, 6.5)
                ctx.lineTo(7.4, 19.8)
                ctx.lineTo(16.6, 19.8)
                ctx.lineTo(17.5, 6.5)
                ctx.moveTo(10, 10.5)
                ctx.lineTo(10, 16.3)
                ctx.moveTo(14, 10.5)
                ctx.lineTo(14, 16.3)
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
                    const r = (i % 2 === 0) ? 9.0 : 4.2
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
                ctx.lineTo(8.2, 19.8)
                ctx.lineTo(3.8, 20.2)
                ctx.lineTo(4.2, 15.8)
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

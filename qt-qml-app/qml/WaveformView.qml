import QtQuick
import QtQuick.Window

Rectangle {
    id: root

    property bool active: false
    property bool paused: false
    property color barColor: active ? MaterialTheme.record : MaterialTheme.primary
    property color baselineColor: MaterialTheme.outlineVariant
    property var samples: []
    property int maxBars: 56
    readonly property real dpr: Math.max(1.0, Math.min(4.0, Screen.devicePixelRatio || 1.0))

    radius: 20
    color: MaterialTheme.surface
    border.color: MaterialTheme.cardBorder
    border.width: 1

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
    onDprChanged: canvas.requestPaint()
    onVisibleChanged: if (visible) canvas.requestPaint()

    Canvas {
        id: canvas
        anchors.fill: parent
        anchors.leftMargin: 16
        anchors.rightMargin: 16
        anchors.topMargin: 14
        anchors.bottomMargin: 14
        antialiasing: true
        smooth: true
        canvasSize: Qt.size(Math.max(1, Math.ceil(width * root.dpr)), Math.max(1, Math.ceil(height * root.dpr)))

        onPaint: {
            if (width <= 0 || height <= 0) return
            const ctx = getContext("2d")
            ctx.reset()
            ctx.clearRect(0, 0, canvasSize.width, canvasSize.height)
            ctx.scale(root.dpr, root.dpr)

            const midY = height / 2

            // Clean minimalist center reference line (matches web LiveWaveformCanvas)
            ctx.strokeStyle = root.baselineColor
            ctx.globalAlpha = 0.7
            ctx.lineWidth = 1.25
            ctx.beginPath()
            ctx.moveTo(0, midY)
            ctx.lineTo(width, midY)
            ctx.stroke()
            ctx.globalAlpha = 1.0

            const count = root.samples.length
            if (count === 0) {
                return
            }

            const gap = 4.5
            const barWidth = Math.max(3.0, Math.min(5.0, (width - (root.maxBars - 1) * gap) / root.maxBars))
            const step = barWidth + gap

            ctx.fillStyle = root.barColor
            for (let i = 0; i < count; i++) {
                const amp = root.samples[i]
                const barH = Math.max(6, amp * (height - 14))
                const x = width - (count - i) * step
                if (x + barWidth < 0) continue
                const y = midY - barH / 2
                const fade = 0.45 + 0.55 * ((i + 1) / Math.max(1, count))
                ctx.globalAlpha = root.paused ? 0.65 : fade
                ctx.beginPath()
                ctx.roundedRect(x, y, barWidth, barH, barWidth / 2, barWidth / 2)
                ctx.fill()
            }
            ctx.globalAlpha = 1.0
        }
    }
}

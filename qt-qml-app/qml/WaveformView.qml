import QtQuick

Rectangle {
    id: root

    property bool active: false
    property bool paused: false
    property color barColor: active ? MaterialTheme.record : MaterialTheme.primary
    property color baselineColor: MaterialTheme.outlineVariant
    property var samples: []
    property int maxBars: 64

    radius: 20
    color: MaterialTheme.surface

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
    onVisibleChanged: if (visible) canvas.requestPaint()

    Canvas {
        id: canvas
        anchors.fill: parent
        anchors.margins: 12
        antialiasing: true

        onPaint: {
            const ctx = getContext("2d")
            ctx.reset()
            ctx.clearRect(0, 0, width, height)

            const midY = height / 2

            // Subtle vertical acoustic ticks
            ctx.strokeStyle = root.baselineColor
            ctx.globalAlpha = 0.35
            ctx.lineWidth = 1
            for (let gx = 1; gx < 6; gx++) {
                const xPos = Math.round((width / 6) * gx)
                ctx.beginPath()
                ctx.moveTo(xPos, 6)
                ctx.lineTo(xPos, height - 6)
                ctx.stroke()
            }

            // Center reference axis
            ctx.globalAlpha = 0.75
            ctx.beginPath()
            ctx.moveTo(0, midY)
            ctx.lineTo(width, midY)
            ctx.stroke()
            ctx.globalAlpha = 1.0

            const gap = 4
            const barWidth = Math.max(3, (width - (root.maxBars - 1) * gap) / root.maxBars)
            const count = root.samples.length

            if (count === 0) {
                // Quiet resting waveform dots matching the web canvas idle state
                ctx.fillStyle = root.baselineColor
                ctx.globalAlpha = 0.85
                for (let i = 0; i < root.maxBars; i++) {
                    const x = i * (barWidth + gap)
                    const h = 4 + 3 * Math.abs(Math.sin(i * 0.45))
                    ctx.beginPath()
                    ctx.roundedRect(x, midY - h / 2, barWidth, h, barWidth / 2, barWidth / 2)
                    ctx.fill()
                }
                ctx.globalAlpha = 1.0
                return
            }

            ctx.fillStyle = root.barColor
            for (let i = 0; i < count; i++) {
                const amp = root.samples[i]
                const barH = Math.max(6, amp * (height - 16))
                const x = width - (count - i) * (barWidth + gap)
                const y = midY - barH / 2
                ctx.beginPath()
                ctx.roundedRect(x, y, barWidth, barH, barWidth / 2, barWidth / 2)
                ctx.fill()
            }
        }
    }
}

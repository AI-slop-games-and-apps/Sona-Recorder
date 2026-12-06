import QtQuick

Item {
    id: root

    property bool active: false
    property color barColor: MaterialTheme.primary
    property color baselineColor: MaterialTheme.outlineVariant
    property var samples: []
    property int maxBars: 72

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

    Canvas {
        id: canvas
        anchors.fill: parent
        antialiasing: true

        onPaint: {
            const ctx = getContext("2d")
            ctx.clearRect(0, 0, width, height)

            const midY = height / 2
            ctx.strokeStyle = root.baselineColor
            ctx.lineWidth = 1
            ctx.beginPath()
            ctx.moveTo(0, midY)
            ctx.lineTo(width, midY)
            ctx.stroke()

            const count = root.samples.length
            if (count === 0)
                return

            const gap = 4
            const barWidth = Math.max(3, (width - (root.maxBars - 1) * gap) / root.maxBars)
            ctx.fillStyle = root.barColor

            for (let i = 0; i < count; i++) {
                const amp = root.samples[i]
                const barH = Math.max(8, amp * (height - 20))
                const x = width - (count - i) * (barWidth + gap)
                const y = midY - barH / 2
                ctx.beginPath()
                ctx.roundedRect(x, y, barWidth, barH, barWidth / 2, barWidth / 2)
                ctx.fill()
            }
        }
    }
}

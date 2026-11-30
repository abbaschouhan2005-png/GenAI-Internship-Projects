package com.bserc.reelmonster

import android.content.Context
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.RectF
import android.view.View

class MonsterBubbleView(context: Context) : View(context) {
    var count: Int = 0
        set(value) {
            field = value
            invalidate()
        }

    var autoMode: Boolean = false
        set(value) {
            field = value
            invalidate()
        }

    private val bodyPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.parseColor("#DB2777") }
    private val hornPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.parseColor("#9D174D") }
    private val eyeWhite = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.WHITE }
    private val pupilPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.parseColor("#111827") }
    private val badgePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.parseColor("#FACC15") }
    private val badgeText = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = Color.parseColor("#111827")
        textAlign = Paint.Align.CENTER
        isFakeBoldText = true
    }
    private val cardPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.WHITE }
    private val cardBorder = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = Color.parseColor("#E5E7EB")
        style = Paint.Style.STROKE
        strokeWidth = 3f
    }
    private val quipPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = Color.parseColor("#1F2937")
        textAlign = Paint.Align.CENTER
    }

    override fun onMeasure(widthMeasureSpec: Int, heightMeasureSpec: Int) {
        val dp = resources.displayMetrics.density
        val scale = ReelStatsStore.bubbleSizeMultiplier(count)
        setMeasuredDimension((136 * dp * scale).toInt(), (116 * dp * scale).toInt())
    }

    override fun onDraw(canvas: Canvas) {
        super.onDraw(canvas)
        val w = width.toFloat()
        val h = height.toFloat()
        val cx = w / 2f
        val r = (w * 0.28f)
        val cy = r + 14f

        // Little horns
        canvas.drawCircle(cx - r * 0.65f, cy - r * 0.78f, r * 0.24f, hornPaint)
        canvas.drawCircle(cx + r * 0.65f, cy - r * 0.78f, r * 0.24f, hornPaint)

        // Monster body
        canvas.drawCircle(cx, cy, r, bodyPaint)

        // Eyes
        val eyeY = cy - r * 0.16f
        val eyeR = r * 0.22f
        canvas.drawCircle(cx - r * 0.34f, eyeY, eyeR, eyeWhite)
        canvas.drawCircle(cx + r * 0.34f, eyeY, eyeR, eyeWhite)
        canvas.drawCircle(cx - r * 0.32f, eyeY, eyeR * 0.52f, pupilPaint)
        canvas.drawCircle(cx + r * 0.32f, eyeY, eyeR * 0.52f, pupilPaint)

        // Happy / cheeky grin
        val mouthRect = RectF(cx - r * 0.42f, cy + r * 0.08f, cx + r * 0.42f, cy + r * 0.55f)
        canvas.drawArc(mouthRect, 0f, 180f, true, pupilPaint)

        // Counter badge
        val bx = cx + r * 0.75f
        val by = cy + r * 0.62f
        val br = r * 0.48f
        canvas.drawCircle(bx, by, br, badgePaint)
        badgeText.textSize = br * 0.95f
        canvas.drawText(count.toString(), bx, by + br * 0.34f, badgeText)

        // Speech pill below monster
        val pillTop = cy + r + 10f
        val pill = RectF(6f, pillTop, w - 6f, h - 4f)
        canvas.drawRoundRect(pill, 18f, 18f, cardPaint)
        canvas.drawRoundRect(pill, 18f, 18f, cardBorder)
        val label = if (autoMode) ReelStatsStore.monsterQuip(count) else "Tap me +1"
        quipPaint.textSize = (w * 0.088f).coerceAtLeast(22f)
        val truncated = if (label.length > 26) label.take(24) + "…" else label
        canvas.drawText(truncated, cx, pill.centerY() + quipPaint.textSize * 0.34f, quipPaint)
    }
}

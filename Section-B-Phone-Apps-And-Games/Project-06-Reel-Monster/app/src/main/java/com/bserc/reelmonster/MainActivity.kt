package com.bserc.reelmonster

import android.content.Intent
import android.graphics.Color
import android.graphics.Typeface
import android.net.Uri
import android.os.Bundle
import android.provider.Settings
import android.view.Gravity
import android.widget.*
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat

class MainActivity : AppCompatActivity() {
    private lateinit var countText: TextView
    private lateinit var timeLostText: TextView
    private lateinit var quipText: TextView
    private lateinit var chartRow: LinearLayout
    private lateinit var modeSwitch: Switch

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        val root = ScrollView(this).apply { setBackgroundColor(Color.parseColor("#FFFDF9")) }
        val col = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(48, 56, 48, 48)
        }

        val title = TextView(this).apply {
            text = "Reel Monster"
            textSize = 26f
            setTypeface(null, Typeface.BOLD)
            setTextColor(Color.parseColor("#9D174D"))
        }

        countText = TextView(this).apply {
            textSize = 54f
            setTypeface(null, Typeface.BOLD)
            setTextColor(Color.parseColor("#111827"))
            gravity = Gravity.CENTER
            setPadding(0, 24, 0, 4)
        }

        timeLostText = TextView(this).apply {
            textSize = 15f
            setTextColor(Color.parseColor("#6B7280"))
            gravity = Gravity.CENTER
        }

        quipText = TextView(this).apply {
            textSize = 16f
            setTextColor(Color.parseColor("#1F2937"))
            gravity = Gravity.CENTER
            setPadding(24, 20, 24, 20)
            setBackgroundColor(Color.parseColor("#FCE7F3"))
        }

        val chartHeader = TextView(this).apply {
            text = "Last 7 Days"
            textSize = 16f
            setTypeface(null, Typeface.BOLD)
            setPadding(0, 32, 0, 12)
        }
        chartRow = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.BOTTOM
            minimumHeight = 220
        }

        modeSwitch = Switch(this).apply {
            text = "Level 2 Automatic Mode (Instagram & YouTube)"
            isChecked = ReelStatsStore.isAutoMode(this@MainActivity)
            setPadding(0, 28, 0, 20)
            setOnCheckedChangeListener { _, checked ->
                ReelStatsStore.setAutoMode(this@MainActivity, checked)
                sendBroadcast(Intent(MonsterOverlayService.ACTION_REFRESH).setPackage(packageName))
            }
        }

        val startBtn = Button(this).apply {
            text = "Launch Floating Monster Bubble"
            setOnClickListener {
                if (!Settings.canDrawOverlays(this@MainActivity)) {
                    startActivity(Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:$packageName")))
                } else {
                    ContextCompat.startForegroundService(this@MainActivity, Intent(this@MainActivity, MonsterOverlayService::class.java))
                }
            }
        }

        val stopBtn = Button(this).apply {
            text = "Hide Monster Bubble"
            setOnClickListener { stopService(Intent(this@MainActivity, MonsterOverlayService::class.java)) }
        }

        val accessBtn = Button(this).apply {
            text = "Enable Auto-Count Accessibility Service"
            setOnClickListener { startActivity(Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS)) }
        }

        val testIncBtn = Button(this).apply {
            text = "+1 Test Reel (Offline Check)"
            setOnClickListener {
                ReelStatsStore.incrementToday(this@MainActivity, 1)
                sendBroadcast(Intent(MonsterOverlayService.ACTION_REFRESH).setPackage(packageName))
                renderDashboard()
            }
        }

        col.addView(title)
        col.addView(countText)
        col.addView(timeLostText)
        col.addView(quipText)
        col.addView(chartHeader)
        col.addView(chartRow)
        col.addView(modeSwitch)
        col.addView(startBtn)
        col.addView(stopBtn)
        col.addView(accessBtn)
        col.addView(testIncBtn)
        root.addView(col)
        setContentView(root)
    }

    override fun onResume() {
        super.onResume()
        renderDashboard()
    }

    private fun renderDashboard() {
        val today = ReelStatsStore.getTodayCount(this)
        countText.text = "$today"
        timeLostText.text = "$today reels · ${ReelStatsStore.formatMinutesLost(today)}"
        quipText.text = ReelStatsStore.monsterQuip(today)

        val days = ReelStatsStore.getLast7Days(this)
        val maxVal = (days.maxOfOrNull { it.count } ?: 1).coerceAtLeast(1)
        chartRow.removeAllViews()
        for (d in days) {
            val barCol = LinearLayout(this).apply {
                orientation = LinearLayout.VERTICAL
                gravity = Gravity.BOTTOM or Gravity.CENTER_HORIZONTAL
                layoutParams = LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.MATCH_PARENT, 1f)
            }
            val barH = ((d.count.toFloat() / maxVal) * 160).toInt().coerceAtLeast(10)
            val bar = android.view.View(this).apply {
                setBackgroundColor(Color.parseColor("#EC4899"))
                layoutParams = LinearLayout.LayoutParams(36, barH)
            }
            val lbl = TextView(this).apply {
                text = "${d.count}\n${d.date.takeLast(2)}"
                textSize = 11f
                gravity = Gravity.CENTER
            }
            barCol.addView(bar)
            barCol.addView(lbl)
            chartRow.addView(barCol)
        }
    }
}

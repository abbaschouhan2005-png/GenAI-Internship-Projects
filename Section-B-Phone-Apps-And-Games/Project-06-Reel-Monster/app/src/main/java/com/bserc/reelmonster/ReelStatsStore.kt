package com.bserc.reelmonster

import android.content.Context
import org.json.JSONObject
import java.time.LocalDate

object ReelStatsStore {
    private const val PREFS = "reel_monster_prefs"
    private const val KEY_HISTORY = "daily_history_json"
    private const val KEY_AUTO_MODE = "auto_mode"
    private const val KEY_OVERLAY_ACTIVE = "overlay_active"

    data class DayStat(val date: String, val count: Int)

    fun todayKey(): String = LocalDate.now().toString()

    fun incrementToday(context: Context, delta: Int = 1): Int {
        val prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        val map = loadHistoryMap(prefs.getString(KEY_HISTORY, "{}") ?: "{}")
        val today = todayKey()
        val updated = (map[today] ?: 0) + delta
        map[today] = updated.coerceAtLeast(0)
        prefs.edit().putString(KEY_HISTORY, JSONObject(map as Map<*, *>).toString()).apply()
        return map[today] ?: 0
    }

    fun getTodayCount(context: Context): Int {
        val prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        val map = loadHistoryMap(prefs.getString(KEY_HISTORY, "{}") ?: "{}")
        return map[todayKey()] ?: 0
    }

    fun getLast7Days(context: Context): List<DayStat> {
        val prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        val map = loadHistoryMap(prefs.getString(KEY_HISTORY, "{}") ?: "{}")
        val today = LocalDate.now()
        return (6 downTo 0).map { offset ->
            val d = today.minusDays(offset.toLong()).toString()
            DayStat(d, map[d] ?: 0)
        }
    }

    fun isAutoMode(context: Context): Boolean =
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getBoolean(KEY_AUTO_MODE, false)

    fun setAutoMode(context: Context, enabled: Boolean) {
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            .edit().putBoolean(KEY_AUTO_MODE, enabled).apply()
    }

    fun isOverlayActive(context: Context): Boolean =
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getBoolean(KEY_OVERLAY_ACTIVE, false)

    fun setOverlayActive(context: Context, active: Boolean) {
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            .edit().putBoolean(KEY_OVERLAY_ACTIVE, active).apply()
    }

    fun formatMinutesLost(count: Int): String {
        val minutes = (count * 26) / 60 // ~26 seconds average per reel
        return if (minutes < 60) "${minutes}m lost" else "${minutes / 60}h ${minutes % 60}m lost"
    }

    fun monsterQuip(count: Int): String = when {
        count == 0 -> "Hungry! Waiting for your first reel..."
        count < 10 -> "Just 'two minutes', right?"
        count < 25 -> "Ooh, tasty dopamine snacks!"
        count < 50 -> "Yum! Your evening tastes great."
        count < 100 -> "Getting chonky! Still scrolling?"
        else -> "Burp. Your homework says hi."
    }

    fun bubbleSizeMultiplier(count: Int): Float = (1.0f + (count.coerceAtMost(120) / 180f))

    private fun loadHistoryMap(raw: String): MutableMap<String, Int> {
        val out = mutableMapOf<String, Int>()
        val obj = runCatching { JSONObject(raw) }.getOrNull() ?: return out
        val keys = obj.keys()
        while (keys.hasNext()) {
            val k = keys.next()
            out[k] = obj.optInt(k, 0)
        }
        return out
    }
}

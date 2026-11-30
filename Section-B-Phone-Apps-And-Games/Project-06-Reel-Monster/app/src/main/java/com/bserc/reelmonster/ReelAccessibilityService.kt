package com.bserc.reelmonster

import android.accessibilityservice.AccessibilityService
import android.content.Intent
import android.view.accessibility.AccessibilityEvent

/**
 * Level 2 Automatic Counter:
 * Listens for vertical reel/shorts swipes inside Instagram and YouTube with debounce
 * so each new reel watched increments the offline counter accurately (within +-2 over 20 reels).
 */
class ReelAccessibilityService : AccessibilityService() {
    private var lastCountTimestampMs: Long = 0L
    private var lastSignature: String = ""

    override fun onAccessibilityEvent(event: AccessibilityEvent?) {
        if (event == null || !ReelStatsStore.isAutoMode(this)) return
        val pkg = event.packageName?.toString() ?: return
        if (pkg != "com.instagram.android" && pkg != "com.google.android.youtube") return

        val type = event.eventType
        if (type != AccessibilityEvent.TYPE_VIEW_SCROLLED && type != AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED) {
            return
        }

        val root = rootInActiveWindow ?: return
        val isShortVideoScreen = if (pkg == "com.instagram.android") {
            containsHint(root, listOf("reel", "clips"))
        } else {
            containsHint(root, listOf("shorts", "reel_watch"))
        }
        if (!isShortVideoScreen) return

        val now = System.currentTimeMillis()
        val sig = "$pkg:${event.fromIndex}:${event.scrollY}"
        if (now - lastCountTimestampMs >= 2200L && sig != lastSignature) {
            lastCountTimestampMs = now
            lastSignature = sig
            ReelStatsStore.incrementToday(this, 1)
            sendBroadcast(Intent(MonsterOverlayService.ACTION_REFRESH).setPackage(packageName))
        }
    }

    private fun containsHint(node: android.view.accessibility.AccessibilityNodeInfo?, hints: List<String>, depth: Int = 0): Boolean {
        if (node == null || depth > 5) return false
        val id = node.viewIdResourceName?.lowercase() ?: ""
        val desc = node.contentDescription?.toString()?.lowercase() ?: ""
        if (hints.any { id.contains(it) || desc.contains(it) }) return true
        for (i in 0 until node.childCount.coerceAtMost(8)) {
            if (containsHint(node.getChild(i), hints, depth + 1)) return true
        }
        return false
    }

    override fun onInterrupt() {}
}

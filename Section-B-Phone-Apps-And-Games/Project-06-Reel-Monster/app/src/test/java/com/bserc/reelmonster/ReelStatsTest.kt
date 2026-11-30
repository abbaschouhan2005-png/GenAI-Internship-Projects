package com.bserc.reelmonster

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class ReelStatsTest {
    @Test
    fun monsterQuipsAndGrowthScaleWithCount() {
        assertTrue(ReelStatsStore.monsterQuip(0).contains("Hungry"))
        assertTrue(ReelStatsStore.monsterQuip(30).contains("tastes great"))
        assertTrue(ReelStatsStore.monsterQuip(120).contains("homework"))
        assertTrue(ReelStatsStore.bubbleSizeMultiplier(60) > ReelStatsStore.bubbleSizeMultiplier(0))
        assertEquals("0m lost", ReelStatsStore.formatMinutesLost(0))
    }
}

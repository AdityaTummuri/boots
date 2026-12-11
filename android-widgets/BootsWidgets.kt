package com.boots.app.widgets

import android.content.Context
import android.content.Intent
import android.net.Uri
import androidx.compose.runtime.Composable
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.glance.GlanceId
import androidx.glance.GlanceModifier
import androidx.glance.GlanceTheme
import androidx.glance.action.actionStartActivity
import androidx.glance.action.clickable
import androidx.glance.appwidget.GlanceAppWidget
import androidx.glance.appwidget.GlanceAppWidgetReceiver
import androidx.glance.appwidget.cornerRadius
import androidx.glance.appwidget.provideContent
import androidx.glance.background
import androidx.glance.layout.*
import androidx.glance.text.FontWeight
import androidx.glance.text.Text
import androidx.glance.text.TextStyle

/**
 * 1. Instant Idea Taker Widget (4x1)
 * Launches Boots directly into the Instant Idea Capture sheet (?capture=idea).
 */
class QuickIdeaWidget : GlanceAppWidget() {
    override suspend fun provideGlance(context: Context, id: GlanceId) {
        provideContent {
            GlanceTheme {
                QuickIdeaContent(context)
            }
        }
    }

    @Composable
    private fun QuickIdeaContent(context: Context) {
        val captureIntent = Intent(Intent.ACTION_VIEW, Uri.parse("https://boots.local/?capture=idea")).apply {
            flags = Intent.FLAG_ACTIVITY_NEW_TASK
        }
        Row(
            modifier = GlanceModifier
                .fillMaxSize()
                .background(GlanceTheme.colors.surface)
                .cornerRadius(24.dp)
                .padding(14.dp)
                .clickable(actionStartActivity(captureIntent)),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Box(
                modifier = GlanceModifier
                    .size(36.dp)
                    .background(GlanceTheme.colors.primaryContainer)
                    .cornerRadius(12.dp),
                contentAlignment = Alignment.Center
            ) {
                Text(
                    text = "+",
                    style = TextStyle(
                        color = GlanceTheme.colors.onPrimaryContainer,
                        fontSize = 18.sp,
                        fontWeight = FontWeight.Bold
                    )
                )
            }
            Spacer(modifier = GlanceModifier.width(12.dp))
            Column {
                Text(
                    text = "Jot an idea before you forget",
                    style = TextStyle(
                        color = GlanceTheme.colors.onSurface,
                        fontSize = 14.sp,
                        fontWeight = FontWeight.Medium
                    )
                )
                Text(
                    text = "Tap to open Boots Idea Taker",
                    style = TextStyle(
                        color = GlanceTheme.colors.onSurfaceVariant,
                        fontSize = 11.sp
                    )
                )
            }
        }
    }
}

class QuickIdeaWidgetReceiver : GlanceAppWidgetReceiver() {
    override val glanceAppWidget: GlanceAppWidget = QuickIdeaWidget()
}

/**
 * 2. Attendance Pulse Widget (2x2)
 * Displays overall attendance percentage and target threshold from SharedPreferences.
 */
class AttendancePulseWidget : GlanceAppWidget() {
    override suspend fun provideGlance(context: Context, id: GlanceId) {
        val prefs = context.getSharedPreferences("boots_widget_cache", Context.MODE_PRIVATE)
        val overallPct = prefs.getFloat("overall_pct", 84.5f)
        val targetPct = prefs.getInt("target_pct", 80)

        provideContent {
            GlanceTheme {
                Column(
                    modifier = GlanceModifier
                        .fillMaxSize()
                        .background(GlanceTheme.colors.surface)
                        .cornerRadius(24.dp)
                        .padding(16.dp),
                    verticalAlignment = Alignment.SpaceBetween
                ) {
                    Text(
                        text = "ATTENDANCE",
                        style = TextStyle(
                            color = GlanceTheme.colors.onSurfaceVariant,
                            fontSize = 10.sp,
                            fontWeight = FontWeight.Bold
                        )
                    )
                    Text(
                        text = String.format("%.1f%%", overallPct),
                        style = TextStyle(
                            color = GlanceTheme.colors.primary,
                            fontSize = 30.sp,
                            fontWeight = FontWeight.Bold
                        )
                    )
                    Text(
                        text = "Target: $targetPct%",
                        style = TextStyle(
                            color = GlanceTheme.colors.onSurfaceVariant,
                            fontSize = 12.sp
                        )
                    )
                }
            }
        }
    }
}

class AttendancePulseWidgetReceiver : GlanceAppWidgetReceiver() {
    override val glanceAppWidget: GlanceAppWidget = AttendancePulseWidget()
}

/**
 * 3. Next Class (What · Where · When) Widget (4x2)
 * Shows what class is next, where it is (room), and when it starts.
 */
class NextClassWidget : GlanceAppWidget() {
    override suspend fun provideGlance(context: Context, id: GlanceId) {
        val prefs = context.getSharedPreferences("boots_widget_cache", Context.MODE_PRIVATE)
        val subjectCode = prefs.getString("next_subject_code", "CS301") ?: "CS301"
        val subjectName = prefs.getString("next_subject_name", "Data Structures & Algorithms") ?: "Data Structures & Algorithms"
        val room = prefs.getString("next_room", "Hall 302") ?: "Hall 302"
        val timeWindow = prefs.getString("next_time", "Today · 09:00 - 10:00") ?: "Today · 09:00 - 10:00"

        provideContent {
            GlanceTheme {
                Column(
                    modifier = GlanceModifier
                        .fillMaxSize()
                        .background(GlanceTheme.colors.surface)
                        .cornerRadius(24.dp)
                        .padding(16.dp),
                    verticalArrangement = Alignment.SpaceBetween
                ) {
                    Row(
                        modifier = GlanceModifier.fillMaxWidth(),
                        horizontalAlignment = Alignment.SpaceBetween
                    ) {
                        Text(
                            text = subjectCode,
                            style = TextStyle(
                                color = GlanceTheme.colors.primary,
                                fontSize = 12.sp,
                                fontWeight = FontWeight.Bold
                            )
                        )
                        Text(
                            text = timeWindow,
                            style = TextStyle(
                                color = GlanceTheme.colors.onSurfaceVariant,
                                fontSize = 11.sp
                            )
                        )
                    }
                    Text(
                        text = subjectName,
                        style = TextStyle(
                            color = GlanceTheme.colors.onSurface,
                            fontSize = 15.sp,
                            fontWeight = FontWeight.Medium
                        )
                    )
                    Text(
                        text = "Where: $room",
                        style = TextStyle(
                            color = GlanceTheme.colors.onSurfaceVariant,
                            fontSize = 12.sp
                        )
                    )
                }
            }
        }
    }
}

class NextClassWidgetReceiver : GlanceAppWidgetReceiver() {
    override val glanceAppWidget: GlanceAppWidget = NextClassWidget()
}

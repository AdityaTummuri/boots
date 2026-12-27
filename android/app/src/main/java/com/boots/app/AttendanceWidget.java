package com.boots.app;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.widget.RemoteViews;
import org.json.JSONObject;

public class AttendanceWidget extends AppWidgetProvider {
    @Override
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
        JSONObject d = Widgets.data(c);
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget_attendance);
        v.setTextViewText(R.id.pct, d.optString("pct", "–"));
        v.setTextViewText(R.id.note, d.optString("note", "Open Leeway"));
        v.setTextColor(R.id.note, d.optBoolean("low") ? 0xFFFF8A7A : 0xFFF5C518);
        v.setOnClickPendingIntent(R.id.root, Widgets.open(c, "attendance"));
        m.updateAppWidget(ids, v);
    }
}

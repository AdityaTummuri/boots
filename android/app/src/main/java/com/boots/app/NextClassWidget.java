package com.boots.app;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import org.json.JSONObject;

public class NextClassWidget extends AppWidgetProvider {
    @Override
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
        long now = System.currentTimeMillis();
        JSONObject next = Widgets.findNext(c, now);
        m.updateAppWidget(ids, Widgets.nextClass(c, next, now));
        Widgets.planRedraw(c, next, now, ids);
    }
}

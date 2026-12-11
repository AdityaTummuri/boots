package com.boots.app;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.widget.RemoteViews;

public class IdeaWidget extends AppWidgetProvider {
    @Override
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget_idea);
        v.setOnClickPendingIntent(R.id.root, Widgets.open(c, "idea"));
        m.updateAppWidget(ids, v);
    }
}

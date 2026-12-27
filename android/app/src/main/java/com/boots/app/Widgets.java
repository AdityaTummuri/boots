package com.boots.app;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.text.format.DateUtils;
import android.view.View;
import android.widget.RemoteViews;
import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Date;
import java.util.Locale;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** Draws the home-screen widgets from the data the app last saved. */
final class Widgets {
    static final String PREFS = "boots_widgets", KEY = "data";

    private Widgets() {}

    static JSONObject data(Context c) {
        try {
            return new JSONObject(c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(KEY, "{}"));
        } catch (JSONException e) {
            return new JSONObject();
        }
    }

    static void redraw(Context c) {
        for (Class<?> w : new Class<?>[] { NextClassWidget.class, AttendanceWidget.class, IdeaWidget.class }) redraw(c, w);
    }

    static void redraw(Context c, Class<?> w) {
        int[] ids = AppWidgetManager.getInstance(c).getAppWidgetIds(new ComponentName(c, w));
        if (ids.length > 0) c.sendBroadcast(updateIntent(c, w, ids));
    }

    static Intent updateIntent(Context c, Class<?> w, int[] ids) {
        return new Intent(c, w).setAction(AppWidgetManager.ACTION_APPWIDGET_UPDATE).putExtra(AppWidgetManager.EXTRA_APPWIDGET_IDS, ids);
    }

    static PendingIntent open(Context c, String page) {
        Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse("boots://" + page), c, MainActivity.class);
        i.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        return PendingIntent.getActivity(c, 0, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    static RemoteViews nextClass(Context c, JSONObject next, long now) {
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget_nextclass);
        v.setOnClickPendingIntent(R.id.root, open(c, "today"));
        boolean setUp = data(c).has("classes");
        if (next == null) {
            v.setTextViewText(R.id.when, "Leeway");
            v.setTextViewText(R.id.name, setUp ? "No classes coming up" : "Open Leeway to set up");
        } else {
            long start = next.optLong("start");
            String day = start <= now ? "Happening now"
                : DateUtils.isToday(start) ? "Next class, today"
                : DateUtils.isToday(start - DateUtils.DAY_IN_MILLIS) ? "Next class, tomorrow"
                : "Next class, " + new SimpleDateFormat("EEE d MMM", Locale.UK).format(new Date(start));
            v.setTextViewText(R.id.when, day);
            v.setTextViewText(R.id.name, next.optString("name"));
            v.setTextViewText(R.id.room, next.optString("room"));
            v.setTextViewText(R.id.time, next.optString("time"));
        }
        v.setViewVisibility(R.id.room, next == null || next.optString("room").isEmpty() ? View.GONE : View.VISIBLE);
        v.setViewVisibility(R.id.time, next == null ? View.GONE : View.VISIBLE);
        return v;
    }

    static JSONObject findNext(Context c, long now) {
        JSONArray list = data(c).optJSONArray("classes");
        for (int i = 0; list != null && i < list.length(); i++) {
            JSONObject x = list.optJSONObject(i);
            if (x != null && x.optLong("end") > now) return x;
        }
        return null;
    }

    /** Redraws when the shown class starts or ends, and at midnight. */
    static void planRedraw(Context c, JSONObject next, long now, int[] ids) {
        Calendar midnight = Calendar.getInstance();
        midnight.add(Calendar.DATE, 1);
        midnight.set(Calendar.HOUR_OF_DAY, 0);
        midnight.set(Calendar.MINUTE, 0);
        midnight.set(Calendar.SECOND, 5);
        long at = midnight.getTimeInMillis();
        if (next != null) {
            long change = next.optLong("start") > now ? next.optLong("start") : next.optLong("end");
            at = Math.min(at, change + 1000);
        }
        PendingIntent p = PendingIntent.getBroadcast(c, 1, updateIntent(c, NextClassWidget.class, ids), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        AlarmManager alarms = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        if (alarms != null) alarms.set(AlarmManager.RTC, at, p);
    }
}

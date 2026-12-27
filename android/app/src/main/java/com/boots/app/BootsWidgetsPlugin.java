package com.boots.app;

import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.graphics.Color;
import android.view.Window;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "BootsWidgets")
public class BootsWidgetsPlugin extends Plugin {
    /** Saves what the widgets show, then redraws them. */
    @PluginMethod
    public void update(PluginCall call) {
        Context c = getContext();
        c.getSharedPreferences(Widgets.PREFS, Context.MODE_PRIVATE).edit().putString(Widgets.KEY, call.getString("json", "{}")).apply();
        Widgets.redraw(c);
        call.resolve();
    }

    /** Opens a link in the phone's browser. Only GitHub links, for downloading updates. */
    @PluginMethod
    public void open(PluginCall call) {
        String url = call.getString("url", "");
        if (!url.startsWith("https://github.com/")) {
            call.reject("Not an update link");
            return;
        }
        getActivity().startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        call.resolve();
    }

    /** Matches the system bars to the theme chosen in the app. */
    @PluginMethod
    public void setDark(PluginCall call) {
        boolean dark = Boolean.TRUE.equals(call.getBoolean("dark", false));
        getActivity().runOnUiThread(() -> {
            Window w = getActivity().getWindow();
            int bg = Color.parseColor(dark ? "#121311" : "#F1F2F0");
            w.getDecorView().setBackgroundColor(bg);
            w.setStatusBarColor(bg);
            w.setNavigationBarColor(bg);
            WindowInsetsControllerCompat bars = WindowCompat.getInsetsController(w, w.getDecorView());
            bars.setAppearanceLightStatusBars(!dark);
            bars.setAppearanceLightNavigationBars(!dark);
            call.resolve();
        });
    }
}

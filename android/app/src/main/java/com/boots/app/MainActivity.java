package com.boots.app;

import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle state) {
        registerPlugin(BootsWidgetsPlugin.class);
        if ((getIntent().getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) != 0) {
            // Reopened from recents: don't repeat an old share or widget tap.
            setIntent(new Intent(Intent.ACTION_MAIN));
        } else {
            setIntent(shareToLink(getIntent()));
        }
        super.onCreate(state);
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(shareToLink(intent));
    }

    /** Text shared from another app becomes the same link the widgets use. */
    private static Intent shareToLink(Intent in) {
        String text = Intent.ACTION_SEND.equals(in.getAction()) ? in.getStringExtra(Intent.EXTRA_TEXT) : null;
        if (text == null) return in;
        String title = in.getStringExtra(Intent.EXTRA_SUBJECT);
        if (title != null && !text.contains(title)) text = title + "\n" + text;
        return new Intent(Intent.ACTION_VIEW, new Uri.Builder().scheme("boots").authority("idea").appendQueryParameter("text", text).build());
    }
}

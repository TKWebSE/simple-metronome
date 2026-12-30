package io.github.tkwebse.simplemetronome.trial;

import android.app.Activity;
import android.os.Bundle;
import android.view.ViewGroup;
import android.webkit.*;
import android.widget.TextView;
import java.io.*;
import java.nio.charset.StandardCharsets;

public final class MainActivity extends Activity {
    private WebView page;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        setVolumeControlStream(android.media.AudioManager.STREAM_MUSIC);
        page = new WebView(this);
        page.setBackgroundColor(0xff090e1c);
        page.setOnApplyWindowInsetsListener((view, insets) -> {
            view.setPadding(insets.getSystemWindowInsetLeft(), insets.getSystemWindowInsetTop(),
                    insets.getSystemWindowInsetRight(), insets.getSystemWindowInsetBottom());
            return insets;
        });
        WebSettings settings = page.getSettings();
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setBlockNetworkLoads(true);
        settings.setJavaScriptEnabled(true);
        WebView.setWebContentsDebuggingEnabled(false);
        page.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
                return true;
            }
        });
        setContentView(page);
        try (InputStream input = getAssets().open("index.html");
             ByteArrayOutputStream output = new ByteArrayOutputStream()) {
            byte[] buffer = new byte[8192];
            int count;
            while ((count = input.read(buffer)) != -1) output.write(buffer, 0, count);
            page.loadDataWithBaseURL("https://offline.invalid/", new String(output.toByteArray(),
                    StandardCharsets.UTF_8), "text/html", "UTF-8", null);
        } catch (IOException error) {
            TextView message = new TextView(this);
            message.setText("メトロノームを読み込めませんでした。");
            setContentView(message);
        }
    }

    private void interruptPlayback() {
        if (page != null) {
            page.evaluateJavascript("window.dispatchEvent(new Event('metronomepause'))", null);
        }
    }

    @Override protected void onPause() {
        interruptPlayback();
        super.onPause();
    }

    @Override public void onWindowFocusChanged(boolean focused) {
        super.onWindowFocusChanged(focused);
        if (!focused) interruptPlayback();
    }

    @Override protected void onDestroy() {
        if (page.getParent() instanceof ViewGroup) ((ViewGroup) page.getParent()).removeView(page);
        page.destroy();
        super.onDestroy();
    }
}

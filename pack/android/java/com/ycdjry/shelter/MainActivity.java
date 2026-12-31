package com.ycdjry.shelter;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.media.AudioManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.Display;
import android.view.DisplayCutout;
import android.view.View;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.window.OnBackInvokedDispatcher;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

/**
 * Shelter for Android: the game (game/v3, the same page as on the web) in a full-screen WebView. Other games of ours use
 * the same shell (pack/apps): their first page (R.string.start) and its colour (R.color.page) are resources.
 *
 * The game's files are in the APK under assets/www (pack/stage.py) and are served to the page at
 * https://appassets.androidplatform.net/ (an address kept for apps, never on the internet), so the page's modules,
 * fetch() and localStorage work as on a website, and records stay between visits. The app asks for no internet access.
 * app-android.js, added to the page by pack/stage.py --android, holds the page's side of what is done here: the back
 * button (__appBack) and the camera cut-out's safe margins (__appSafe).
 */
public class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    private static final int PICK_MUSIC = 7;

    private FrameLayout root;
    private WebView web;
    private ValueCallback<Uri[]> picking;                  // the page's "choose the music file" waiting for an answer
    private final float[] safe = {0, 0, 0, 0};             // the cut-out's safe margins in CSS px: top, right, bottom, left

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        Window w = getWindow();
        w.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        if (Build.VERSION.SDK_INT >= 28) {        // draw under the camera cut-out too; the page keeps its buttons clear of it
            WindowManager.LayoutParams lp = w.getAttributes();
            lp.layoutInDisplayCutoutMode = Build.VERSION.SDK_INT >= 30
                    ? WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS
                    : WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            w.setAttributes(lp);
        }
        fastScreen();
        setVolumeControlStream(AudioManager.STREAM_MUSIC);  // the volume keys set the game's volume

        root = new FrameLayout(this);
        root.setBackgroundColor(getColor(R.color.page));
        root.setOnApplyWindowInsetsListener((v, insets) -> {
            readSafe(insets);
            return insets;
        });
        setContentView(root);
        immersive();
        makeWeb();
        if (Build.VERSION.SDK_INT >= 33) Api33.backButton(this);
    }

    /** Android 13+ only (kept apart so older phones never load these classes). */
    private static final class Api33 {
        static void backButton(MainActivity a) {
            a.getOnBackInvokedDispatcher().registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, a::back);
        }
    }

    private static final class Api35 {
        static void fast(View v, float rate) {
            v.setRequestedFrameRate(rate);
        }
    }

    private float rate = 0;                                // the screen's fastest rate, in Hz

    /**
     * Ask for the screen's fastest rate at the size it is used at (many phones show an app 60 pictures a second unless it
     * asks). The page itself then keeps an even step: every turn of the screen, or every second one (main.js turn).
     */
    @SuppressWarnings("deprecation")
    private void fastScreen() {
        Display d = getWindowManager().getDefaultDisplay();
        Display.Mode now = d.getMode(), best = now;
        for (Display.Mode m : d.getSupportedModes()) {
            if (m.getPhysicalWidth() == now.getPhysicalWidth() && m.getPhysicalHeight() == now.getPhysicalHeight()
                    && m.getRefreshRate() > best.getRefreshRate() + 0.5f && m.getRefreshRate() < 121f) best = m;
        }
        rate = best.getRefreshRate();
        WindowManager.LayoutParams lp = getWindow().getAttributes();
        lp.preferredDisplayModeId = best.getModeId();
        getWindow().setAttributes(lp);
    }

    @SuppressLint("SetJavaScriptEnabled")
    private void makeWeb() {
        web = new WebView(this);
        web.setBackgroundColor(getColor(R.color.page));
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setVerticalScrollBarEnabled(false);
        web.setHorizontalScrollBarEnabled(false);
        web.setLongClickable(false);                       // no text-selection menu on a long press
        web.setOnLongClickListener(v -> true);
        web.setHapticFeedbackEnabled(false);
        if (Build.VERSION.SDK_INT >= 35 && rate > 0) Api35.fast(web, rate);

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);                      // localStorage: records, settings
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setTextZoom(100);                                // the phone's font size must not stretch the game's words
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setDisplayZoomControls(false);
        s.setUseWideViewPort(true);
        s.setLoadWithOverviewMode(true);
        s.setAllowFileAccess(false);
        s.setSupportMultipleWindows(false);
        s.setUserAgentString(s.getUserAgentString() + " ShelterApp/android");

        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req) {
                Uri u = req.getUrl();
                return HOST.equals(u.getHost()) ? asset(u.getPath()) : null;
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
                Uri u = req.getUrl();
                if (HOST.equals(u.getHost())) return false;
                openOutside(u);                            // e.g. the author's page: in the phone's browser
                return true;
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                pushSafe();
            }

            @Override
            public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
                // the page's process was stopped (the phone ran short of memory): start the page again, keep the app
                if (view == web) {
                    root.removeView(web);
                    web.destroy();
                    web = null;
                    makeWeb();
                }
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                // only used if the song is not in the app: the page then asks for the music file once
                if (picking != null) picking.onReceiveValue(null);
                picking = callback;
                Intent pick = new Intent(Intent.ACTION_GET_CONTENT);
                pick.addCategory(Intent.CATEGORY_OPENABLE);
                pick.setType("audio/*");
                try {
                    startActivityForResult(Intent.createChooser(pick, null), PICK_MUSIC);
                } catch (ActivityNotFoundException e) {
                    picking = null;
                    callback.onReceiveValue(null);
                    return false;
                }
                return true;
            }
        });
        root.addView(web, new FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));
        web.loadUrl("https://" + HOST + "/" + getString(R.string.start));
    }

    /** A file of the game from assets/www, with the type the page needs (modules must be served as JavaScript). */
    private WebResourceResponse asset(String path) {
        String p = path == null ? "" : path.replaceFirst("^/+", "");
        if (p.isEmpty()) p = getString(R.string.start);
        Map<String, String> headers = new HashMap<>();
        headers.put("Cache-Control", "no-cache");
        if (p.contains("..")) return missing(headers);
        try {
            InputStream in = getAssets().open("www/" + p);
            String type = type(p);
            String enc = type.startsWith("text/") || type.startsWith("application/json") ? "utf-8" : null;
            return new WebResourceResponse(type, enc, 200, "OK", headers, in);
        } catch (IOException e) {
            return missing(headers);
        }
    }

    private static WebResourceResponse missing(Map<String, String> headers) {
        return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", headers, new ByteArrayInputStream(new byte[0]));
    }

    private static String type(String p) {
        String ext = p.substring(p.lastIndexOf('.') + 1).toLowerCase(Locale.ROOT);
        switch (ext) {
            case "html": return "text/html";
            case "js": case "mjs": return "text/javascript";
            case "json": return "application/json";
            case "css": return "text/css";
            case "svg": return "image/svg+xml";
            case "png": return "image/png";
            case "jpg": case "jpeg": return "image/jpeg";
            case "webp": return "image/webp";
            case "mp3": return "audio/mpeg";
            case "m4a": return "audio/mp4";
            case "ogg": return "audio/ogg";
            case "wav": return "audio/wav";
            case "mp4": return "video/mp4";
            case "woff2": return "font/woff2";
            case "webmanifest": return "application/manifest+json";
            case "glb": return "model/gltf-binary";
            case "wasm": return "application/wasm";
            default: return "application/octet-stream";
        }
    }

    private void openOutside(Uri u) {
        String scheme = u.getScheme();
        if (!"https".equals(scheme) && !"http".equals(scheme)) return;
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, u));
        } catch (ActivityNotFoundException e) {
            // no browser: nothing to do
        }
    }

    // ------------------------------------------------------------------ full screen and the camera cut-out
    @SuppressWarnings("deprecation")
    private void immersive() {
        Window w = getWindow();
        if (Build.VERSION.SDK_INT >= 30) {
            w.setDecorFitsSystemWindows(false);
            WindowInsetsController c = w.getInsetsController();
            if (c != null) {
                c.hide(WindowInsets.Type.systemBars());
                c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            }
        } else {
            w.getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN
                    | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                    | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE);
        }
    }

    private void readSafe(WindowInsets insets) {
        float d = getResources().getDisplayMetrics().density;
        int t = 0, r = 0, b = 0, l = 0;
        if (Build.VERSION.SDK_INT >= 28) {
            DisplayCutout c = insets.getDisplayCutout();
            if (c != null) {
                t = c.getSafeInsetTop();
                r = c.getSafeInsetRight();
                b = c.getSafeInsetBottom();
                l = c.getSafeInsetLeft();
            }
        }
        safe[0] = t / d;
        safe[1] = r / d;
        safe[2] = b / d;
        safe[3] = l / d;
        pushSafe();
    }

    private void pushSafe() {
        if (web == null) return;
        web.evaluateJavascript(String.format(Locale.ROOT, "window.__appSafe && __appSafe(%.1f, %.1f, %.1f, %.1f)",
                safe[0], safe[1], safe[2], safe[3]), null);
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) immersive();
    }

    // ------------------------------------------------------------------ back button, leaving and coming back
    private void back() {
        if (web == null) {
            moveTaskToBack(true);
            return;
        }
        web.evaluateJavascript("window.__appBack ? __appBack() : 'exit'", answer -> {
            if (answer == null || answer.contains("exit")) moveTaskToBack(true);
        });
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {      // Android 12 and older (13+ use the callback registered in onCreate)
        back();
    }

    @Override
    protected void onPause() {
        if (web != null) {
            web.evaluateJavascript("window.__appLeave ? __appLeave() : dispatchEvent(new Event('blur'))", null);   // the game pauses when it is left
            web.onPause();
        }
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (web != null) web.onResume();
        immersive();
    }

    @Override
    protected void onActivityResult(int request, int result, Intent data) {
        if (request == PICK_MUSIC && picking != null) {
            picking.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(result, data));
            picking = null;
            return;
        }
        super.onActivityResult(request, result, data);
    }

    @Override
    protected void onDestroy() {
        if (web != null) {
            root.removeView(web);
            web.destroy();
            web = null;
        }
        super.onDestroy();
    }
}

package de.fm71983.laufzentrale;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.Dialog;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.webkit.CookieManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

import androidx.webkit.WebViewAssetLoader;

import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.Iterator;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * Laufzentrale als Android-App: die Web-App liegt in den Assets und läuft in einer WebView.
 * Die Brücke "LZNative" erledigt für bridge.js die Netzwerkzugriffe (Claude-API, Coros-MCP)
 * ohne CORS-Grenzen, speichert Zugangsdaten app-privat und öffnet das Coros-Anmeldefenster.
 */
public class MainActivity extends Activity {
    private static final String ORIGIN = "https://appassets.androidplatform.net";
    private static final String START = ORIGIN + "/assets/web/index.html";

    private WebView web;
    private FrameLayout root;
    private View fullView;
    private WebChromeClient.CustomViewCallback fullCallback;
    private Dialog loginDialog;
    private final Handler ui = new Handler(Looper.getMainLooper());
    private final ExecutorService pool = Executors.newCachedThreadPool();
    private final Map<String, HttpURLConnection> running = new ConcurrentHashMap<>();
    private SharedPreferences prefs;

    @SuppressLint({"SetJavaScriptEnabled", "JavascriptInterface"})
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        prefs = getSharedPreferences("lz_secure", MODE_PRIVATE);
        root = new FrameLayout(this);
        root.setBackgroundColor(Color.parseColor("#06080b"));
        web = new WebView(this);
        root.addView(web, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        setContentView(root);

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setUserAgentString(s.getUserAgentString() + " Laufzentrale-Android/" + BuildConfigShim.versionName(this));

        final WebViewAssetLoader loader = new WebViewAssetLoader.Builder()
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();

        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                return loader.shouldInterceptRequest(request.getUrl());
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri u = request.getUrl();
                if (u.toString().startsWith(ORIGIN)) return false;
                if (!request.isForMainFrame()) return false;
                openExternal(u.toString());
                return true;
            }
        });

        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onShowCustomView(View view, CustomViewCallback callback) {
                if (fullView != null) { callback.onCustomViewHidden(); return; }
                fullView = view; fullCallback = callback;
                root.addView(view, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
                web.setVisibility(View.GONE);
                setLzImmersive(true);
            }

            @Override
            public void onHideCustomView() { leaveFullscreen(); }
        });

        web.addJavascriptInterface(new Bridge(), "LZNative");
        if (savedInstanceState != null) web.restoreState(savedInstanceState);
        else web.loadUrl(START);
    }

    private void leaveFullscreen() {
        if (fullView == null) return;
        root.removeView(fullView);
        fullView = null;
        web.setVisibility(View.VISIBLE);
        setLzImmersive(false);
        if (fullCallback != null) fullCallback.onCustomViewHidden();
        fullCallback = null;
    }

    @SuppressWarnings("deprecation")
    private void setLzImmersive(boolean on) {
        View d = getWindow().getDecorView();
        d.setSystemUiVisibility(on
                ? View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                  | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                : 0);
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        web.saveState(outState);
    }

    /** Zurück-Taste: erst Vollbild bzw. offenes Fenster schließen, dann vorherige Ansicht, erst zuletzt App verlassen. */
    @SuppressWarnings("deprecation")
    @Override
    public void onBackPressed() {
        if (fullView != null) { leaveFullscreen(); return; }
        web.evaluateJavascript("(window.__lzBack ? window.__lzBack() : false)", r -> {
            if (!"true".equals(r)) MainActivity.super.onBackPressed();
        });
    }

    @Override
    protected void onPause() {
        super.onPause();
        CookieManager.getInstance().flush();
    }

    @Override
    protected void onDestroy() {
        pool.shutdownNow();
        if (loginDialog != null) loginDialog.dismiss();
        web.destroy();
        super.onDestroy();
    }

    private void openExternal(String url) {
        try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url))); } catch (Exception ignored) { }
    }

    private void js(String code) {
        ui.post(() -> { if (web != null) web.evaluateJavascript(code, null); });
    }

    private static String q(String s) { return JSONObject.quote(s == null ? "" : s); }

    /** Coros-Anmeldung in einem eigenen Fenster; die Weiterleitung auf redirectPrefix liefert den Code an bridge.js. */
    @SuppressLint("SetJavaScriptEnabled")
    private void showLogin(String authUrl, String redirectPrefix) {
        if (loginDialog != null) loginDialog.dismiss();
        final boolean[] delivered = {false};
        Dialog d = new Dialog(this, android.R.style.Theme_Material_NoActionBar);
        d.requestWindowFeature(Window.FEATURE_NO_TITLE);
        WebView w = new WebView(this);
        w.getSettings().setJavaScriptEnabled(true);
        w.getSettings().setDomStorageEnabled(true);
        w.setWebViewClient(new WebViewClient() {
            private boolean check(String url) {
                if (url != null && url.startsWith(redirectPrefix)) {
                    delivered[0] = true;
                    js("window.__lzOAuth && window.__lzOAuth(" + q(url) + ")");
                    d.dismiss();
                    return true;
                }
                return false;
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return check(request.getUrl().toString());
            }

            @Override
            public void onPageStarted(WebView view, String url, android.graphics.Bitmap favicon) {
                if (check(url)) view.stopLoading();
            }
        });
        d.setContentView(w);
        d.setOnDismissListener(x -> {
            if (!delivered[0]) js("window.__lzOAuth && window.__lzOAuth('')");
            w.destroy();
            if (loginDialog == d) loginDialog = null;
        });
        loginDialog = d;
        d.show();
        w.loadUrl(authUrl);
    }

    /** Schnittstelle für bridge.js. Alle Methoden laufen auf einem Hintergrund-Thread der WebView. */
    private class Bridge {
        @JavascriptInterface
        public String getPref(String key) { return prefs.getString(key, ""); }

        @JavascriptInterface
        public void setPref(String key, String value) {
            if (value == null || value.isEmpty()) prefs.edit().remove(key).apply();
            else prefs.edit().putString(key, value).apply();
        }

        @JavascriptInterface
        public String appVersion() { return BuildConfigShim.versionName(MainActivity.this); }

        @JavascriptInterface
        public void openExternal(String url) { ui.post(() -> MainActivity.this.openExternal(url)); }

        @JavascriptInterface
        public void oauth(String authUrl, String redirectPrefix) { ui.post(() -> showLogin(authUrl, redirectPrefix)); }

        @JavascriptInterface
        public void cancel(String id) {
            HttpURLConnection c = running.remove(id);
            if (c != null) pool.execute(c::disconnect);
        }

        /**
         * HTTP-Anfrage. stream=true: jede Antwortzeile geht sofort an __lzNet.chunk (für SSE),
         * am Ende __lzNet.done(id, status, headers, body). Fehler: __lzNet.fail(id, text).
         */
        @JavascriptInterface
        public void request(String id, String method, String url, String headersJson, String body, boolean stream) {
            pool.execute(() -> {
                HttpURLConnection c = null;
                try {
                    c = (HttpURLConnection) new URL(url).openConnection();
                    running.put(id, c);
                    c.setRequestMethod(method);
                    c.setConnectTimeout(20000);
                    c.setReadTimeout(stream ? 300000 : 120000);
                    c.setInstanceFollowRedirects(true);
                    JSONObject h = new JSONObject(headersJson == null || headersJson.isEmpty() ? "{}" : headersJson);
                    for (Iterator<String> it = h.keys(); it.hasNext(); ) {
                        String k = it.next();
                        c.setRequestProperty(k, h.getString(k));
                    }
                    if (body != null && !body.isEmpty() && !"GET".equals(method)) {
                        c.setDoOutput(true);
                        byte[] b = body.getBytes(StandardCharsets.UTF_8);
                        c.setFixedLengthStreamingMode(b.length);
                        try (OutputStream os = c.getOutputStream()) { os.write(b); }
                    }
                    int status = c.getResponseCode();
                    JSONObject rh = new JSONObject();
                    for (Map.Entry<String, List<String>> e : c.getHeaderFields().entrySet()) {
                        if (e.getKey() != null && e.getValue() != null && !e.getValue().isEmpty())
                            rh.put(e.getKey().toLowerCase(java.util.Locale.ROOT), e.getValue().get(0));
                    }
                    InputStream in = status >= 400 ? c.getErrorStream() : c.getInputStream();
                    String text = "";
                    if (in != null) {
                        if (stream && status < 400) {
                            try (BufferedReader r = new BufferedReader(new InputStreamReader(in, StandardCharsets.UTF_8))) {
                                String line;
                                while ((line = r.readLine()) != null) {
                                    if (!running.containsKey(id)) return;
                                    js("window.__lzNet.chunk(" + q(id) + "," + q(line) + ")");
                                }
                            }
                        } else {
                            ByteArrayOutputStream buf = new ByteArrayOutputStream();
                            byte[] tmp = new byte[16384];
                            int n;
                            while ((n = in.read(tmp)) > 0) buf.write(tmp, 0, n);
                            in.close();
                            text = buf.toString("UTF-8");
                        }
                    }
                    if (running.remove(id) == null) return;
                    js("window.__lzNet.done(" + q(id) + "," + status + "," + q(rh.toString()) + "," + q(text) + ")");
                } catch (Exception e) {
                    if (running.remove(id) == null) return;
                    js("window.__lzNet.fail(" + q(id) + "," + q(e.getClass().getSimpleName() + ": " + e.getMessage()) + ")");
                } finally {
                    if (c != null) c.disconnect();
                }
            });
        }
    }
}

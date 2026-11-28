package com.fasterfollow.app;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.res.ColorStateList;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.graphics.drawable.ColorDrawable;
import android.net.ConnectivityManager;
import android.net.NetworkCapabilities;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.CookieManager;
import android.webkit.DownloadListener;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;
import android.window.OnBackInvokedCallback;
import android.window.OnBackInvokedDispatcher;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.HashMap;
import java.util.Map;

/**
 * Faster Follow — native Android shell for fasterfollow.com.
 * Pure Android framework (no third-party libraries): fast start, small size, nothing to break.
 * Targets the latest SDK: edge-to-edge insets, predictive back, WebView crash recovery.
 */
public class MainActivity extends Activity {

    static final String ORIGIN = "https://fasterfollow.com";
    static final String HOME = ORIGIN + "/?utm_source=android_app&utm_medium=app";
    static final String UA_TAG = " FasterFollowApp/" + BuildInfo.VERSION + " (Android)";
    static final int FILE_REQ = 7;
    static final int BG = Color.rgb(11, 11, 12);
    static final int GOLD = Color.rgb(255, 171, 1);

    FrameLayout root;
    WebView web;
    ProgressBar bar;
    View splash;
    LinearLayout offline;
    ValueCallback<Uri[]> fileCb;
    boolean splashGone = false;
    String failedUrl = null;
    Object backCb = null;          /* OnBackInvokedCallback on API 33+ */
    LinearLayout popupBox;         /* pop-up window (payment gateway / Apple sign-in) */
    WebView popup;
    boolean backCbOn = false;

    /* Hosts that open in their own app / the browser instead of inside the store app */
    static final String[] EXTERNAL = {
        "wa.me", "whatsapp.com", "api.whatsapp.com", "instagram.com", "tiktok.com", "snapchat.com", "t.me", "telegram.me",
        "twitter.com", "x.com", "youtube.com", "youtu.be", "facebook.com", "fb.com", "fb.me", "m.me",
        "play.google.com", "apps.apple.com", "linkedin.com", "threads.net", "maps.google.com", "goo.gl"
    };

    static boolean hostIs(String host, String d) {
        return host.equals(d) || host.endsWith("." + d);
    }

    float dp() {
        return getResources().getDisplayMetrics().density;
    }

    @SuppressWarnings("deprecation")
    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        Window w = getWindow();
        if (Build.VERSION.SDK_INT >= 30) {
            /* Same edge-to-edge behaviour on every version (Android 15+ enforces it) */
            if (Build.VERSION.SDK_INT < 35) {        /* Android 15+ is edge-to-edge already */
                w.setDecorFitsSystemWindows(false);
                w.setStatusBarColor(Color.TRANSPARENT);
                w.setNavigationBarColor(Color.TRANSPARENT);
            }
        }

        root = new FrameLayout(this);
        root.setBackgroundColor(BG);
        if (Build.VERSION.SDK_INT >= 30) {
            root.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener() {
                public WindowInsets onApplyWindowInsets(View v, WindowInsets in) {
                    android.graphics.Insets bars = in.getInsets(WindowInsets.Type.systemBars()
                            | WindowInsets.Type.displayCutout());
                    android.graphics.Insets ime = in.getInsets(WindowInsets.Type.ime());
                    v.setPadding(bars.left, bars.top, bars.right, Math.max(bars.bottom, ime.bottom));
                    return WindowInsets.CONSUMED;
                }
            });
        }

        buildWebView(state);

        bar = new ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal);
        bar.setMax(100);
        bar.setIndeterminate(false);
        bar.setProgressTintList(ColorStateList.valueOf(GOLD));
        bar.setProgressBackgroundTintList(ColorStateList.valueOf(BG));
        FrameLayout.LayoutParams bl = new FrameLayout.LayoutParams(-1, (int) (3 * dp()));
        bl.gravity = Gravity.TOP;
        root.addView(bar, bl);

        buildOffline();

        /* Overlay with the launch look until the first page paints (no white flash) */
        splash = new View(this);
        splash.setBackgroundResource(R.drawable.splash);
        root.addView(splash, new FrameLayout.LayoutParams(-1, -1));

        setContentView(root);

        if (Build.VERSION.SDK_INT >= 30) {
            /* light icons on the dark bars; the decor view exists only after setContentView */
            w.getDecorView();
            WindowInsetsController c = w.getInsetsController();
            if (c != null) {
                c.setSystemBarsAppearance(0, WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
                        | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS);
            }
        }

        if (Build.VERSION.SDK_INT >= 33) {
            backCb = new OnBackInvokedCallback() {
                public void onBackInvoked() {
                    if (popupBox != null) {
                        if (popup != null && popup.canGoBack()) popup.goBack(); else closePopup();
                    } else if (offline.getVisibility() == View.VISIBLE) offline.setVisibility(View.GONE);
                    else if (web != null && web.canGoBack()) web.goBack();
                    syncBack();
                }
            };
        }

        if (state != null) web.restoreState(state);
        if (state == null || web.getUrl() == null) web.loadUrl(startUrl(getIntent()));
    }

    void buildWebView(Bundle state) {
        web = new WebView(this);
        web.setBackgroundColor(BG);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        root.addView(web, 0, new FrameLayout.LayoutParams(-1, -1));

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setLoadWithOverviewMode(true);
        s.setUseWideViewPort(true);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setDisplayZoomControls(false);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setJavaScriptCanOpenWindowsAutomatically(true);
        s.setSupportMultipleWindows(true);       /* real pop-ups: sign-in / payment windows keep window.opener */
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(true);
        s.setCacheMode(WebSettings.LOAD_DEFAULT);
        s.setTextZoom(100);                      /* system font size must not break the layout */
        if (Build.VERSION.SDK_INT >= 26) s.setSafeBrowsingEnabled(true);
        s.setUserAgentString(s.getUserAgentString() + UA_TAG);

        CookieManager cm = CookieManager.getInstance();
        cm.setAcceptCookie(true);
        cm.setAcceptThirdPartyCookies(web, true);   /* payment gateway iframes */

        web.setWebViewClient(new Client());
        web.setWebChromeClient(new Chrome());
        web.setDownloadListener(new DownloadListener() {
            public void onDownloadStart(String url, String ua, String cd, String mime, long len) {
                if (url != null && (url.startsWith("http:") || url.startsWith("https:"))) openExternal(Uri.parse(url));
            }
        });
    }

    void buildOffline() {
        float dp = dp();
        offline = new LinearLayout(this);
        offline.setOrientation(LinearLayout.VERTICAL);
        offline.setGravity(Gravity.CENTER);
        offline.setBackgroundColor(BG);
        offline.setPadding((int) (32 * dp), 0, (int) (32 * dp), 0);
        TextView t1 = new TextView(this);
        t1.setText("ما فيه اتصال بالإنترنت");
        t1.setTextColor(Color.WHITE);
        t1.setTextSize(20);
        t1.setGravity(Gravity.CENTER);
        TextView t2 = new TextView(this);
        t2.setText("تأكد من اتصالك وجرب مرة ثانية");
        t2.setTextColor(Color.rgb(201, 201, 207));
        t2.setTextSize(15);
        t2.setGravity(Gravity.CENTER);
        t2.setPadding(0, (int) (8 * dp), 0, (int) (20 * dp));
        Button retry = new Button(this);
        retry.setText("إعادة المحاولة");
        retry.setTextColor(BG);
        retry.setTextSize(16);
        retry.setAllCaps(false);
        retry.setBackgroundColor(GOLD);
        retry.setPadding((int) (28 * dp), 0, (int) (28 * dp), 0);
        retry.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) {
                offline.setVisibility(View.GONE);
                String u = failedUrl != null ? failedUrl : HOME;
                failedUrl = null;
                web.loadUrl(u);
            }
        });
        offline.addView(t1);
        offline.addView(t2);
        offline.addView(retry, new LinearLayout.LayoutParams(-2, (int) (48 * dp)));
        offline.setVisibility(View.GONE);
        root.addView(offline, new FrameLayout.LayoutParams(-1, -1));
    }

    /* Predictive back: only intercept back while the page has history, otherwise let Android animate to home */
    void syncBack() {
        if (Build.VERSION.SDK_INT < 33 || backCb == null || web == null) return;
        boolean want = web.canGoBack() || offline.getVisibility() == View.VISIBLE || popupBox != null;
        OnBackInvokedDispatcher d = getOnBackInvokedDispatcher();
        if (want && !backCbOn) {
            d.registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, (OnBackInvokedCallback) backCb);
            backCbOn = true;
        } else if (!want && backCbOn) {
            d.unregisterOnBackInvokedCallback((OnBackInvokedCallback) backCb);
            backCbOn = false;
        }
    }

    static boolean isStore(Uri u) {
        return u != null && "https".equals(u.getScheme()) && u.getHost() != null && hostIs(u.getHost().toLowerCase(java.util.Locale.ROOT), "fasterfollow.com");
    }

    String startUrl(Intent i) {
        if (i != null && isStore(i.getData())) return i.getData().toString();
        return HOME;
    }

    @Override
    protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        setIntent(i);
        if (i != null && isStore(i.getData())) web.loadUrl(i.getData().toString());
    }

    void hideSplash() {
        if (splashGone) return;
        splashGone = true;
        getWindow().setBackgroundDrawable(new ColorDrawable(BG));
        splash.animate().alpha(0f).setDuration(220).withEndAction(new Runnable() {
            public void run() {
                splash.setVisibility(View.GONE);
            }
        });
    }

    boolean online() {
        try {
            ConnectivityManager c = (ConnectivityManager) getSystemService(CONNECTIVITY_SERVICE);
            NetworkCapabilities n = c.getNetworkCapabilities(c.getActiveNetwork());
            return n != null && n.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET);
        } catch (Exception e) {
            return true;
        }
    }

    void openExternal(Uri u) {
        try {
            Intent i = new Intent(Intent.ACTION_VIEW, u);
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            startActivity(i);
        } catch (ActivityNotFoundException e) {
            /* nothing installed can open it */
        } catch (Exception ignored) {
        }
    }

    /** true = handled outside the WebView */
    boolean route(Uri u) {
        String scheme = u.getScheme() == null ? "" : u.getScheme().toLowerCase(java.util.Locale.ROOT);
        if (scheme.equals("http") || scheme.equals("https")) {
            String host = u.getHost() == null ? "" : u.getHost().toLowerCase(java.util.Locale.ROOT);
            String blocked = blockedSignIn(host, u.getPath() == null ? "" : u.getPath());
            if (blocked != null) {
                closePopup();
                signInNotice(blocked);
                return true;
            }
            for (String d : EXTERNAL) {
                if (hostIs(host, d)) {
                    openExternal(u);
                    return true;
                }
            }
            return false;   /* store, payment gateways and 3-D Secure pages load inside the app */
        }
        if (scheme.equals("intent")) {
            try {
                Intent i = Intent.parseUri(u.toString(), Intent.URI_INTENT_SCHEME);
                i.addCategory(Intent.CATEGORY_BROWSABLE);
                i.setComponent(null);
                i.setSelector(null);
                startActivity(i);
            } catch (Exception e) {
                try {
                    Intent i = Intent.parseUri(u.toString(), Intent.URI_INTENT_SCHEME);
                    String fb = i.getStringExtra("browser_fallback_url");
                    if (fb != null && (fb.startsWith("https:") || fb.startsWith("http:"))) web.loadUrl(fb);
                } catch (Exception ignored) {
                }
            }
            return true;
        }
        if (scheme.equals("about") || scheme.equals("javascript") || scheme.equals("data") || scheme.equals("blob")) {
            return false;
        }
        /* tel:, mailto:, whatsapp:, sms:, market:, snapchat:, etc. */
        openExternal(u);
        return true;
    }

    /* Google and Facebook refuse sign-in inside any in-app web view (their policy, not a bug).
       Instead of their error page, tell the customer which sign-in works in the app. */
    static String blockedSignIn(String host, String path) {
        if (hostIs(host, "accounts.google.com") || host.equals("oauth2.googleapis.com")) {
            if (path.contains("oauth") || path.contains("signin") || path.contains("ServiceLogin")) return "Google";
        }
        if (hostIs(host, "facebook.com") || hostIs(host, "fb.com")) {
            if (path.contains("/dialog/oauth") || path.startsWith("/login") || path.contains("/oauth")) return "Facebook";
        }
        return null;
    }

    void signInNotice(String provider) {
        if (isFinishing()) return;
        new android.app.AlertDialog.Builder(this, android.R.style.Theme_DeviceDefault_Dialog_Alert)
            .setTitle("الدخول عبر " + provider)
            .setMessage("الدخول بحساب " + provider + " ما يشتغل داخل التطبيقات بسبب قيود " + provider
                + ".\n\nسجّل دخولك بالبريد الإلكتروني (نفس إيميل حسابك) أو عبر Apple، وبيطلع لك حسابك وطلباتك نفسها.")
            .setPositiveButton("تمام", null)
            .show();
    }

    void openPopup(WebView.WebViewTransport t) {
        closePopup();
        float dp = dp();
        popupBox = new LinearLayout(this);
        popupBox.setOrientation(LinearLayout.VERTICAL);
        popupBox.setBackgroundColor(BG);
        popupBox.setClickable(true);
        Button close = new Button(this);
        close.setText("إغلاق");
        close.setAllCaps(false);
        close.setTextColor(GOLD);
        close.setTextSize(16);
        close.setBackgroundColor(BG);
        close.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) {
                closePopup();
            }
        });
        LinearLayout.LayoutParams cl = new LinearLayout.LayoutParams(-2, (int) (44 * dp));
        cl.gravity = Gravity.END;
        popupBox.addView(close, cl);
        popup = new WebView(this);
        popup.setBackgroundColor(Color.WHITE);
        WebSettings ps = popup.getSettings();
        ps.setJavaScriptEnabled(true);
        ps.setDomStorageEnabled(true);
        ps.setJavaScriptCanOpenWindowsAutomatically(true);
        ps.setSupportMultipleWindows(false);
        ps.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        ps.setAllowFileAccess(false);
        ps.setTextZoom(100);
        ps.setUserAgentString(web.getSettings().getUserAgentString());
        CookieManager.getInstance().setAcceptThirdPartyCookies(popup, true);
        popup.setWebViewClient(new PopupClient());
        popup.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onCloseWindow(WebView w) {
                closePopup();
            }
        });
        popupBox.addView(popup, new LinearLayout.LayoutParams(-1, 0, 1f));
        root.addView(popupBox, root.indexOfChild(bar), new FrameLayout.LayoutParams(-1, -1));
        t.setWebView(popup);
        syncBack();
    }

    void closePopup() {
        if (popupBox == null) return;
        root.removeView(popupBox);
        if (popup != null) {
            popup.stopLoading();
            popup.destroy();
        }
        popup = null;
        popupBox = null;
        CookieManager.getInstance().flush();
        syncBack();
    }

    class PopupClient extends WebViewClient {
        boolean decide(WebView v, Uri u) {
            /* a store page in the pop-up (link with target=_blank, or the end of a payment): show it in the main view */
            if (isStore(u)) {
                final String url = u.toString();
                web.post(new Runnable() {
                    public void run() {
                        closePopup();
                        web.loadUrl(url);
                    }
                });
                return true;
            }
            boolean out = route(u);
            if (out && v.getUrl() == null) {
                web.post(new Runnable() {
                    public void run() {
                        closePopup();
                    }
                });
            }
            return out;
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
            return r.isForMainFrame() && decide(v, r.getUrl());
        }

        @Override
        public void onPageStarted(WebView v, String url, Bitmap fav) {
            /* first navigation of a window.open() may skip shouldOverrideUrlLoading */
            if (url != null && !url.startsWith("about:")) {
                Uri u = Uri.parse(url);
                if (isStore(u) || blockedSignIn(u.getHost() == null ? "" : u.getHost().toLowerCase(java.util.Locale.ROOT), u.getPath() == null ? "" : u.getPath()) != null) {
                    v.stopLoading();
                    decide(v, u);
                }
            }
        }

        @Override
        public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
            if (v == popup) {
                popup = null;
                if (popupBox != null) root.removeView(popupBox);
                popupBox = null;
                v.destroy();
            }
            return true;
        }
    }

    /* The store shows "download the app" badges for website visitors; hide them inside the app */
    static final String APP_JS =
        "(function(){try{var d=document;if(d.getElementById('ffapk-css'))return;"
        + "d.documentElement.classList.add('ff-apk');"
        + "var s=d.createElement('style');s.id='ffapk-css';"
        + "s.textContent='#ffAppBadges,.ffpwa{display:none!important}';"
        + "(d.head||d.documentElement).appendChild(s);"
        + "try{localStorage.setItem('ffpwa_installed','1')}catch(e){}}catch(e){}})();";

    /* Runs before the store script: tells it this is the installed app (standalone), so the app design loads */
    static final String STANDALONE_JS =
        "(function(){try{if(window.__ffApk)return;window.__ffApk=1;var mm=window.matchMedia;"
        + "window.matchMedia=function(q){if(/display-mode[ ]*:[ ]*(standalone|fullscreen|minimal-ui)/.test(String(q))){"
        + "return{matches:/standalone/.test(String(q)),media:String(q),onchange:null,addListener:function(){},removeListener:function(){},"
        + "addEventListener:function(){},removeEventListener:function(){},dispatchEvent:function(){return false}}}"
        + "return mm.call(window,q)};}catch(e){}})();";

    static boolean isStoreMainJs(Uri u) {
        String path = u.getPath();
        if (path == null) return false;
        int i = path.lastIndexOf('/');
        String f = path.substring(i + 1);
        return f.startsWith("ff-main.v") && f.endsWith(".js");
    }

    WebResourceResponse patchedMainJs(WebResourceRequest r) {
        HttpURLConnection c = null;
        try {
            c = (HttpURLConnection) new URL(r.getUrl().toString()).openConnection();
            c.setConnectTimeout(15000);
            c.setReadTimeout(20000);
            String ua = r.getRequestHeaders() != null ? r.getRequestHeaders().get("User-Agent") : null;
            if (ua != null) c.setRequestProperty("User-Agent", ua);
            if (c.getResponseCode() != 200) return null;
            InputStream in = c.getInputStream();
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            out.write((STANDALONE_JS + "\n").getBytes("UTF-8"));
            byte[] b = new byte[16384];
            int n;
            while ((n = in.read(b)) > 0) out.write(b, 0, n);
            in.close();
            Map<String, String> h = new HashMap<String, String>();
            h.put("Access-Control-Allow-Origin", "*");
            h.put("Cache-Control", "public, max-age=3600");
            return new WebResourceResponse("application/javascript", "utf-8", 200, "OK", h,
                    new ByteArrayInputStream(out.toByteArray()));
        } catch (Exception e) {
            return null;
        } finally {
            if (c != null) c.disconnect();
        }
    }

    class Client extends WebViewClient {
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
            try {
                if ("GET".equalsIgnoreCase(r.getMethod()) && isStoreMainJs(r.getUrl())) return patchedMainJs(r);
            } catch (Exception ignored) {
            }
            return null;
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
            return route(r.getUrl());
        }

        @Override
        public void onPageStarted(WebView v, String url, Bitmap fav) {
            bar.setVisibility(View.VISIBLE);
        }

        @Override
        public void onPageCommitVisible(WebView v, String url) {
            v.evaluateJavascript(APP_JS, null);
            hideSplash();
        }

        @Override
        public void onPageFinished(WebView v, String url) {
            v.evaluateJavascript(APP_JS, null);
            bar.setVisibility(View.GONE);
            hideSplash();
            CookieManager.getInstance().flush();
            syncBack();
        }

        @Override
        public void doUpdateVisitedHistory(WebView v, String url, boolean reload) {
            syncBack();
        }

        @Override
        public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) {
            if (!r.isForMainFrame()) return;
            int c = e.getErrorCode();
            if (!online() || c == ERROR_HOST_LOOKUP || c == ERROR_CONNECT || c == ERROR_TIMEOUT) {
                failedUrl = r.getUrl().toString();
                offline.setVisibility(View.VISIBLE);
                hideSplash();
                syncBack();
            }
        }

        /* The WebView renderer was killed (low memory / update): rebuild it instead of crashing the app */
        @Override
        public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
            String last = v.getUrl();
            if (v == web) {
                root.removeView(web);
                web.destroy();
                web = null;
                buildWebView(null);
                web.loadUrl(last != null && last.startsWith(ORIGIN) ? last : HOME);
            }
            return true;
        }
    }

    class Chrome extends WebChromeClient {
        @Override
        public boolean onCreateWindow(WebView v, boolean dialog, boolean userGesture, android.os.Message msg) {
            openPopup((WebView.WebViewTransport) msg.obj);
            msg.sendToTarget();
            return true;
        }

        @Override
        public void onProgressChanged(WebView v, int p) {
            bar.setProgress(p);
            if (p >= 100) bar.setVisibility(View.GONE);
            if (p >= 70) hideSplash();
        }

        @Override
        public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
            if (fileCb != null) fileCb.onReceiveValue(null);
            fileCb = cb;
            try {
                startActivityForResult(p.createIntent(), FILE_REQ);
            } catch (Exception e) {
                fileCb = null;
                return false;
            }
            return true;
        }
    }

    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        if (req == FILE_REQ) {
            if (fileCb != null) {
                fileCb.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(res, data));
                fileCb = null;
            }
            return;
        }
        super.onActivityResult(req, res, data);
    }

    /* Android 12 and older. Android 13+ uses the OnBackInvokedCallback above (predictive back),
       so this is never relied on there. */
    @SuppressWarnings("deprecation")
    @android.annotation.SuppressLint("GestureBackNavigation")
    @Override
    public void onBackPressed() {
        if (popupBox != null) {
            if (popup != null && popup.canGoBack()) popup.goBack(); else closePopup();
            return;
        }
        if (offline.getVisibility() == View.VISIBLE) {
            offline.setVisibility(View.GONE);
            return;
        }
        if (web != null && web.canGoBack()) web.goBack();
        else moveTaskToBack(true);
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        if (web != null) web.saveState(out);
    }

    @Override
    protected void onPause() {
        super.onPause();
        CookieManager.getInstance().flush();   /* keeps the customer signed in */
        if (web != null) web.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (web != null) web.onResume();
    }

    @Override
    protected void onDestroy() {
        closePopup();
        if (web != null) {
            ViewGroup p = (ViewGroup) web.getParent();
            if (p != null) p.removeView(web);
            web.destroy();
            web = null;
        }
        super.onDestroy();
    }
}

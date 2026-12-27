package online.uzarticle.app;

import android.annotation.SuppressLint;
import android.app.AlertDialog;
import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
import android.net.ConnectivityManager;
import android.net.NetworkCapabilities;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.View;
import android.webkit.CookieManager;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;

import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.annotation.NonNull;
import androidx.appcompat.app.AppCompatActivity;
import androidx.biometric.BiometricManager;
import androidx.biometric.BiometricPrompt;
import androidx.core.content.ContextCompat;

import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.concurrent.Executors;

public class MainActivity extends AppCompatActivity {

    private static final String DEFAULT_START_URL = "https://uzarticle.online";
    private static final String REMOTE_CONFIG_URL = "https://api.uzarticle.online/v1/app-config";

    private WebView webView;
    private LinearLayout remoteBanner;
    private TextView remoteBannerText;
    private TextView remoteBannerClose;
    private LinearLayout overlayPanel;
    private TextView overlayTitle;
    private TextView overlayMessage;
    private Button overlayRetryBtn;

    private ValueCallback<Uri[]> filePathCallback;
    private final Handler mainHandler = new Handler(Looper.getMainLooper());
    private String activeStartUrl = DEFAULT_START_URL;
    private boolean pageHasError = false;
    private boolean unlockedThisSession = false;
    private static final String SEC_PREFS = "article_security";
    private static final String KEY_BIO = "biometric_enabled";

    private final ActivityResultLauncher<Intent> fileChooserLauncher =
            registerForActivityResult(new ActivityResultContracts.StartActivityForResult(), result -> {
                if (filePathCallback == null) return;
                Uri[] results = null;
                if (result.getResultCode() == RESULT_OK && result.getData() != null) {
                    Intent data = result.getData();
                    if (data.getClipData() != null) {
                        int count = data.getClipData().getItemCount();
                        results = new Uri[count];
                        for (int i = 0; i < count; i++) {
                            results[i] = data.getClipData().getItemAt(i).getUri();
                        }
                    } else if (data.getData() != null) {
                        results = new Uri[]{ data.getData() };
                    }
                }
                filePathCallback.onReceiveValue(results);
                filePathCallback = null;
            });

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_main);
        DataTracker.syncTraffic(this);

        webView = findViewById(R.id.webView);
        remoteBanner = findViewById(R.id.remoteBanner);
        remoteBannerText = findViewById(R.id.remoteBannerText);
        remoteBannerClose = findViewById(R.id.remoteBannerClose);
        overlayPanel = findViewById(R.id.overlayPanel);
        overlayTitle = findViewById(R.id.overlayTitle);
        overlayMessage = findViewById(R.id.overlayMessage);
        overlayRetryBtn = findViewById(R.id.overlayRetryBtn);

        remoteBannerClose.setOnClickListener(v -> remoteBanner.setVisibility(View.GONE));
        overlayRetryBtn.setOnClickListener(v -> {
            pageHasError = false;
            overlayPanel.setVisibility(View.GONE);
            applyCacheMode();
            webView.loadUrl(activeStartUrl);
            fetchRemoteConfig();
        });

        webView.setOverScrollMode(View.OVER_SCROLL_NEVER);
        webView.setVerticalScrollBarEnabled(false);
        webView.setHorizontalScrollBarEnabled(false);
        webView.setBackgroundColor(Color.parseColor("#0B1F3A"));

        WebSettings s = webView.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setLoadWithOverviewMode(true);
        s.setUseWideViewPort(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setSupportMultipleWindows(false);
        s.setAllowFileAccess(true);
        applyCacheMode();

        webView.addJavascriptInterface(new ArticleJsBridge(), "ArticleApp");

        CookieManager cm = CookieManager.getInstance();
        cm.setAcceptCookie(true);
        cm.setAcceptThirdPartyCookies(webView, true);

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                String scheme = uri.getScheme() == null ? "" : uri.getScheme();
                String host = uri.getHost() == null ? "" : uri.getHost().toLowerCase();

                if (!scheme.equals("http") && !scheme.equals("https")) {
                    openExternal(uri);
                    return true;
                }
                if (host.equals("t.me") || host.endsWith(".t.me") || host.equals("telegram.me")) {
                    openExternal(uri);
                    return true;
                }
                return false;
            }

            @Override
            public void onLoadResource(WebView view, String url) {
                super.onLoadResource(view, url);
                DataTracker.recordResource(MainActivity.this, url);
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                CookieManager.getInstance().flush();
                injectNativeSelectionCss(view);
                DataTracker.syncTraffic(MainActivity.this);
                if (!pageHasError && overlayPanel.getVisibility() == View.VISIBLE
                        && !"Maintenance".equals(overlayTitle.getText().toString())) {
                    overlayPanel.setVisibility(View.GONE);
                }
            }

            @Override
            public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                if (request.isForMainFrame()) {
                    pageHasError = true;
                    showOverlay("No internet connection", "Please check your connection and tap Retry.", true);
                }
            }
        });

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (filePathCallback != null) filePathCallback.onReceiveValue(null);
                filePathCallback = callback;
                try {
                    fileChooserLauncher.launch(params.createIntent());
                } catch (Exception e) {
                    filePathCallback = null;
                    return false;
                }
                return true;
            }
        });

        if (savedInstanceState != null) {
            webView.restoreState(savedInstanceState);
        } else {
            webView.loadUrl(activeStartUrl);
        }

        fetchRemoteConfig();
        maybePromptBiometric();
    }

    @Override
    protected void onResume() {
        super.onResume();
        DataTracker.syncTraffic(this);
    }

    @Override
    protected void onPause() {
        DataTracker.syncTraffic(this);
        super.onPause();
    }

    private void applyCacheMode() {
        WebSettings s = webView.getSettings();
        if (isNetworkAvailable()) {
            s.setCacheMode(WebSettings.LOAD_DEFAULT);
        } else {
            s.setCacheMode(WebSettings.LOAD_CACHE_ELSE_NETWORK);
        }
    }

    private boolean isNetworkAvailable() {
        ConnectivityManager cm = (ConnectivityManager) getSystemService(Context.CONNECTIVITY_SERVICE);
        if (cm == null) return false;
        NetworkCapabilities caps = cm.getNetworkCapabilities(cm.getActiveNetwork());
        return caps != null && (
                caps.hasTransport(NetworkCapabilities.TRANSPORT_WIFI) ||
                caps.hasTransport(NetworkCapabilities.TRANSPORT_CELLULAR) ||
                caps.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET)
        );
    }

    private void showOverlay(String title, String message, boolean showRetry) {
        overlayTitle.setText(title);
        overlayMessage.setText(message);
        overlayRetryBtn.setVisibility(showRetry ? View.VISIBLE : View.GONE);
        overlayPanel.setVisibility(View.VISIBLE);
    }

    private void fetchRemoteConfig() {
        if (!isNetworkAvailable()) return;
        Executors.newSingleThreadExecutor().execute(() -> {
            HttpURLConnection conn = null;
            try {
                URL url = new URL(REMOTE_CONFIG_URL + "?t=" + System.currentTimeMillis());
                conn = (HttpURLConnection) url.openConnection();
                conn.setConnectTimeout(6000);
                conn.setReadTimeout(6000);
                conn.setRequestMethod("GET");
                if (conn.getResponseCode() != 200) return;

                BufferedReader br = new BufferedReader(new InputStreamReader(conn.getInputStream()));
                StringBuilder sb = new StringBuilder();
                String line;
                while ((line = br.readLine()) != null) sb.append(line);
                br.close();

                String raw = sb.toString().trim();
                if (!raw.startsWith("{")) return;
                JSONObject cfg = new JSONObject(raw);
                mainHandler.post(() -> applyRemoteConfig(cfg));
            } catch (Exception ignored) {
            } finally {
                if (conn != null) conn.disconnect();
            }
        });
    }

    private void applyRemoteConfig(JSONObject cfg) {
        if (isFinishing() || isDestroyed()) return;

        JSONObject maint = cfg.optJSONObject("maintenance");
        if (maint != null && maint.optBoolean("enabled", false)) {
            String msg = maint.optString("message", "Article is temporarily under maintenance. Please check back soon.");
            showOverlay("Maintenance", msg, true);
        }

        JSONObject banner = cfg.optJSONObject("banner");
        if (banner != null && banner.optBoolean("enabled", false)) {
            String text = banner.optString("text", "");
            String link = banner.optString("url", "");
            String bg = banner.optString("bg_color", "#2563EB");
            if (!text.isEmpty()) {
                remoteBannerText.setText(text);
                try { remoteBanner.setBackgroundColor(Color.parseColor(bg)); } catch (Exception ignored) {}
                remoteBanner.setVisibility(View.VISIBLE);
                if (!link.isEmpty()) {
                    remoteBannerText.setOnClickListener(v -> openExternal(Uri.parse(link)));
                } else {
                    remoteBannerText.setOnClickListener(null);
                }
            }
        } else {
            remoteBanner.setVisibility(View.GONE);
        }

        JSONObject upd = cfg.optJSONObject("update");
        if (upd != null) {
            int latestCode = upd.optInt("latest_version_code", BuildConfig.VERSION_CODE);
            String latestName = upd.optString("latest_version_name", "New Version");
            String notes = upd.optString("notes", "A new version of Article is ready.");
            String apkUrl = upd.optString("apk_url", DEFAULT_START_URL);
            boolean force = upd.optBoolean("force", false);

            if (latestCode > BuildConfig.VERSION_CODE && !apkUrl.isEmpty()) {
                AlertDialog.Builder b = new AlertDialog.Builder(this)
                        .setTitle("Update available (" + latestName + ")")
                        .setMessage(notes)
                        .setPositiveButton("Update", (d, w) -> openExternal(Uri.parse(apkUrl)));
                if (!force) {
                    b.setNegativeButton("Later", null);
                } else {
                    b.setCancelable(false);
                }
                b.show();
            }
        }
    }

    public class ArticleJsBridge {
        @JavascriptInterface
        public String getApiBase() {
            return "https://api.uzarticle.online";
        }

        @JavascriptInterface
        public String getVersion() {
            return BuildConfig.VERSION_NAME;
        }

        @JavascriptInterface
        public int getVersionCode() {
            return BuildConfig.VERSION_CODE;
        }

        @JavascriptInterface
        public void openDataStorage() {
            mainHandler.post(() -> startActivity(new Intent(MainActivity.this, DataStorageActivity.class)));
        }

        @JavascriptInterface
        public void clearCache() {
            mainHandler.post(() -> {
                webView.clearCache(true);
                DataTracker.clearCache(MainActivity.this);
            });
        }

        @JavascriptInterface
        public void downloadMedia(String id, String title, String url, String type) {
            DownloadStore.download(MainActivity.this, id, title, url, type);
        }

        @JavascriptInterface
        public String getDownloadsJson() {
            return DownloadStore.list(MainActivity.this).toString();
        }

        @JavascriptInterface
        public boolean deleteDownload(String id) {
            return DownloadStore.delete(MainActivity.this, id);
        }

        @JavascriptInterface
        public void updateWidget(int streak, int coins, String word, String meaning) {
            mainHandler.post(() -> ArticleWidgetProvider.saveAndRefresh(MainActivity.this, streak, coins, word, meaning));
        }

        @JavascriptInterface
        public boolean isBiometricAvailable() {
            return isBiometricAvailableInternal();
        }

        @JavascriptInterface
        public boolean isBiometricEnabled() {
            return isBiometricEnabledInternal();
        }

        @JavascriptInterface
        public void setBiometricEnabled(boolean enabled) {
            getSharedPreferences(SEC_PREFS, Context.MODE_PRIVATE).edit()
                    .putBoolean(KEY_BIO, enabled)
                    .apply();
            if (enabled) unlockedThisSession = true;
        }

        @JavascriptInterface
        public void checkUpdate() {
            mainHandler.post(MainActivity.this::fetchRemoteConfig);
        }

        @JavascriptInterface
        public void openExternal(String url) {
            if (url != null && !url.isEmpty()) {
                mainHandler.post(() -> MainActivity.this.openExternal(Uri.parse(url)));
            }
        }

        @JavascriptInterface
        public void share(String title, String text) {
            mainHandler.post(() -> {
                Intent i = new Intent(Intent.ACTION_SEND);
                i.setType("text/plain");
                i.putExtra(Intent.EXTRA_SUBJECT, title == null ? "Article" : title);
                i.putExtra(Intent.EXTRA_TEXT, text == null ? DEFAULT_START_URL : text);
                startActivity(Intent.createChooser(i, "Share"));
            });
        }
    }

    private boolean isBiometricAvailableInternal() {
        BiometricManager bm = BiometricManager.from(this);
        int res = bm.canAuthenticate(
                BiometricManager.Authenticators.BIOMETRIC_WEAK |
                BiometricManager.Authenticators.DEVICE_CREDENTIAL
        );
        return res == BiometricManager.BIOMETRIC_SUCCESS;
    }

    private boolean isBiometricEnabledInternal() {
        return getSharedPreferences(SEC_PREFS, Context.MODE_PRIVATE).getBoolean(KEY_BIO, false);
    }

    private void maybePromptBiometric() {
        if (unlockedThisSession || !isBiometricEnabledInternal() || !isBiometricAvailableInternal()) {
            return;
        }
        webView.setVisibility(View.INVISIBLE);
        BiometricPrompt prompt = new BiometricPrompt(
                this,
                ContextCompat.getMainExecutor(this),
                new BiometricPrompt.AuthenticationCallback() {
                    @Override
                    public void onAuthenticationSucceeded(@NonNull BiometricPrompt.AuthenticationResult result) {
                        unlockedThisSession = true;
                        webView.setVisibility(View.VISIBLE);
                    }

                    @Override
                    public void onAuthenticationError(int errorCode, @NonNull CharSequence errString) {
                        finish();
                    }
                }
        );
        BiometricPrompt.PromptInfo info = new BiometricPrompt.PromptInfo.Builder()
                .setTitle("Unlock Article")
                .setSubtitle("Verify your identity to continue")
                .setAllowedAuthenticators(
                        BiometricManager.Authenticators.BIOMETRIC_WEAK |
                        BiometricManager.Authenticators.DEVICE_CREDENTIAL
                )
                .build();
        prompt.authenticate(info);
    }

    private void injectNativeSelectionCss(WebView view) {
        String js = "(function(){"
                + "if(document.getElementById('article-native-select'))return;"
                + "var st=document.createElement('style');"
                + "st.id='article-native-select';"
                + "st.textContent='body,button,nav,header,footer,aside,[role=\"button\"],.btn,.badge,.bottom-nav,.topbar{-webkit-user-select:none!important;user-select:none!important;-webkit-touch-callout:none!important;}input,textarea,[contenteditable=\"true\"],article,.prose,.reading-passage,.lesson-content,.selectable,.chat-bubble,.message-text,pre,code{-webkit-user-select:text!important;user-select:text!important;-webkit-touch-callout:default!important;}';"
                + "document.head.appendChild(st);"
                + "})();";
        view.evaluateJavascript(js, null);
    }

    private void openExternal(Uri uri) {
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, uri));
        } catch (Exception ignored) {
        }
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        webView.saveState(outState);
    }

    @Override
    public void onBackPressed() {
        if (webView.canGoBack()) {
            webView.goBack();
        } else {
            super.onBackPressed();
        }
    }
}

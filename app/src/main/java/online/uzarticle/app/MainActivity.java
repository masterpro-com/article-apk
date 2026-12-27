package online.uzarticle.app;

import android.app.AlertDialog;
import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.Typeface;
import android.net.ConnectivityManager;
import android.net.NetworkCapabilities;
import android.net.Uri;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;

import androidx.annotation.NonNull;
import androidx.appcompat.app.AppCompatActivity;
import androidx.biometric.BiometricManager;
import androidx.biometric.BiometricPrompt;
import androidx.core.content.ContextCompat;

import org.json.JSONArray;
import org.json.JSONObject;

public class MainActivity extends AppCompatActivity {

    private static final String SEC_PREFS = "article_security";
    private static final String KEY_BIO = "biometric_enabled";

    private TextView headerTitle, headerStatus;
    private TextView tabHome, tabArticles, tabMedia, tabSettings;
    private LinearLayout contentContainer;
    private String currentTab = "home";
    private boolean unlockedThisSession = false;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_main);
        DataTracker.syncTraffic(this);

        headerTitle = findViewById(R.id.headerTitle);
        headerStatus = findViewById(R.id.headerStatus);
        tabHome = findViewById(R.id.tabHome);
        tabArticles = findViewById(R.id.tabArticles);
        tabMedia = findViewById(R.id.tabMedia);
        tabSettings = findViewById(R.id.tabSettings);
        contentContainer = findViewById(R.id.contentContainer);

        tabHome.setOnClickListener(v -> switchTab("home"));
        tabArticles.setOnClickListener(v -> switchTab("articles"));
        tabMedia.setOnClickListener(v -> switchTab("media"));
        tabSettings.setOnClickListener(v -> switchTab("settings"));

        switchTab("home");
        maybePromptBiometric();
        checkUpdates(false);
    }

    @Override
    protected void onResume() {
        super.onResume();
        DataTracker.syncTraffic(this);
        updateStatusBadge();
    }

    @Override
    protected void onPause() {
        DataTracker.syncTraffic(this);
        super.onPause();
    }

    private void updateStatusBadge() {
        if (isOnline()) {
            headerStatus.setText("Online");
            headerStatus.setTextColor(Color.parseColor("#34D399"));
        } else {
            headerStatus.setText("Offline Mode");
            headerStatus.setTextColor(Color.parseColor("#FBBF24"));
        }
    }

    private boolean isOnline() {
        ConnectivityManager cm = (ConnectivityManager) getSystemService(Context.CONNECTIVITY_SERVICE);
        if (cm == null) return false;
        NetworkCapabilities caps = cm.getNetworkCapabilities(cm.getActiveNetwork());
        return caps != null && (
                caps.hasTransport(NetworkCapabilities.TRANSPORT_WIFI) ||
                caps.hasTransport(NetworkCapabilities.TRANSPORT_CELLULAR) ||
                caps.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET)
        );
    }

    private void switchTab(String tab) {
        currentTab = tab;
        updateStatusBadge();
        int active = Color.parseColor("#60A5FA");
        int idle = Color.parseColor("#94A3B8");

        tabHome.setTextColor("home".equals(tab) ? active : idle);
        tabHome.setTypeface(null, "home".equals(tab) ? Typeface.BOLD : Typeface.NORMAL);
        tabArticles.setTextColor("articles".equals(tab) ? active : idle);
        tabArticles.setTypeface(null, "articles".equals(tab) ? Typeface.BOLD : Typeface.NORMAL);
        tabMedia.setTextColor("media".equals(tab) ? active : idle);
        tabMedia.setTypeface(null, "media".equals(tab) ? Typeface.BOLD : Typeface.NORMAL);
        tabSettings.setTextColor("settings".equals(tab) ? active : idle);
        tabSettings.setTypeface(null, "settings".equals(tab) ? Typeface.BOLD : Typeface.NORMAL);

        contentContainer.removeAllViews();
        if ("home".equals(tab)) {
            headerTitle.setText("Article");
            renderHome();
        } else if ("articles".equals(tab)) {
            headerTitle.setText("Articles");
            renderArticles();
        } else if ("media".equals(tab)) {
            headerTitle.setText("Media");
            renderMedia();
        } else {
            headerTitle.setText("Settings");
            renderSettings();
        }
    }

    private void renderHome() {
        addSectionHeader("Overview", "Native app powered by api.uzarticle.online");

        LinearLayout kpiRow = new LinearLayout(this);
        kpiRow.setOrientation(LinearLayout.HORIZONTAL);
        kpiRow.addView(buildKpiCard("DATA USED", DataTracker.formatBytes(DataTracker.getTotalRx(this) + DataTracker.getTotalTx(this)), "#60A5FA"), lpWeight(1, 0, 6));
        kpiRow.addView(buildKpiCard("OFFLINE FILES", String.valueOf(DownloadStore.list(this).length()), "#34D399"), lpWeight(1, 6, 0));
        contentContainer.addView(kpiRow, lpMarginTop(10));

        addSectionHeader("Latest Articles", "Tap to read offline or select text");
        LinearLayout artBox = new LinearLayout(this);
        artBox.setOrientation(LinearLayout.VERTICAL);
        contentContainer.addView(artBox);

        addSectionHeader("Latest Media", "Audio & video lessons");
        LinearLayout medBox = new LinearLayout(this);
        medBox.setOrientation(LinearLayout.VERTICAL);
        contentContainer.addView(medBox);

        ApiClient.getJson(this, "/v1/articles", new ApiClient.Callback() {
            @Override
            public void onSuccess(String rawJson, boolean fromCache) {
                if (!"home".equals(currentTab)) return;
                artBox.removeAllViews();
                JSONArray arr = ApiClient.extractArray(rawJson, "articles");
                int max = Math.min(arr.length(), 4);
                if (max == 0) {
                    artBox.addView(buildInfoCard("No articles synced yet."));
                    return;
                }
                for (int i = 0; i < max; i++) {
                    JSONObject obj = arr.optJSONObject(i);
                    if (obj != null) artBox.addView(buildArticleCard(obj), lpMarginTop(8));
                }
            }

            @Override
            public void onError(String message) {
                if (!"home".equals(currentTab)) return;
                artBox.removeAllViews();
                artBox.addView(buildInfoCard("Unable to load articles (" + message + ")."));
            }
        });

        ApiClient.getJson(this, "/v1/media", new ApiClient.Callback() {
            @Override
            public void onSuccess(String rawJson, boolean fromCache) {
                if (!"home".equals(currentTab)) return;
                medBox.removeAllViews();
                JSONArray arr = ApiClient.extractArray(rawJson, "media");
                int max = Math.min(arr.length(), 4);
                if (max == 0) {
                    medBox.addView(buildInfoCard("No media lessons synced yet."));
                    return;
                }
                for (int i = 0; i < max; i++) {
                    JSONObject obj = arr.optJSONObject(i);
                    if (obj != null) medBox.addView(buildMediaCard(obj), lpMarginTop(8));
                }
            }

            @Override
            public void onError(String message) {
                if (!"home".equals(currentTab)) return;
                medBox.removeAllViews();
                medBox.addView(buildInfoCard("Unable to load media (" + message + ")."));
            }
        });
    }

    private void renderArticles() {
        final TextView status = buildMutedText("Loading articles from api.uzarticle.online...");
        contentContainer.addView(status);

        ApiClient.getJson(this, "/v1/articles", new ApiClient.Callback() {
            @Override
            public void onSuccess(String rawJson, boolean fromCache) {
                if (!"articles".equals(currentTab)) return;
                contentContainer.removeAllViews();
                JSONArray arr = ApiClient.extractArray(rawJson, "articles");
                if (arr.length() == 0) {
                    contentContainer.addView(buildInfoCard("No published articles found."));
                    return;
                }
                for (int i = 0; i < arr.length(); i++) {
                    JSONObject obj = arr.optJSONObject(i);
                    if (obj != null) contentContainer.addView(buildArticleCard(obj), lpMarginTop(i == 0 ? 0 : 10));
                }
            }

            @Override
            public void onError(String message) {
                if (!"articles".equals(currentTab)) return;
                status.setText("Offline and no cached articles yet (" + message + ").");
            }
        });
    }

    private void renderMedia() {
        final TextView status = buildMutedText("Loading media lessons from api.uzarticle.online...");
        contentContainer.addView(status);

        ApiClient.getJson(this, "/v1/media", new ApiClient.Callback() {
            @Override
            public void onSuccess(String rawJson, boolean fromCache) {
                if (!"media".equals(currentTab)) return;
                contentContainer.removeAllViews();
                JSONArray arr = ApiClient.extractArray(rawJson, "media");
                if (arr.length() == 0) {
                    contentContainer.addView(buildInfoCard("No media lessons found."));
                    return;
                }
                for (int i = 0; i < arr.length(); i++) {
                    JSONObject obj = arr.optJSONObject(i);
                    if (obj != null) contentContainer.addView(buildMediaCard(obj), lpMarginTop(i == 0 ? 0 : 10));
                }
            }

            @Override
            public void onError(String message) {
                if (!"media".equals(currentTab)) return;
                status.setText("Offline and no cached media yet (" + message + ").");
            }
        });
    }

    private void renderSettings() {
        addSectionHeader("App & Storage", "Native controls (zero web deploy)");
        contentContainer.addView(buildSettingsRow(
                "Data & Storage",
                "7-day traffic chart, cache, offline downloads & logs",
                ">",
                () -> startActivity(new Intent(this, DataStorageActivity.class))
        ), lpMarginTop(8));

        boolean bioAvail = isBiometricAvailableInternal();
        boolean bioOn = isBiometricEnabledInternal();
        contentContainer.addView(buildSettingsRow(
                "Biometric App Lock",
                bioAvail ? "Require fingerprint or PIN when opening Article" : "Not available on this device",
                bioAvail ? (bioOn ? "ON" : "OFF") : "-",
                () -> {
                    if (!bioAvail) {
                        Toast.makeText(this, "No screen lock or biometric enrolled", Toast.LENGTH_SHORT).show();
                        return;
                    }
                    boolean next = !isBiometricEnabledInternal();
                    getSharedPreferences(SEC_PREFS, Context.MODE_PRIVATE).edit().putBoolean(KEY_BIO, next).apply();
                    if (next) unlockedThisSession = true;
                    Toast.makeText(this, next ? "Biometric lock enabled" : "Biometric lock disabled", Toast.LENGTH_SHORT).show();
                    switchTab("settings");
                }
        ), lpMarginTop(8));

        contentContainer.addView(buildSettingsRow(
                "Clear App Cache",
                "Clear cached JSON data and temporary files",
                "Clear",
                () -> {
                    ApiClient.clearApiCache(this);
                    long freed = DataTracker.clearCache(this);
                    Toast.makeText(this, "Cleared cache (" + DataTracker.formatBytes(freed) + ")", Toast.LENGTH_SHORT).show();
                }
        ), lpMarginTop(8));

        contentContainer.addView(buildSettingsRow(
                "Check for Updates",
                "Current version: v" + BuildConfig.VERSION_NAME,
                "Check",
                () -> checkUpdates(true)
        ), lpMarginTop(8));

        addSectionHeader("Official", "Article Platform");
        contentContainer.addView(buildSettingsRow(
                "Official Telegram",
                "t.me/UzArticleOnline",
                ">",
                () -> openExternal("https://t.me/UzArticleOnline")
        ), lpMarginTop(8));

        contentContainer.addView(buildSettingsRow(
                "Support Email",
                "help@uzarticle.online",
                ">",
                () -> openExternal("mailto:help@uzarticle.online")
        ), lpMarginTop(8));
    }

    private View buildArticleCard(JSONObject obj) {
        final String title = obj.optString("title", "Untitled Article");
        final String slug = obj.optString("slug", obj.optString("id", ""));
        final String level = obj.optString("level", "IELTS");
        final String excerpt = ApiClient.stripHtml(firstNonEmpty(obj.optString("excerpt", ""), obj.optString("summary", ""), obj.optString("content", "")));
        final String body = firstNonEmpty(obj.optString("content", ""), obj.optString("body", ""), obj.optString("summary", ""));
        final String createdAt = obj.optString("created_at", "");

        LinearLayout card = makeCard();
        TextView badge = new TextView(this);
        badge.setText(level.toUpperCase());
        badge.setTextColor(Color.parseColor("#34D399"));
        badge.setTextSize(11f);
        badge.setTypeface(null, Typeface.BOLD);
        card.addView(badge);

        TextView tvTitle = new TextView(this);
        tvTitle.setText(title);
        tvTitle.setTextColor(Color.WHITE);
        tvTitle.setTextSize(15.5f);
        tvTitle.setTypeface(null, Typeface.BOLD);
        card.addView(tvTitle, lpMarginTop(4));

        if (!excerpt.isEmpty()) {
            TextView tvSub = new TextView(this);
            tvSub.setText(excerpt.length() > 110 ? excerpt.substring(0, 107) + "..." : excerpt);
            tvSub.setTextColor(Color.parseColor("#CBD5E1"));
            tvSub.setTextSize(13f);
            card.addView(tvSub, lpMarginTop(4));
        }

        card.setOnClickListener(v -> {
            Intent i = new Intent(this, ArticleReaderActivity.class);
            i.putExtra("title", title);
            i.putExtra("slug", slug);
            i.putExtra("level", level);
            i.putExtra("body", body);
            i.putExtra("created_at", createdAt);
            startActivity(i);
        });
        return card;
    }

    private View buildMediaCard(JSONObject obj) {
        final String id = obj.optString("id", "");
        final String title = obj.optString("title", "Media Lesson");
        final String desc = obj.optString("description", "");
        final String mediaUrl = obj.optString("media_url", "");
        final String mediaType = obj.optString("media_type", "media");
        final String level = obj.optString("level", "");
        final String author = obj.optString("author_name", "Article");

        LinearLayout card = makeCard();
        TextView badge = new TextView(this);
        badge.setText(mediaType.toUpperCase() + (level.isEmpty() ? "" : "  •  " + level));
        badge.setTextColor(Color.parseColor("#60A5FA"));
        badge.setTextSize(11f);
        badge.setTypeface(null, Typeface.BOLD);
        card.addView(badge);

        TextView tvTitle = new TextView(this);
        tvTitle.setText(title);
        tvTitle.setTextColor(Color.WHITE);
        tvTitle.setTextSize(15.5f);
        tvTitle.setTypeface(null, Typeface.BOLD);
        card.addView(tvTitle, lpMarginTop(4));

        TextView tvMeta = new TextView(this);
        tvMeta.setText(author + "  •  Tap to play or download offline");
        tvMeta.setTextColor(Color.parseColor("#94A3B8"));
        tvMeta.setTextSize(12f);
        card.addView(tvMeta, lpMarginTop(4));

        card.setOnClickListener(v -> {
            Intent i = new Intent(this, MediaPlayerActivity.class);
            i.putExtra("id", id);
            i.putExtra("title", title);
            i.putExtra("description", desc);
            i.putExtra("media_url", mediaUrl);
            i.putExtra("media_type", mediaType);
            i.putExtra("level", level);
            i.putExtra("author_name", author);
            startActivity(i);
        });
        return card;
    }

    private View buildSettingsRow(String title, String subtitle, String rightText, Runnable action) {
        LinearLayout row = makeCard();
        row.setOrientation(LinearLayout.HORIZONTAL);
        row.setGravity(Gravity.CENTER_VERTICAL);

        LinearLayout left = new LinearLayout(this);
        left.setOrientation(LinearLayout.VERTICAL);

        TextView tvTitle = new TextView(this);
        tvTitle.setText(title);
        tvTitle.setTextColor(Color.WHITE);
        tvTitle.setTextSize(15f);
        tvTitle.setTypeface(null, Typeface.BOLD);
        left.addView(tvTitle);

        TextView tvSub = new TextView(this);
        tvSub.setText(subtitle);
        tvSub.setTextColor(Color.parseColor("#94A3B8"));
        tvSub.setTextSize(12f);
        left.addView(tvSub, lpMarginTop(2));

        row.addView(left, new LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f));

        TextView right = new TextView(this);
        right.setText(rightText);
        right.setTextColor(Color.parseColor("#60A5FA"));
        right.setTextSize(13f);
        right.setTypeface(null, Typeface.BOLD);
        row.addView(right);

        row.setOnClickListener(v -> action.run());
        return row;
    }

    private View buildKpiCard(String label, String value, String colorHex) {
        LinearLayout card = makeCard();
        TextView tvL = new TextView(this);
        tvL.setText(label);
        tvL.setTextColor(Color.parseColor("#94A3B8"));
        tvL.setTextSize(11f);
        tvL.setTypeface(null, Typeface.BOLD);
        card.addView(tvL);

        TextView tvV = new TextView(this);
        tvV.setText(value);
        tvV.setTextColor(Color.parseColor(colorHex));
        tvV.setTextSize(18f);
        tvV.setTypeface(null, Typeface.BOLD);
        card.addView(tvV, lpMarginTop(4));
        return card;
    }

    private View buildInfoCard(String msg) {
        LinearLayout card = makeCard();
        TextView tv = buildMutedText(msg);
        card.addView(tv);
        return card;
    }

    private LinearLayout makeCard() {
        float d = getResources().getDisplayMetrics().density;
        LinearLayout card = new LinearLayout(this);
        card.setOrientation(LinearLayout.VERTICAL);
        card.setBackgroundResource(R.drawable.card_bg);
        int pad = (int) (14 * d);
        card.setPadding(pad, pad, pad, pad);
        return card;
    }

    private void addSectionHeader(String title, String subtitle) {
        float d = getResources().getDisplayMetrics().density;
        TextView tv = new TextView(this);
        tv.setText(title);
        tv.setTextColor(Color.WHITE);
        tv.setTextSize(16f);
        tv.setTypeface(null, Typeface.BOLD);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT);
        lp.topMargin = (int) (16 * d);
        contentContainer.addView(tv, lp);

        if (subtitle != null && !subtitle.isEmpty()) {
            contentContainer.addView(buildMutedText(subtitle));
        }
    }

    private TextView buildMutedText(String text) {
        TextView tv = new TextView(this);
        tv.setText(text);
        tv.setTextColor(Color.parseColor("#94A3B8"));
        tv.setTextSize(12.5f);
        return tv;
    }

    private LinearLayout.LayoutParams lpMarginTop(int dp) {
        float d = getResources().getDisplayMetrics().density;
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT);
        lp.topMargin = (int) (dp * d);
        return lp;
    }

    private LinearLayout.LayoutParams lpWeight(float w, int leftDp, int rightDp) {
        float d = getResources().getDisplayMetrics().density;
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(
                0, LinearLayout.LayoutParams.WRAP_CONTENT, w);
        lp.leftMargin = (int) (leftDp * d);
        lp.rightMargin = (int) (rightDp * d);
        return lp;
    }

    private void checkUpdates(boolean manual) {
        ApiClient.getJson(this, "/v1/app-config", new ApiClient.Callback() {
            @Override
            public void onSuccess(String rawJson, boolean fromCache) {
                if (fromCache) return;
                try {
                    JSONObject cfg = new JSONObject(rawJson);
                    JSONObject upd = cfg.optJSONObject("update");
                    if (upd == null) return;
                    int latest = upd.optInt("latest_version_code", BuildConfig.VERSION_CODE);
                    String name = upd.optString("latest_version_name", "New Version");
                    String notes = upd.optString("notes", "A new version of Article is ready.");
                    String url = upd.optString("apk_url", "https://uzarticle.online");
                    if (latest > BuildConfig.VERSION_CODE) {
                        new AlertDialog.Builder(MainActivity.this)
                                .setTitle("Update available (" + name + ")")
                                .setMessage(notes)
                                .setPositiveButton("Download", (d, w) -> openExternal(url))
                                .setNegativeButton("Later", null)
                                .show();
                    } else if (manual) {
                        Toast.makeText(MainActivity.this, "You are on the latest version (v" + BuildConfig.VERSION_NAME + ")", Toast.LENGTH_SHORT).show();
                    }
                } catch (Exception ignored) {
                }
            }

            @Override
            public void onError(String message) {
                if (manual) {
                    Toast.makeText(MainActivity.this, "Update check failed: " + message, Toast.LENGTH_SHORT).show();
                }
            }
        });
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
        contentContainer.setVisibility(View.INVISIBLE);
        BiometricPrompt prompt = new BiometricPrompt(
                this,
                ContextCompat.getMainExecutor(this),
                new BiometricPrompt.AuthenticationCallback() {
                    @Override
                    public void onAuthenticationSucceeded(@NonNull BiometricPrompt.AuthenticationResult result) {
                        unlockedThisSession = true;
                        contentContainer.setVisibility(View.VISIBLE);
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

    private void openExternal(String url) {
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)));
        } catch (Exception ignored) {
        }
    }

    private String firstNonEmpty(String... vals) {
        for (String v : vals) {
            if (v != null && !v.trim().isEmpty()) return v;
        }
        return "";
    }
}

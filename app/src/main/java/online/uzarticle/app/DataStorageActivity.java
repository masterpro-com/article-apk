package online.uzarticle.app;

import android.app.AlertDialog;
import android.graphics.Color;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.webkit.WebView;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;

import androidx.appcompat.app.AppCompatActivity;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.Locale;

public class DataStorageActivity extends AppCompatActivity {

    private TextView tvTotalStorage, tvCacheSize, tvTotalRx, tvTotalTx, tvLastUpdated, tvDownloadsTotal;
    private UsageBarChartView barChart;
    private LinearLayout categoryContainer, logContainer, downloadsContainer;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_data_storage);

        findViewById(R.id.btnBack).setOnClickListener(v -> finish());
        ((TextView) findViewById(R.id.tvAppVersion)).setText("v" + BuildConfig.VERSION_NAME);

        tvTotalStorage = findViewById(R.id.tvTotalStorage);
        tvCacheSize = findViewById(R.id.tvCacheSize);
        tvTotalRx = findViewById(R.id.tvTotalRx);
        tvTotalTx = findViewById(R.id.tvTotalTx);
        tvLastUpdated = findViewById(R.id.tvLastUpdated);
        barChart = findViewById(R.id.barChart);
        categoryContainer = findViewById(R.id.categoryContainer);
        logContainer = findViewById(R.id.logContainer);
        tvDownloadsTotal = findViewById(R.id.tvDownloadsTotal);
        downloadsContainer = findViewById(R.id.downloadsContainer);

        Button btnClearCache = findViewById(R.id.btnClearCache);
        Button btnResetStats = findViewById(R.id.btnResetStats);

        btnClearCache.setOnClickListener(v -> new AlertDialog.Builder(this)
                .setTitle("Clear cache?")
                .setMessage("Temporary cached files will be removed to free space. Your login session stays intact.")
                .setPositiveButton("Clear", (d, w) -> {
                    try {
                        new WebView(this).clearCache(true);
                    } catch (Exception ignored) {
                    }
                    long freed = DataTracker.clearCache(this);
                    Toast.makeText(this, "Cleared " + DataTracker.formatBytes(freed), Toast.LENGTH_SHORT).show();
                    renderAll();
                })
                .setNegativeButton("Cancel", null)
                .show());

        btnResetStats.setOnClickListener(v -> new AlertDialog.Builder(this)
                .setTitle("Reset traffic stats?")
                .setMessage("This clears the 7-day chart and recent activity log inside the app.")
                .setPositiveButton("Reset", (d, w) -> {
                    DataTracker.resetStats(this);
                    Toast.makeText(this, "Stats reset", Toast.LENGTH_SHORT).show();
                    renderAll();
                })
                .setNegativeButton("Cancel", null)
                .show());

        DataTracker.syncTraffic(this);
        renderAll();
    }

    @Override
    protected void onResume() {
        super.onResume();
        DataTracker.syncTraffic(this);
        renderAll();
    }

    private void renderAll() {
        tvTotalStorage.setText(DataTracker.formatBytes(DataTracker.getTotalStorageBytes(this)));
        tvCacheSize.setText(DataTracker.formatBytes(DataTracker.getCacheSizeBytes(this)));
        tvTotalRx.setText(DataTracker.formatBytes(DataTracker.getTotalRx(this)));
        tvTotalTx.setText(DataTracker.formatBytes(DataTracker.getTotalTx(this)));
        tvLastUpdated.setText("Updated: " + DataTracker.formatTimestamp(DataTracker.getLastUpdated(this)));

        // 7-Day chart
        JSONObject daily = DataTracker.getDailyMap(this);
        String[] labels = new String[7];
        long[] values = new long[7];
        for (int i = 6; i >= 0; i--) {
            int idx = 6 - i;
            labels[idx] = DataTracker.dayShortLabel(i);
            values[idx] = daily.optLong(DataTracker.dayKey(i), 0);
        }
        barChart.setData(labels, values);

        // Category breakdown (weighted proportionally against total RX for MB estimate)
        renderCategories(DataTracker.getCategoryCounts(this), DataTracker.getTotalRx(this));

        // Offline media downloads
        renderDownloads(DownloadStore.list(this));

        // Recent items table
        renderLogs(DataTracker.getRecentLogs(this));
    }

    private void renderCategories(JSONObject cats, long totalRx) {
        categoryContainer.removeAllViews();
        String[] names = new String[]{"Audio & Video", "Images", "API & Data", "Scripts & UI", "Pages & Other"};
        String[] colors = new String[]{"#8B5CF6", "#34D399", "#3B82F6", "#FBBF24", "#94A3B8"};
        int[] weights = new int[]{6, 4, 2, 2, 1};

        int totalCount = 0;
        long totalWeighted = 0;
        for (int i = 0; i < names.length; i++) {
            int c = cats.optInt(names[i], 0);
            totalCount += c;
            totalWeighted += (long) c * weights[i];
        }

        if (totalCount == 0) {
            TextView empty = new TextView(this);
            empty.setText("No browsing activity recorded yet.");
            empty.setTextColor(Color.parseColor("#94A3B8"));
            empty.setTextSize(13f);
            categoryContainer.addView(empty);
            return;
        }

        float d = getResources().getDisplayMetrics().density;
        for (int i = 0; i < names.length; i++) {
            int c = cats.optInt(names[i], 0);
            double share = totalWeighted > 0 ? ((c * (double) weights[i]) / totalWeighted) : 0;
            long estBytes = Math.round(totalRx * share);
            int pct = (int) Math.round(share * 100);

            LinearLayout row = new LinearLayout(this);
            row.setOrientation(LinearLayout.VERTICAL);
            row.setPadding(0, (int) (6 * d), 0, (int) (6 * d));

            LinearLayout top = new LinearLayout(this);
            top.setOrientation(LinearLayout.HORIZONTAL);

            TextView label = new TextView(this);
            label.setText(names[i] + " (" + c + " req)");
            label.setTextColor(Color.parseColor("#E2E8F0"));
            label.setTextSize(13f);
            top.addView(label, new LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f));

            TextView val = new TextView(this);
            val.setText(DataTracker.formatBytes(estBytes) + "  •  " + pct + "%");
            val.setTextColor(Color.parseColor("#CBD5E1"));
            val.setTextSize(12f);
            top.addView(val);
            row.addView(top);

            LinearLayout barTrack = new LinearLayout(this);
            barTrack.setBackgroundColor(Color.parseColor("#1E3A5F"));
            LinearLayout.LayoutParams trackLp = new LinearLayout.LayoutParams(
                    LinearLayout.LayoutParams.MATCH_PARENT, (int) (6 * d));
            trackLp.topMargin = (int) (5 * d);
            barTrack.setLayoutParams(trackLp);

            View fill = new View(this);
            fill.setBackgroundColor(Color.parseColor(colors[i]));
            LinearLayout.LayoutParams fillLp = new LinearLayout.LayoutParams(
                    0, LinearLayout.LayoutParams.MATCH_PARENT, Math.max(0.01f, (float) share));
            fill.setLayoutParams(fillLp);
            barTrack.addView(fill);

            View rest = new View(this);
            LinearLayout.LayoutParams restLp = new LinearLayout.LayoutParams(
                    0, LinearLayout.LayoutParams.MATCH_PARENT, Math.max(0f, 1f - (float) share));
            rest.setLayoutParams(restLp);
            barTrack.addView(rest);

            row.addView(barTrack);
            categoryContainer.addView(row);
        }
    }

    private void renderDownloads(JSONArray items) {
        downloadsContainer.removeAllViews();
        tvDownloadsTotal.setText(DataTracker.formatBytes(DownloadStore.getTotalBytes(this)) + " saved offline");
        if (items.length() == 0) {
            TextView empty = new TextView(this);
            empty.setText("No offline media downloaded yet. Tap Download on any Media lesson inside the app.");
            empty.setTextColor(Color.parseColor("#94A3B8"));
            empty.setTextSize(13f);
            downloadsContainer.addView(empty);
            return;
        }
        float d = getResources().getDisplayMetrics().density;
        for (int i = 0; i < items.length(); i++) {
            JSONObject obj = items.optJSONObject(i);
            if (obj == null) continue;
            final String id = obj.optString("id", "");

            LinearLayout row = new LinearLayout(this);
            row.setOrientation(LinearLayout.HORIZONTAL);
            row.setGravity(Gravity.CENTER_VERTICAL);
            row.setPadding(0, (int) (7 * d), 0, (int) (7 * d));

            LinearLayout left = new LinearLayout(this);
            left.setOrientation(LinearLayout.VERTICAL);

            TextView title = new TextView(this);
            title.setText(obj.optString("title", "Media file"));
            title.setTextColor(Color.parseColor("#F1F5F9"));
            title.setTextSize(13f);
            title.setSingleLine(true);
            left.addView(title);

            TextView meta = new TextView(this);
            meta.setText(obj.optString("type", "media") + "  •  "
                    + DataTracker.formatBytes(obj.optLong("bytes", 0)) + "  •  "
                    + DataTracker.formatTimestamp(obj.optLong("time", 0)));
            meta.setTextColor(Color.parseColor("#94A3B8"));
            meta.setTextSize(11f);
            left.addView(meta);

            row.addView(left, new LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f));

            TextView del = new TextView(this);
            del.setText("Delete");
            del.setTextColor(Color.parseColor("#F87171"));
            del.setTextSize(12f);
            del.setPadding((int) (10 * d), (int) (6 * d), (int) (4 * d), (int) (6 * d));
            del.setOnClickListener(v -> {
                DownloadStore.delete(this, id);
                Toast.makeText(this, "Deleted offline file", Toast.LENGTH_SHORT).show();
                renderAll();
            });
            row.addView(del);

            downloadsContainer.addView(row);

            if (i < items.length() - 1) {
                View div = new View(this);
                div.setBackgroundColor(Color.parseColor("#1E3A5F"));
                downloadsContainer.addView(div, new LinearLayout.LayoutParams(
                        LinearLayout.LayoutParams.MATCH_PARENT, 1));
            }
        }
    }

    private void renderLogs(JSONArray logs) {
        logContainer.removeAllViews();
        if (logs.length() == 0) {
            TextView empty = new TextView(this);
            empty.setText("Loaded resources will appear here with timestamps.");
            empty.setTextColor(Color.parseColor("#94A3B8"));
            empty.setTextSize(13f);
            logContainer.addView(empty);
            return;
        }

        float d = getResources().getDisplayMetrics().density;
        int limit = Math.min(logs.length(), 25);
        for (int i = 0; i < limit; i++) {
            JSONObject obj = logs.optJSONObject(i);
            if (obj == null) continue;

            LinearLayout row = new LinearLayout(this);
            row.setOrientation(LinearLayout.HORIZONTAL);
            row.setGravity(Gravity.CENTER_VERTICAL);
            row.setPadding(0, (int) (7 * d), 0, (int) (7 * d));

            LinearLayout left = new LinearLayout(this);
            left.setOrientation(LinearLayout.VERTICAL);

            TextView name = new TextView(this);
            name.setText(obj.optString("name", "Resource"));
            name.setTextColor(Color.parseColor("#F1F5F9"));
            name.setTextSize(12.5f);
            name.setSingleLine(true);
            left.addView(name);

            TextView meta = new TextView(this);
            meta.setText(obj.optString("category", "Other") + "  •  " + DataTracker.formatTimestamp(obj.optLong("time", 0)));
            meta.setTextColor(Color.parseColor("#94A3B8"));
            meta.setTextSize(11f);
            left.addView(meta);

            row.addView(left, new LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f));
            logContainer.addView(row);

            if (i < limit - 1) {
                View div = new View(this);
                div.setBackgroundColor(Color.parseColor("#1E3A5F"));
                LinearLayout.LayoutParams dlp = new LinearLayout.LayoutParams(
                        LinearLayout.LayoutParams.MATCH_PARENT, 1);
                logContainer.addView(div, dlp);
            }
        }
    }
}

package online.uzarticle.app;

import android.content.Context;
import android.content.SharedPreferences;
import android.net.TrafficStats;
import android.net.Uri;
import android.os.Process;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.File;
import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Date;
import java.util.Locale;

public class DataTracker {
    private static final String PREFS_NAME = "article_data_tracker";
    private static final int MAX_LOG_ITEMS = 40;

    private static final String KEY_TOTAL_RX = "total_rx";
    private static final String KEY_TOTAL_TX = "total_tx";
    private static final String KEY_LAST_UID_RX = "last_uid_rx";
    private static final String KEY_LAST_UID_TX = "last_uid_tx";
    private static final String KEY_DAILY = "daily_json";
    private static final String KEY_CAT_COUNTS = "cat_counts_json";
    private static final String KEY_LOGS = "logs_json";
    private static final String KEY_UPDATED = "last_updated";

    public static synchronized void syncTraffic(Context ctx) {
        SharedPreferences p = ctx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        int uid = Process.myUid();
        long curRx = TrafficStats.getUidRxBytes(uid);
        long curTx = TrafficStats.getUidTxBytes(uid);
        if (curRx < 0 || curTx < 0) return;

        long lastRx = p.getLong(KEY_LAST_UID_RX, -1);
        long lastTx = p.getLong(KEY_LAST_UID_TX, -1);

        long deltaRx = 0;
        long deltaTx = 0;
        if (lastRx >= 0 && curRx >= lastRx) deltaRx = curRx - lastRx;
        if (lastTx >= 0 && curTx >= lastTx) deltaTx = curTx - lastTx;

        long totalRx = p.getLong(KEY_TOTAL_RX, 0) + deltaRx;
        long totalTx = p.getLong(KEY_TOTAL_TX, 0) + deltaTx;

        SharedPreferences.Editor ed = p.edit()
                .putLong(KEY_LAST_UID_RX, curRx)
                .putLong(KEY_LAST_UID_TX, curTx)
                .putLong(KEY_TOTAL_RX, totalRx)
                .putLong(KEY_TOTAL_TX, totalTx)
                .putLong(KEY_UPDATED, System.currentTimeMillis());

        if (deltaRx > 0 || deltaTx > 0) {
            try {
                JSONObject daily = new JSONObject(p.getString(KEY_DAILY, "{}"));
                String today = dayKey(0);
                long prevDay = daily.optLong(today, 0);
                daily.put(today, prevDay + deltaRx + deltaTx);
                ed.putString(KEY_DAILY, daily.toString());
            } catch (Exception ignored) {
            }
        }
        ed.apply();
    }

    public static synchronized void recordResource(Context ctx, String urlStr) {
        if (urlStr == null || urlStr.isEmpty() || urlStr.startsWith("data:") || urlStr.startsWith("blob:")) {
            return;
        }
        String category = categorize(urlStr);
        String label = shortLabel(urlStr);

        SharedPreferences p = ctx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        try {
            JSONObject cats = new JSONObject(p.getString(KEY_CAT_COUNTS, "{}"));
            cats.put(category, cats.optInt(category, 0) + 1);

            JSONArray logs = new JSONArray(p.getString(KEY_LOGS, "[]"));
            JSONObject entry = new JSONObject();
            entry.put("time", System.currentTimeMillis());
            entry.put("name", label);
            entry.put("category", category);

            JSONArray updated = new JSONArray();
            updated.put(entry);
            for (int i = 0; i < logs.length() && i < MAX_LOG_ITEMS - 1; i++) {
                updated.put(logs.getJSONObject(i));
            }

            p.edit()
                    .putString(KEY_CAT_COUNTS, cats.toString())
                    .putString(KEY_LOGS, updated.toString())
                    .apply();
        } catch (Exception ignored) {
        }
    }

    public static String categorize(String urlStr) {
        String lower = urlStr.toLowerCase(Locale.US);
        if (lower.contains("/api/") || lower.contains("api.uzarticle.online") || lower.endsWith(".json")) {
            return "API & Data";
        }
        if (lower.matches(".*\\.(png|jpg|jpeg|webp|gif|svg|ico)(\\?.*)?$")) {
            return "Images";
        }
        if (lower.matches(".*\\.(mp3|wav|ogg|m4a|mp4|webm|m3u8)(\\?.*)?$") || lower.contains("youtube") || lower.contains("googlevideo")) {
            return "Audio & Video";
        }
        if (lower.matches(".*\\.(js|css|woff|woff2|ttf)(\\?.*)?$")) {
            return "Scripts & UI";
        }
        return "Pages & Other";
    }

    private static String shortLabel(String urlStr) {
        try {
            Uri uri = Uri.parse(urlStr);
            String host = uri.getHost() == null ? "" : uri.getHost();
            String path = uri.getLastPathSegment();
            if (path == null || path.isEmpty()) {
                return host.isEmpty() ? urlStr : host;
            }
            if (path.length() > 28) path = path.substring(0, 25) + "...";
            return host.isEmpty() ? path : (host + "/" + path);
        } catch (Exception e) {
            return urlStr.length() > 30 ? urlStr.substring(0, 27) + "..." : urlStr;
        }
    }

    public static long getTotalRx(Context ctx) {
        return ctx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE).getLong(KEY_TOTAL_RX, 0);
    }

    public static long getTotalTx(Context ctx) {
        return ctx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE).getLong(KEY_TOTAL_TX, 0);
    }

    public static long getLastUpdated(Context ctx) {
        return ctx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE).getLong(KEY_UPDATED, 0);
    }

    public static JSONObject getDailyMap(Context ctx) {
        try {
            return new JSONObject(ctx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE).getString(KEY_DAILY, "{}"));
        } catch (Exception e) {
            return new JSONObject();
        }
    }

    public static JSONObject getCategoryCounts(Context ctx) {
        try {
            return new JSONObject(ctx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE).getString(KEY_CAT_COUNTS, "{}"));
        } catch (Exception e) {
            return new JSONObject();
        }
    }

    public static JSONArray getRecentLogs(Context ctx) {
        try {
            return new JSONArray(ctx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE).getString(KEY_LOGS, "[]"));
        } catch (Exception e) {
            return new JSONArray();
        }
    }

    public static String dayKey(int daysAgo) {
        Calendar c = Calendar.getInstance();
        c.add(Calendar.DAY_OF_YEAR, -daysAgo);
        return new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(c.getTime());
    }

    public static String dayShortLabel(int daysAgo) {
        Calendar c = Calendar.getInstance();
        c.add(Calendar.DAY_OF_YEAR, -daysAgo);
        return new SimpleDateFormat("EEE", Locale.US).format(c.getTime());
    }

    public static long getCacheSizeBytes(Context ctx) {
        long size = folderSize(ctx.getCacheDir());
        File extCache = ctx.getExternalCacheDir();
        if (extCache != null) size += folderSize(extCache);
        File webCache = new File(ctx.getApplicationInfo().dataDir, "app_webview/Default/Cache");
        if (webCache.exists()) size += folderSize(webCache);
        return size;
    }

    public static long getTotalStorageBytes(Context ctx) {
        File dataDir = new File(ctx.getApplicationInfo().dataDir);
        long size = folderSize(dataDir);
        File extCache = ctx.getExternalCacheDir();
        if (extCache != null) size += folderSize(extCache);
        return size;
    }

    public static long clearCache(Context ctx) {
        long before = getCacheSizeBytes(ctx);
        deleteChildren(ctx.getCacheDir());
        File extCache = ctx.getExternalCacheDir();
        if (extCache != null) deleteChildren(extCache);
        File webCache = new File(ctx.getApplicationInfo().dataDir, "app_webview/Default/Cache");
        if (webCache.exists()) deleteChildren(webCache);
        long after = getCacheSizeBytes(ctx);
        return Math.max(0, before - after);
    }

    public static void resetStats(Context ctx) {
        int uid = Process.myUid();
        long curRx = Math.max(0, TrafficStats.getUidRxBytes(uid));
        long curTx = Math.max(0, TrafficStats.getUidTxBytes(uid));
        ctx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE).edit()
                .putLong(KEY_TOTAL_RX, 0)
                .putLong(KEY_TOTAL_TX, 0)
                .putLong(KEY_LAST_UID_RX, curRx)
                .putLong(KEY_LAST_UID_TX, curTx)
                .putString(KEY_DAILY, "{}")
                .putString(KEY_CAT_COUNTS, "{}")
                .putString(KEY_LOGS, "[]")
                .putLong(KEY_UPDATED, System.currentTimeMillis())
                .apply();
    }

    private static long folderSize(File dir) {
        if (dir == null || !dir.exists()) return 0;
        if (dir.isFile()) return dir.length();
        long total = 0;
        File[] files = dir.listFiles();
        if (files != null) {
            for (File f : files) total += folderSize(f);
        }
        return total;
    }

    private static void deleteChildren(File dir) {
        if (dir == null || !dir.exists()) return;
        File[] files = dir.listFiles();
        if (files == null) return;
        for (File f : files) {
            if (f.isDirectory()) deleteChildren(f);
            //noinspection ResultOfMethodCallIgnored
            f.delete();
        }
    }

    public static String formatBytes(long bytes) {
        if (bytes < 1024) return bytes + " B";
        double kb = bytes / 1024.0;
        if (kb < 1024) return String.format(Locale.US, "%.1f KB", kb);
        double mb = kb / 1024.0;
        if (mb < 1024) return String.format(Locale.US, "%.2f MB", mb);
        return String.format(Locale.US, "%.2f GB", mb / 1024.0);
    }

    public static String formatTimestamp(long ms) {
        if (ms <= 0) return "Just now";
        return new SimpleDateFormat("dd MMM, HH:mm", Locale.US).format(new Date(ms));
    }
}

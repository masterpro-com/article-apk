package online.uzarticle.app;

import android.content.Context;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Handler;
import android.os.Looper;
import android.widget.Toast;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.Locale;
import java.util.concurrent.Executors;

public class DownloadStore {
    private static final String PREFS = "article_offline_downloads";
    private static final String KEY_ITEMS = "items_json";

    public static File getDownloadsDir(Context ctx) {
        File dir = new File(ctx.getFilesDir(), "downloads");
        if (!dir.exists()) {
            //noinspection ResultOfMethodCallIgnored
            dir.mkdirs();
        }
        return dir;
    }

    public static void download(Context ctx, String id, String title, String urlStr, String mediaType) {
        if (urlStr == null || urlStr.trim().isEmpty()) return;
        final Context appCtx = ctx.getApplicationContext();
        final String safeId = (id == null || id.trim().isEmpty())
                ? String.valueOf(System.currentTimeMillis())
                : id.replaceAll("[^a-zA-Z0-9_-]", "_");
        final String ext = guessExtension(urlStr, mediaType);
        final String fileName = "media_" + safeId + ext;

        Handler main = new Handler(Looper.getMainLooper());
        main.post(() -> Toast.makeText(appCtx, "Downloading: " + (title == null ? "Media" : title), Toast.LENGTH_SHORT).show());

        Executors.newSingleThreadExecutor().execute(() -> {
            HttpURLConnection conn = null;
            File outFile = new File(getDownloadsDir(appCtx), fileName);
            try {
                URL url = new URL(urlStr);
                conn = (HttpURLConnection) url.openConnection();
                conn.setConnectTimeout(10000);
                conn.setReadTimeout(30000);
                conn.setInstanceFollowRedirects(true);
                int code = conn.getResponseCode();
                if (code < 200 || code >= 300) {
                    throw new RuntimeException("HTTP " + code);
                }
                long written = 0;
                try (InputStream in = conn.getInputStream();
                     FileOutputStream out = new FileOutputStream(outFile)) {
                    byte[] buf = new byte[8192];
                    int n;
                    while ((n = in.read(buf)) != -1) {
                        out.write(buf, 0, n);
                        written += n;
                    }
                }
                saveMeta(appCtx, safeId, title == null ? fileName : title, mediaType == null ? "media" : mediaType, fileName, written);
                DataTracker.syncTraffic(appCtx);
                final long finalBytes = written;
                main.post(() -> Toast.makeText(appCtx, "Saved offline (" + DataTracker.formatBytes(finalBytes) + ")", Toast.LENGTH_SHORT).show());
            } catch (Exception e) {
                if (outFile.exists()) {
                    //noinspection ResultOfMethodCallIgnored
                    outFile.delete();
                }
                main.post(() -> Toast.makeText(appCtx, "Download failed: " + e.getMessage(), Toast.LENGTH_SHORT).show());
            } finally {
                if (conn != null) conn.disconnect();
            }
        });
    }

    private static String guessExtension(String urlStr, String mediaType) {
        try {
            String path = Uri.parse(urlStr).getPath();
            if (path != null) {
                int dot = path.lastIndexOf('.');
                if (dot >= 0 && dot < path.length() - 1) {
                    String ext = path.substring(dot).toLowerCase(Locale.US);
                    if (ext.length() <= 6 && ext.matches("\\.[a-z0-9]+")) return ext;
                }
            }
        } catch (Exception ignored) {
        }
        String t = mediaType == null ? "" : mediaType.toLowerCase(Locale.US);
        if (t.contains("video")) return ".mp4";
        if (t.contains("pdf")) return ".pdf";
        if (t.contains("audio")) return ".mp3";
        return ".bin";
    }

    private static synchronized void saveMeta(Context ctx, String id, String title, String type, String fileName, long bytes) {
        SharedPreferences p = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        try {
            JSONArray old = new JSONArray(p.getString(KEY_ITEMS, "[]"));
            JSONArray next = new JSONArray();
            JSONObject obj = new JSONObject();
            obj.put("id", id);
            obj.put("title", title);
            obj.put("type", type);
            obj.put("file", fileName);
            obj.put("bytes", bytes);
            obj.put("time", System.currentTimeMillis());
            next.put(obj);
            for (int i = 0; i < old.length(); i++) {
                JSONObject item = old.getJSONObject(i);
                if (!id.equals(item.optString("id"))) {
                    next.put(item);
                }
            }
            p.edit().putString(KEY_ITEMS, next.toString()).apply();
        } catch (Exception ignored) {
        }
    }

    public static synchronized JSONArray list(Context ctx) {
        try {
            return new JSONArray(ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(KEY_ITEMS, "[]"));
        } catch (Exception e) {
            return new JSONArray();
        }
    }

    public static synchronized boolean delete(Context ctx, String id) {
        if (id == null) return false;
        SharedPreferences p = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        try {
            JSONArray old = new JSONArray(p.getString(KEY_ITEMS, "[]"));
            JSONArray next = new JSONArray();
            boolean removed = false;
            for (int i = 0; i < old.length(); i++) {
                JSONObject item = old.getJSONObject(i);
                if (id.equals(item.optString("id"))) {
                    File f = new File(getDownloadsDir(ctx), item.optString("file"));
                    if (f.exists()) {
                        //noinspection ResultOfMethodCallIgnored
                        f.delete();
                    }
                    removed = true;
                } else {
                    next.put(item);
                }
            }
            p.edit().putString(KEY_ITEMS, next.toString()).apply();
            return removed;
        } catch (Exception e) {
            return false;
        }
    }

    public static long getTotalBytes(Context ctx) {
        long sum = 0;
        File[] files = getDownloadsDir(ctx).listFiles();
        if (files != null) {
            for (File f : files) sum += f.length();
        }
        return sum;
    }
}

package online.uzarticle.app;

import android.content.Context;
import android.content.SharedPreferences;
import android.os.Handler;
import android.os.Looper;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public class ApiClient {
    public static final String API_BASE = "https://api.uzarticle.online";
    private static final String CACHE_PREFS = "article_api_cache";
    private static final ExecutorService EXEC = Executors.newFixedThreadPool(3);
    private static final Handler MAIN = new Handler(Looper.getMainLooper());

    public interface Callback {
        void onSuccess(String rawJson, boolean fromCache);
        void onError(String message);
    }

    public static void getJson(Context ctx, String path, Callback cb) {
        final Context appCtx = ctx.getApplicationContext();
        final String fullUrl = API_BASE + path;
        final String cached = getCache(appCtx, path);
        if (cached != null) {
            MAIN.post(() -> cb.onSuccess(cached, true));
        }

        EXEC.execute(() -> {
            HttpURLConnection conn = null;
            try {
                URL url = new URL(fullUrl);
                conn = (HttpURLConnection) url.openConnection();
                conn.setConnectTimeout(8000);
                conn.setReadTimeout(12000);
                conn.setRequestMethod("GET");
                conn.setRequestProperty("Accept", "application/json");
                int code = conn.getResponseCode();
                if (code < 200 || code >= 300) {
                    throw new RuntimeException("HTTP " + code);
                }
                BufferedReader br = new BufferedReader(new InputStreamReader(conn.getInputStream()));
                StringBuilder sb = new StringBuilder();
                String line;
                while ((line = br.readLine()) != null) sb.append(line);
                br.close();
                String body = sb.toString().trim();
                if (!body.startsWith("{") && !body.startsWith("[")) {
                    throw new RuntimeException("Invalid JSON response");
                }
                saveCache(appCtx, path, body);
                DataTracker.recordResource(appCtx, fullUrl);
                DataTracker.syncTraffic(appCtx);
                MAIN.post(() -> cb.onSuccess(body, false));
            } catch (Exception e) {
                if (cached == null) {
                    MAIN.post(() -> cb.onError(e.getMessage() == null ? "Network error" : e.getMessage()));
                }
            } finally {
                if (conn != null) conn.disconnect();
            }
        });
    }

    public static JSONArray extractArray(String rawJson, String key) {
        if (rawJson == null || rawJson.trim().isEmpty()) return new JSONArray();
        try {
            String trimmed = rawJson.trim();
            if (trimmed.startsWith("[")) return new JSONArray(trimmed);
            JSONObject obj = new JSONObject(trimmed);
            if (key != null && obj.has(key) && obj.optJSONArray(key) != null) {
                return obj.optJSONArray(key);
            }
            if (obj.has("data") && obj.optJSONArray("data") != null) return obj.optJSONArray("data");
            if (obj.has("items") && obj.optJSONArray("items") != null) return obj.optJSONArray("items");
        } catch (Exception ignored) {
        }
        return new JSONArray();
    }

    public static String getCache(Context ctx, String path) {
        return ctx.getSharedPreferences(CACHE_PREFS, Context.MODE_PRIVATE).getString(path, null);
    }

    private static void saveCache(Context ctx, String path, String json) {
        SharedPreferences.Editor ed = ctx.getSharedPreferences(CACHE_PREFS, Context.MODE_PRIVATE).edit();
        ed.putString(path, json);
        ed.apply();
    }

    public static void clearApiCache(Context ctx) {
        ctx.getSharedPreferences(CACHE_PREFS, Context.MODE_PRIVATE).edit().clear().apply();
    }

    public static String stripHtml(String html) {
        if (html == null) return "";
        return html
                .replaceAll("(?i)<br\\s*/?>", "\n")
                .replaceAll("(?i)</p>", "\n\n")
                .replaceAll("(?i)</h[1-6]>", "\n\n")
                .replaceAll("(?i)<li>", "• ")
                .replaceAll("(?i)</li>", "\n")
                .replaceAll("<[^>]+>", "")
                .replace("&nbsp;", " ")
                .replace("&amp;", "&")
                .replace("&lt;", "<")
                .replace("&gt;", ">")
                .replace("&quot;", "\"")
                .replace("&#39;", "'")
                .trim();
    }
}

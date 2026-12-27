package online.uzarticle.app;

import android.content.Intent;
import android.os.Bundle;
import android.widget.TextView;

import androidx.appcompat.app.AppCompatActivity;

import org.json.JSONObject;

public class ArticleReaderActivity extends AppCompatActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_article_reader);

        findViewById(R.id.btnBack).setOnClickListener(v -> finish());

        String title = getIntent().getStringExtra("title");
        String slug = getIntent().getStringExtra("slug");
        String level = getIntent().getStringExtra("level");
        String body = getIntent().getStringExtra("body");
        String createdAt = getIntent().getStringExtra("created_at");

        TextView tvLevel = findViewById(R.id.readerLevel);
        TextView tvTitle = findViewById(R.id.readerTitle);
        TextView tvMeta = findViewById(R.id.readerMeta);
        TextView tvBody = findViewById(R.id.readerBody);

        tvLevel.setText((level == null || level.isEmpty()) ? "ARTICLE" : level.toUpperCase());
        tvTitle.setText(title == null ? "Article" : title);
        tvMeta.setText((createdAt == null || createdAt.isEmpty()) ? "uzarticle.online" : createdAt);

        String cleanBody = ApiClient.stripHtml(body);
        if (!cleanBody.isEmpty()) {
            tvBody.setText(cleanBody);
        } else {
            tvBody.setText("Loading article...");
        }

        if (slug != null && !slug.isEmpty()) {
            ApiClient.getJson(this, "/v1/articles/" + slug, new ApiClient.Callback() {
                @Override
                public void onSuccess(String rawJson, boolean fromCache) {
                    try {
                        JSONObject root = new JSONObject(rawJson);
                        JSONObject art = root.has("article") ? root.optJSONObject("article")
                                : (root.has("data") ? root.optJSONObject("data") : root);
                        if (art == null) return;
                        String fullBody = firstNonEmpty(
                                art.optString("content", ""),
                                art.optString("body", ""),
                                art.optString("html_content", ""),
                                art.optString("summary", ""),
                                art.optString("excerpt", "")
                        );
                        String stripped = ApiClient.stripHtml(fullBody);
                        if (!stripped.isEmpty()) {
                            tvBody.setText(stripped);
                        }
                    } catch (Exception ignored) {
                    }
                }

                @Override
                public void onError(String message) {
                    if (cleanBody.isEmpty()) {
                        tvBody.setText("Could not load article (" + message + "). Check your connection.");
                    }
                }
            });
        }

        findViewById(R.id.btnShare).setOnClickListener(v -> {
            String url = "https://uzarticle.online" + (slug != null && !slug.isEmpty() ? "/articles/" + slug : "");
            Intent i = new Intent(Intent.ACTION_SEND);
            i.setType("text/plain");
            i.putExtra(Intent.EXTRA_SUBJECT, title == null ? "Article" : title);
            i.putExtra(Intent.EXTRA_TEXT, (title == null ? "Article" : title) + "\n" + url);
            startActivity(Intent.createChooser(i, "Share Article"));
        });
    }

    private String firstNonEmpty(String... vals) {
        for (String v : vals) {
            if (v != null && !v.trim().isEmpty()) return v;
        }
        return "";
    }
}

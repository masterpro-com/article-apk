package online.uzarticle.app;

import android.content.Intent;
import android.media.AudioAttributes;
import android.media.MediaPlayer;
import android.net.Uri;
import android.os.Bundle;
import android.view.View;
import android.widget.Button;
import android.widget.TextView;
import android.widget.Toast;

import androidx.appcompat.app.AppCompatActivity;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.File;
import java.util.Locale;

public class MediaPlayerActivity extends AppCompatActivity {

    private MediaPlayer player;
    private Button btnPlayPause;
    private boolean isPrepared = false;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_media_player);

        findViewById(R.id.btnBack).setOnClickListener(v -> finish());

        String id = getIntent().getStringExtra("id");
        String title = getIntent().getStringExtra("title");
        String desc = getIntent().getStringExtra("description");
        String mediaUrl = getIntent().getStringExtra("media_url");
        String mediaType = getIntent().getStringExtra("media_type");
        String level = getIntent().getStringExtra("level");
        String author = getIntent().getStringExtra("author_name");

        TextView tvBadge = findViewById(R.id.mediaBadge);
        TextView tvTitle = findViewById(R.id.mediaTitle);
        TextView tvMeta = findViewById(R.id.mediaMeta);
        TextView tvDesc = findViewById(R.id.mediaDesc);
        btnPlayPause = findViewById(R.id.btnPlayPause);
        Button btnDownload = findViewById(R.id.btnDownload);
        Button btnOpen = findViewById(R.id.btnOpenExternal);
        Button btnShare = findViewById(R.id.btnShareMedia);

        boolean isYt = mediaUrl != null && (mediaUrl.toLowerCase(Locale.US).contains("youtube.com")
                || mediaUrl.toLowerCase(Locale.US).contains("youtu.be"));
        boolean isAudio = mediaUrl != null && !isYt && (
                (mediaType != null && mediaType.toLowerCase(Locale.US).contains("audio")) ||
                mediaUrl.toLowerCase(Locale.US).matches(".*\\.(mp3|wav|ogg|m4a)(\\?.*)?$")
        );

        tvBadge.setText(((mediaType == null || mediaType.isEmpty()) ? "MEDIA" : mediaType).toUpperCase()
                + ((level == null || level.isEmpty()) ? "" : "  •  " + level));
        tvTitle.setText(title == null ? "Media Lesson" : title);
        tvMeta.setText((author == null || author.isEmpty()) ? "Article" : author);
        tvDesc.setText(ApiClient.stripHtml(desc == null ? "" : desc));

        final File localFile = findDownloadedFile(id);
        if (localFile != null) {
            btnDownload.setText("Saved Offline");
        }

        if (!isAudio && localFile == null) {
            btnPlayPause.setVisibility(View.GONE);
        }

        if (isYt || mediaUrl == null || mediaUrl.isEmpty()) {
            btnDownload.setVisibility(View.GONE);
        }

        btnPlayPause.setOnClickListener(v -> togglePlay(localFile != null ? localFile.getAbsolutePath() : mediaUrl));

        btnDownload.setOnClickListener(v -> {
            if (mediaUrl == null || mediaUrl.isEmpty()) return;
            DownloadStore.download(this, id, title, mediaUrl, mediaType);
            btnDownload.setText("Downloading...");
        });

        btnOpen.setOnClickListener(v -> {
            if (mediaUrl == null || mediaUrl.isEmpty()) return;
            try {
                startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(mediaUrl)));
            } catch (Exception e) {
                Toast.makeText(this, "Cannot open link", Toast.LENGTH_SHORT).show();
            }
        });

        btnShare.setOnClickListener(v -> {
            String shareUrl = "https://uzarticle.online/media/" + (id == null ? "" : id);
            Intent i = new Intent(Intent.ACTION_SEND);
            i.setType("text/plain");
            i.putExtra(Intent.EXTRA_SUBJECT, title == null ? "Article Media" : title);
            i.putExtra(Intent.EXTRA_TEXT, (title == null ? "Media Lesson" : title) + "\n" + shareUrl);
            startActivity(Intent.createChooser(i, "Share Lesson"));
        });
    }

    private File findDownloadedFile(String id) {
        if (id == null || id.isEmpty()) return null;
        JSONArray list = DownloadStore.list(this);
        for (int i = 0; i < list.length(); i++) {
            JSONObject obj = list.optJSONObject(i);
            if (obj != null && id.equals(obj.optString("id"))) {
                File f = new File(DownloadStore.getDownloadsDir(this), obj.optString("file"));
                if (f.exists() && f.length() > 0) return f;
            }
        }
        return null;
    }

    private void togglePlay(String source) {
        if (source == null || source.isEmpty()) return;
        if (player != null && isPrepared) {
            if (player.isPlaying()) {
                player.pause();
                btnPlayPause.setText("Play Audio");
            } else {
                player.start();
                btnPlayPause.setText("Pause Audio");
            }
            return;
        }
        try {
            btnPlayPause.setText("Loading...");
            player = new MediaPlayer();
            player.setAudioAttributes(new AudioAttributes.Builder()
                    .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
                    .setUsage(AudioAttributes.USAGE_MEDIA)
                    .build());
            player.setDataSource(source);
            player.setOnPreparedListener(mp -> {
                isPrepared = true;
                mp.start();
                btnPlayPause.setText("Pause Audio");
            });
            player.setOnCompletionListener(mp -> btnPlayPause.setText("Play Audio"));
            player.setOnErrorListener((mp, what, extra) -> {
                btnPlayPause.setText("Play Audio");
                Toast.makeText(this, "Playback error. Try Open Video / Source.", Toast.LENGTH_SHORT).show();
                return true;
            });
            player.prepareAsync();
        } catch (Exception e) {
            btnPlayPause.setText("Play Audio");
            Toast.makeText(this, "Cannot play audio: " + e.getMessage(), Toast.LENGTH_SHORT).show();
        }
    }

    @Override
    protected void onDestroy() {
        super.onDestroy();
        if (player != null) {
            try {
                player.release();
            } catch (Exception ignored) {
            }
            player = null;
        }
    }
}

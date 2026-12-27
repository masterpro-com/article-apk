package online.uzarticle.app;

import android.content.Context;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.graphics.RectF;
import android.util.AttributeSet;
import android.view.View;

import java.util.Locale;

public class UsageBarChartView extends View {
    private String[] labels = new String[]{"", "", "", "", "", "", ""};
    private long[] values = new long[]{0, 0, 0, 0, 0, 0, 0};

    private final Paint barPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Paint trackPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Paint labelPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Paint valuePaint = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final RectF rect = new RectF();

    public UsageBarChartView(Context context, AttributeSet attrs) {
        super(context, attrs);
        float d = context.getResources().getDisplayMetrics().density;

        barPaint.setColor(Color.parseColor("#3B82F6"));
        trackPaint.setColor(Color.parseColor("#1E3A5F"));

        labelPaint.setColor(Color.parseColor("#94A3B8"));
        labelPaint.setTextSize(11f * d);
        labelPaint.setTextAlign(Paint.Align.CENTER);

        valuePaint.setColor(Color.parseColor("#E2E8F0"));
        valuePaint.setTextSize(9.5f * d);
        valuePaint.setTextAlign(Paint.Align.CENTER);
    }

    public void setData(String[] labels, long[] values) {
        this.labels = labels;
        this.values = values;
        invalidate();
    }

    @Override
    protected void onDraw(Canvas canvas) {
        super.onDraw(canvas);
        int w = getWidth();
        int h = getHeight();
        int count = labels.length;
        if (count == 0 || w <= 0 || h <= 0) return;

        float d = getResources().getDisplayMetrics().density;
        float topPad = 24f * d;
        float bottomPad = 26f * d;
        float chartH = Math.max(1f, h - topPad - bottomPad);

        long maxVal = 1024;
        for (long v : values) {
            if (v > maxVal) maxVal = v;
        }

        float slotW = w / (float) count;
        float barW = Math.min(28f * d, slotW * 0.56f);
        float radius = 6f * d;

        for (int i = 0; i < count; i++) {
            float cx = slotW * i + slotW / 2f;
            float left = cx - barW / 2f;
            float right = cx + barW / 2f;

            // Background track
            rect.set(left, topPad, right, topPad + chartH);
            canvas.drawRoundRect(rect, radius, radius, trackPaint);

            // Value bar
            float frac = Math.min(1f, values[i] / (float) maxVal);
            float barH = values[i] > 0 ? Math.max(6f * d, chartH * frac) : 0f;
            if (barH > 0) {
                rect.set(left, topPad + chartH - barH, right, topPad + chartH);
                barPaint.setColor(i == count - 1 ? Color.parseColor("#34D399") : Color.parseColor("#3B82F6"));
                canvas.drawRoundRect(rect, radius, radius, barPaint);
            }

            // MB/KB top label
            String topTxt = formatShort(values[i]);
            canvas.drawText(topTxt, cx, topPad - 7f * d, valuePaint);

            // Day bottom label
            canvas.drawText(labels[i], cx, h - 8f * d, labelPaint);
        }
    }

    private String formatShort(long bytes) {
        if (bytes <= 0) return "0";
        double kb = bytes / 1024.0;
        if (kb < 1024) return String.format(Locale.US, "%.0fK", kb);
        return String.format(Locale.US, "%.1fM", kb / 1024.0);
    }
}

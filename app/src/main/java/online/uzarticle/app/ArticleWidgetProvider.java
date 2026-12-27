package online.uzarticle.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.widget.RemoteViews;

public class ArticleWidgetProvider extends AppWidgetProvider {
    private static final String PREFS = "article_widget_prefs";

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        for (int id : appWidgetIds) {
            updateOne(context, appWidgetManager, id);
        }
    }

    public static void saveAndRefresh(Context context, int streak, int coins, String word, String meaning) {
        SharedPreferences.Editor ed = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit();
        ed.putInt("streak", Math.max(0, streak));
        ed.putInt("coins", Math.max(0, coins));
        if (word != null && !word.trim().isEmpty()) ed.putString("word", word.trim());
        if (meaning != null && !meaning.trim().isEmpty()) ed.putString("meaning", meaning.trim());
        ed.apply();

        AppWidgetManager mgr = AppWidgetManager.getInstance(context);
        int[] ids = mgr.getAppWidgetIds(new ComponentName(context, ArticleWidgetProvider.class));
        for (int id : ids) {
            updateOne(context, mgr, id);
        }
    }

    private static void updateOne(Context context, AppWidgetManager mgr, int widgetId) {
        SharedPreferences p = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        int streak = p.getInt("streak", 0);
        int coins = p.getInt("coins", 0);
        String word = p.getString("word", "Resilient");
        String meaning = p.getString("meaning", "Able to recover quickly from difficulties");

        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_article);
        views.setTextViewText(R.id.widgetStats, "Streak: " + streak + "  |  " + coins + " Coins");
        views.setTextViewText(R.id.widgetWord, word);
        views.setTextViewText(R.id.widgetMeaning, meaning);

        Intent openIntent = new Intent(context, MainActivity.class);
        PendingIntent pi = PendingIntent.getActivity(
                context, 0, openIntent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        views.setOnClickPendingIntent(R.id.widgetRoot, pi);

        mgr.updateAppWidget(widgetId, views);
    }
}

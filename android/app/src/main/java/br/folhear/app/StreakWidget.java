package br.folhear.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.util.Base64;
import android.widget.RemoteViews;

import org.json.JSONException;
import org.json.JSONObject;

import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

/** Mostra a imagem do dia. Quem desenha é o app, que já deixa as próximas duas semanas prontas. */
public class StreakWidget extends AppWidgetProvider {

    static void save(Context c, String json) {
        c.getSharedPreferences("widget", Context.MODE_PRIVATE).edit().putString("days", json).apply();
        AppWidgetManager.getInstance(c).updateAppWidget(new ComponentName(c, StreakWidget.class), views(c));
    }

    static RemoteViews views(Context c) {
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget);
        Bitmap today = todayImage(c);
        if (today != null) v.setImageViewBitmap(R.id.art, today);
        else v.setImageViewResource(R.id.art, R.drawable.widget_empty);
        v.setOnClickPendingIntent(R.id.art, PendingIntent.getActivity(c, 0, new Intent(c, MainActivity.class),
                PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT));
        return v;
    }

    private static Bitmap todayImage(Context c) {
        String json = c.getSharedPreferences("widget", Context.MODE_PRIVATE).getString("days", null);
        if (json == null) return null;
        try {
            String today = new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date());
            String image = new JSONObject(json).optString(today, "");
            if (image.isEmpty()) return null;
            byte[] raw = Base64.decode(image, Base64.DEFAULT);
            return BitmapFactory.decodeByteArray(raw, 0, raw.length);
        } catch (JSONException | IllegalArgumentException e) {
            return null;
        }
    }

    // chamado pelo Android a cada meia hora, o que cobre a virada do dia
    @Override
    public void onUpdate(Context c, AppWidgetManager manager, int[] ids) {
        manager.updateAppWidget(ids, views(c));
    }
}

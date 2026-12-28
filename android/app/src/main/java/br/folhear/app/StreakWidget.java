package br.folhear.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.util.Base64;
import android.widget.RemoteViews;

import org.json.JSONException;
import org.json.JSONObject;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Iterator;
import java.util.Locale;

/** Mostra a imagem do dia. Quem desenha é o app, que já deixa as próximas duas semanas prontas. */
public class StreakWidget extends AppWidgetProvider {

    // Cada modelo é um item na lista de widgets do celular; só o desenho muda.
    public static class Cerejeira extends StreakWidget { }
    public static class Ipe extends StreakWidget { }
    public static class Jacaranda extends StreakWidget { }
    public static class Bordo extends StreakWidget { }
    public static class Chama extends StreakWidget { }
    public static class Meta extends StreakWidget { }
    public static class Faixa extends StreakWidget { }

    enum Model {
        CARVALHO(StreakWidget.class, R.drawable.empty_carvalho),
        CEREJEIRA(Cerejeira.class, R.drawable.empty_cerejeira),
        IPE(Ipe.class, R.drawable.empty_ipe),
        JACARANDA(Jacaranda.class, R.drawable.empty_jacaranda),
        BORDO(Bordo.class, R.drawable.empty_bordo),
        CHAMA(Chama.class, R.drawable.empty_chama),
        META(Meta.class, R.drawable.empty_meta),
        FAIXA(Faixa.class, R.drawable.empty_faixa);

        final Class<? extends StreakWidget> provider;
        final int empty;

        Model(Class<? extends StreakWidget> provider, int empty) {
            this.provider = provider;
            this.empty = empty;
        }

        String id() {
            return name().toLowerCase(Locale.ROOT);
        }

        static Model of(Class<?> provider) {
            for (Model m : values()) if (m.provider == provider) return m;
            return CARVALHO;
        }
    }

    private static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences("widget", Context.MODE_PRIVATE);
    }

    private static File folder(Context c) {
        return new File(c.getFilesDir(), "widgets");
    }

    /** Recebe { images: { nome: base64 }, days: { modelo: { dia: nome } } } e troca tudo de uma vez. */
    static synchronized void save(Context c, String json) throws JSONException, IOException {
        JSONObject all = new JSONObject(json), images = all.getJSONObject("images");
        File dir = folder(c);
        dir.mkdirs();
        String lot = Long.toString(System.nanoTime(), 36) + "_";
        for (Iterator<String> names = images.keys(); names.hasNext(); ) {
            String name = names.next();
            if (!name.matches("[a-z]+-\\d+")) continue;
            try (FileOutputStream out = new FileOutputStream(new File(dir, lot + name))) {
                out.write(Base64.decode(images.getString(name), Base64.DEFAULT));
            }
        }
        prefs(c).edit().putString("lot", lot).putString("index", all.getJSONObject("days").toString()).remove("days").commit();

        AppWidgetManager manager = AppWidgetManager.getInstance(c);
        for (Model m : Model.values()) {
            ComponentName name = new ComponentName(c, m.provider);
            if (manager.getAppWidgetIds(name).length > 0) manager.updateAppWidget(name, views(c, m));
        }
        File[] old = dir.listFiles((d, name) -> !name.startsWith(lot));
        if (old != null) for (File f : old) f.delete();
    }

    static RemoteViews views(Context c, Model m) {
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget);
        Bitmap today = todayImage(c, m);
        if (today != null) v.setImageViewBitmap(R.id.art, today);
        else v.setImageViewResource(R.id.art, m.empty);
        v.setOnClickPendingIntent(R.id.art, PendingIntent.getActivity(c, 0, new Intent(c, MainActivity.class),
                PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT));
        return v;
    }

    private static Bitmap todayImage(Context c, Model m) {
        String index = prefs(c).getString("index", null);
        if (index == null) return null;
        try {
            JSONObject days = new JSONObject(index).optJSONObject(m.id());
            String today = new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date());
            String name = days == null ? "" : days.optString(today, "");
            if (name.isEmpty()) return null;
            return BitmapFactory.decodeFile(new File(folder(c), prefs(c).getString("lot", "") + name).getPath());
        } catch (JSONException e) {
            return null;
        }
    }

    // chamado pelo Android a cada meia hora, o que cobre a virada do dia
    @Override
    public void onUpdate(Context c, AppWidgetManager manager, int[] ids) {
        manager.updateAppWidget(ids, views(c, Model.of(getClass())));
    }
}

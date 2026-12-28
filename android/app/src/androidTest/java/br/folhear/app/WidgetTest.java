package br.folhear.app;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertTrue;

import android.app.Activity;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProviderInfo;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.drawable.BitmapDrawable;
import android.graphics.drawable.Drawable;
import android.os.SystemClock;
import android.util.Base64;
import android.widget.FrameLayout;
import android.widget.ImageView;

import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;

import org.json.JSONObject;
import org.junit.Before;
import org.junit.Test;
import org.junit.runner.RunWith;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.List;
import java.util.Locale;

@RunWith(AndroidJUnit4.class)
public class WidgetTest {
    private final Context c = InstrumentationRegistry.getInstrumentation().getTargetContext();

    @Before
    public void limpa() {
        c.getSharedPreferences("widget", Context.MODE_PRIVATE).edit().clear().commit();
    }

    private Drawable shown(StreakWidget.Model m) {
        ImageView art = StreakWidget.views(c, m).apply(c, new FrameLayout(c)).findViewById(R.id.art);
        return art.getDrawable();
    }

    private int width(StreakWidget.Model m) {
        return ((BitmapDrawable) shown(m)).getBitmap().getWidth();
    }

    private String lot(int width) throws Exception {
        ByteArrayOutputStream png = new ByteArrayOutputStream();
        Bitmap.createBitmap(width, 45, Bitmap.Config.ARGB_8888).compress(Bitmap.CompressFormat.PNG, 100, png);
        String today = new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date());
        JSONObject images = new JSONObject(), days = new JSONObject();
        for (StreakWidget.Model m : StreakWidget.Model.values()) {
            images.put(m.id() + "-0", Base64.encodeToString(png.toByteArray(), Base64.NO_WRAP));
            days.put(m.id(), new JSONObject().put(today, m.id() + "-0"));
        }
        return new JSONObject().put("images", images).put("days", days).toString();
    }

    @Test
    public void todosOsModelosAparecemNaLista() {
        // o Android leva alguns segundos para registrar os widgets de um app recém-instalado
        List<AppWidgetProviderInfo> list;
        long end = SystemClock.uptimeMillis() + 30_000;
        do {
            SystemClock.sleep(500);
            list = AppWidgetManager.getInstance(c).getInstalledProvidersForPackage(c.getPackageName(), null);
        } while (list.size() < StreakWidget.Model.values().length && SystemClock.uptimeMillis() < end);
        assertEquals(StreakWidget.Model.values().length, list.size());
        for (AppWidgetProviderInfo info : list) assertNotNull(info.provider.getClassName(), info.loadPreviewImage(c, 0));
    }

    @Test
    public void cadaModeloMostraAImagemDeHoje() throws Exception {
        StreakWidget.save(c, lot(123));
        for (StreakWidget.Model m : StreakWidget.Model.values()) assertEquals(m.id(), 123, width(m));
    }

    @Test
    public void imagensNovasTomamOLugarDasAntigas() throws Exception {
        StreakWidget.save(c, lot(123));
        StreakWidget.save(c, lot(77));
        for (StreakWidget.Model m : StreakWidget.Model.values()) assertEquals(m.id(), 77, width(m));
        assertEquals(StreakWidget.Model.values().length, new File(c.getFilesDir(), "widgets").list().length);
    }

    @Test
    public void semImagemDeHojeMostraOConvite() {
        for (StreakWidget.Model m : StreakWidget.Model.values()) {
            Drawable d = shown(m);
            float ratio = d.getIntrinsicWidth() / (float) d.getIntrinsicHeight();
            assertTrue(m.id() + " " + ratio, ratio > 0.98f && ratio < 4.2f);
        }
    }

    /** Do começo ao fim: abre o app, que carrega o site, desenha os widgets e os entrega ao celular. */
    @Test
    public void oAppDesenhaTodosOsModelos() {
        Activity app = InstrumentationRegistry.getInstrumentation()
                .startActivitySync(new Intent(c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        long end = SystemClock.uptimeMillis() + 90_000;
        while (!c.getSharedPreferences("widget", Context.MODE_PRIVATE).contains("lot") && SystemClock.uptimeMillis() < end) SystemClock.sleep(500);
        assertEquals(720, width(StreakWidget.Model.CARVALHO));
        assertEquals(504, width(StreakWidget.Model.CEREJEIRA));
        assertEquals(504, width(StreakWidget.Model.IPE));
        assertEquals(504, width(StreakWidget.Model.JACARANDA));
        assertEquals(864, width(StreakWidget.Model.BORDO));
        assertEquals(504, width(StreakWidget.Model.CHAMA));
        assertEquals(504, width(StreakWidget.Model.META));
        assertEquals(864, width(StreakWidget.Model.FAIXA));
        app.finish();
    }
}

package br.folhear.app;

import static org.junit.Assert.assertEquals;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.drawable.BitmapDrawable;
import android.util.Base64;
import android.view.View;
import android.widget.FrameLayout;
import android.widget.ImageView;

import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;

import org.json.JSONObject;
import org.junit.Test;
import org.junit.runner.RunWith;

import java.io.ByteArrayOutputStream;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

@RunWith(AndroidJUnit4.class)
public class WidgetTest {
    private final Context c = InstrumentationRegistry.getInstrumentation().getTargetContext();

    private int shownWidth() {
        View v = StreakWidget.views(c).apply(c, new FrameLayout(c));
        ImageView art = v.findViewById(R.id.art);
        return ((BitmapDrawable) art.getDrawable()).getBitmap().getWidth();
    }

    @Test
    public void mostraAImagemDeHoje() throws Exception {
        ByteArrayOutputStream png = new ByteArrayOutputStream();
        Bitmap.createBitmap(123, 45, Bitmap.Config.ARGB_8888).compress(Bitmap.CompressFormat.PNG, 100, png);
        String today = new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date());
        StreakWidget.save(c, new JSONObject().put(today, Base64.encodeToString(png.toByteArray(), Base64.NO_WRAP)).toString());
        assertEquals(123, shownWidth());
    }

    @Test
    public void semImagemDeHojeMostraOConvite() {
        StreakWidget.save(c, "{}");
        ImageView art = StreakWidget.views(c).apply(c, new FrameLayout(c)).findViewById(R.id.art);
        float ratio = art.getDrawable().getIntrinsicWidth() / (float) art.getDrawable().getIntrinsicHeight();
        assertEquals(720f / 344f, ratio, 0.05f);
    }
}

package br.folhear.app;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.util.Log;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import org.json.JSONException;

import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

/** O Folhear dentro de um app: abre o próprio site e empresta a ele o que só o celular faz. */
public class MainActivity extends Activity {
    static final String HOME = "https://joaooliveira160511-spec.github.io/folhear/";
    private static final int PICK = 1, SAVE = 2;

    private WebView web;
    private ValueCallback<Uri[]> picking;
    private String saving;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        web.setBackgroundColor(getColor(R.color.green)); // continua a tela de abertura
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false); // o alarme toca sozinho
        web.addJavascriptInterface(new Bridge(), "FolhearNative");

        web.setWebViewClient(new WebViewClient() {
            // A ponte com o celular vale só para o Folhear: qualquer outro endereço abre no navegador.
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                if (r.getUrl().toString().startsWith(HOME)) return false;
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, r.getUrl()));
                } catch (ActivityNotFoundException ignored) {
                }
                return true;
            }

            @Override
            public void onPageFinished(WebView v, String url) {
                v.setBackgroundColor(getColor(R.color.bg));
                getWindow().setStatusBarColor(getColor(R.color.bg));
            }

            @Override
            public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) {
                if (!r.isForMainFrame()) return;
                v.loadDataWithBaseURL(HOME, "<meta name='viewport' content='width=device-width'>"
                        + "<body style='background:#1E201B;color:#F6F2E4;font:18px sans-serif;text-align:center;padding-top:40vh'>"
                        + "Sem internet na primeira abertura.<br><br><a style='color:#93CB56' href='" + HOME + "'>Tentar de novo</a>",
                        "text/html", "utf-8", null);
            }
        });

        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> back, FileChooserParams params) {
                if (picking != null) picking.onReceiveValue(null);
                picking = back;
                try {
                    startActivityForResult(params.createIntent(), PICK);
                } catch (ActivityNotFoundException e) {
                    picking = null;
                    return false;
                }
                return true;
            }
        });

        setContentView(web);
        if (state == null || web.restoreState(state) == null) web.loadUrl(HOME);
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        web.saveState(out);
    }

    @Override
    protected void onActivityResult(int request, int result, Intent data) {
        if (request == PICK && picking != null) {
            picking.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(result, data));
            picking = null;
        } else if (request == SAVE && result == RESULT_OK && data != null && saving != null) {
            try (OutputStream out = getContentResolver().openOutputStream(data.getData())) {
                out.write(saving.getBytes(StandardCharsets.UTF_8));
            } catch (IOException | NullPointerException e) {
                android.widget.Toast.makeText(this, "Não deu para salvar o arquivo", android.widget.Toast.LENGTH_LONG).show();
            }
            saving = null;
        }
    }

    // "Voltar" fecha a janela aberta, depois volta de tela e por fim só esconde o app.
    @Override
    public void onBackPressed() {
        web.evaluateJavascript("(()=>{const d=[...document.querySelectorAll('dialog[open]')].pop();if(!d)return false;"
                + "if(d.dispatchEvent(new Event('cancel',{cancelable:true})))d.close();return true})()", open -> {
            if ("true".equals(open)) return;
            if (web.canGoBack()) web.goBack();
            else moveTaskToBack(true);
        });
    }

    private class Bridge {
        @JavascriptInterface
        public void widgets(String json) {
            try {
                StreakWidget.save(getApplicationContext(), json);
            } catch (JSONException | IOException e) {
                Log.e("Folhear", "widgets não atualizados", e);
            }
        }

        @JavascriptInterface
        public void keepScreenOn(boolean on) {
            runOnUiThread(() -> {
                if (on) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            });
        }

        @JavascriptInterface
        public void saveFile(String name, String text) {
            runOnUiThread(() -> {
                saving = text;
                startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT)
                        .addCategory(Intent.CATEGORY_OPENABLE)
                        .setType("application/json")
                        .putExtra(Intent.EXTRA_TITLE, name), SAVE);
            });
        }
    }
}

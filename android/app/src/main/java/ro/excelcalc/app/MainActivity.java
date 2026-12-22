package ro.excelcalc.app;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.ClipData;
import android.content.ContentValues;
import android.content.Intent;
import android.database.Cursor;
import android.graphics.Insets;
import android.net.ConnectivityManager;
import android.net.NetworkCapabilities;
import android.net.Uri;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.provider.OpenableColumns;
import android.util.Base64;
import android.view.WindowInsets;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import org.json.JSONObject;

/** Arata site-ul ExcelCalc ca aplicatie: aceleasi calcule, mereu versiunea publicata, plus fisierele telefonului. */
public class MainActivity extends Activity {
    private static final String SITE = "https://vikthor-ash.github.io/excelcalc/";
    private static final int ALEGE = 1;
    private static final int LIMITA = 50 * 1024 * 1024;

    private WebView web;
    private ValueCallback<Uri[]> alegere;
    private Uri primit;               // fisierul venit din alta aplicatie, pana il ia pagina
    private volatile boolean dinApk;  // site-ul nu raspunde: pagina vine din APK

    @Override protected void onCreate(Bundle stare) {
        super.onCreate(stare);
        web = new WebView(this);
        FrameLayout cadru = new FrameLayout(this);
        cadru.setBackgroundColor(getColor(R.color.fundal));
        cadru.addView(web);
        cadru.setOnApplyWindowInsetsListener((v, i) -> {
            if (android.os.Build.VERSION.SDK_INT >= 30) {
                Insets s = i.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                v.setPadding(s.left, s.top, s.right, s.bottom);
                return WindowInsets.CONSUMED;
            }
            v.setPadding(i.getSystemWindowInsetLeft(), i.getSystemWindowInsetTop(), i.getSystemWindowInsetRight(), i.getSystemWindowInsetBottom());
            return i.consumeSystemWindowInsets();
        });
        setContentView(cadru);

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        web.addJavascriptInterface(new Punte(), "ExcelCalcAndroid");
        web.setWebViewClient(new Navigare());
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (alegere != null) alegere.onReceiveValue(null);
                alegere = cb;
                Intent i = new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*")
                    .putExtra(Intent.EXTRA_ALLOW_MULTIPLE, p.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE);
                try { startActivityForResult(i, ALEGE); } catch (RuntimeException e) { alegere = null; return false; }
                return true;
            }
        });
        primit = fisierDin(getIntent());
        web.loadUrl(SITE);
    }

    @Override protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        Uri u = fisierDin(i);
        if (u == null) return;
        synchronized (this) { primit = u; }
        web.evaluateJavascript("window.ExcelCalc && ExcelCalc.dinTelefon && ExcelCalc.dinTelefon()", null);
    }

    @SuppressWarnings("deprecation")
    private static Uri fisierDin(Intent i) {
        if (i == null || i.getAction() == null) return null;
        Uri u = Intent.ACTION_VIEW.equals(i.getAction()) ? i.getData() : Intent.ACTION_SEND.equals(i.getAction()) ? (Uri) i.getParcelableExtra(Intent.EXTRA_STREAM) : null;
        return u != null && "content".equals(u.getScheme()) ? u : null;
    }

    @Override protected void onActivityResult(int cerere, int rezultat, Intent d) {
        super.onActivityResult(cerere, rezultat, d);
        if (cerere != ALEGE || alegere == null) return;
        Uri[] u = null;
        if (rezultat == RESULT_OK && d != null) {
            ClipData c = d.getClipData();
            if (c != null) { u = new Uri[c.getItemCount()]; for (int k = 0; k < u.length; k++) u[k] = c.getItemAt(k).getUri(); }
            else if (d.getData() != null) u = new Uri[] { d.getData() };
        }
        alegere.onReceiveValue(u);
        alegere = null;
    }

    @SuppressWarnings("deprecation")
    @Override public void onBackPressed() { if (web.canGoBack()) web.goBack(); else moveTaskToBack(true); }

    @Override protected void onDestroy() { web.destroy(); super.onDestroy(); }

    private boolean areInternet() {
        ConnectivityManager c = getSystemService(ConnectivityManager.class);
        NetworkCapabilities n = c.getNetworkCapabilities(c.getActiveNetwork());
        return n != null && n.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET);
    }

    private static boolean ePagina(Uri u) {
        String x = u.toString().split("[?#]")[0];
        return x.equals(SITE) || x.equals(SITE + "index.html");
    }

    private void mesaj(String t) { runOnUiThread(() -> Toast.makeText(this, t, Toast.LENGTH_LONG).show()); }

    private class Navigare extends WebViewClient {
        @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
            if (ePagina(r.getUrl())) return false;
            // orice alta adresa merge in browser, deci puntea cu telefonul ramane doar a aplicatiei
            try { startActivity(new Intent(Intent.ACTION_VIEW, r.getUrl())); } catch (RuntimeException e) { mesaj("Linkul nu poate fi deschis."); }
            return true;
        }
        @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
            if (!r.isForMainFrame() || !ePagina(r.getUrl()) || (!dinApk && areInternet())) return null;
            try { return new WebResourceResponse("text/html", "utf-8", getAssets().open("index.html")); } catch (IOException e) { return null; }
        }
        @Override public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) {
            if (r.isForMainFrame() && !dinApk) { dinApk = true; v.loadUrl(SITE); }
        }
    }

    /** Ce poate cere pagina de la telefon: fisierul primit si salvarea unui fisier. */
    private class Punte {
        @JavascriptInterface public String fisier() {
            Uri u;
            synchronized (MainActivity.this) { u = primit; primit = null; }
            if (u == null) return null;
            try (InputStream in = getContentResolver().openInputStream(u)) {
                ByteArrayOutputStream o = new ByteArrayOutputStream();
                byte[] b = new byte[65536];
                for (int n; (n = in.read(b)) > 0; ) { o.write(b, 0, n); if (o.size() > LIMITA) { mesaj("Fișierul e prea mare (peste 50 MB)."); return null; } }
                return new JSONObject().put("nume", nume(u)).put("date", Base64.encodeToString(o.toByteArray(), Base64.NO_WRAP)).toString();
            } catch (Exception e) { mesaj("Fișierul nu a putut fi citit."); return null; }
        }

        @JavascriptInterface public boolean salveaza(String nume, String date, String tip) {
            ContentValues v = new ContentValues();
            v.put(MediaStore.MediaColumns.DISPLAY_NAME, nume);
            v.put(MediaStore.MediaColumns.MIME_TYPE, tip);
            v.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/ExcelCalc");
            Uri u = null;
            try {
                u = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
                try (OutputStream o = getContentResolver().openOutputStream(u)) { o.write(Base64.decode(date, Base64.DEFAULT)); }
            } catch (Exception e) {
                if (u != null) getContentResolver().delete(u, null, null);
                return false;
            }
            Uri gata = u;
            runOnUiThread(() -> { if (!isFinishing()) new AlertDialog.Builder(MainActivity.this).setTitle("Salvat în Descărcări/ExcelCalc").setMessage(nume)
                .setPositiveButton("Trimite", (d, w) -> porneste(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType(tip).putExtra(Intent.EXTRA_STREAM, gata).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION), nume)))
                .setNeutralButton("Deschide", (d, w) -> porneste(new Intent(Intent.ACTION_VIEW).setDataAndType(gata, tip).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)))
                .setNegativeButton("Gata", null).show(); });
            return true;
        }

        private void porneste(Intent i) { try { startActivity(i); } catch (RuntimeException e) { mesaj("Nicio aplicație nu poate deschide fișierul."); } }

        private String nume(Uri u) {
            try (Cursor c = getContentResolver().query(u, new String[] { OpenableColumns.DISPLAY_NAME }, null, null, null)) {
                if (c != null && c.moveToFirst() && c.getString(0) != null) return c.getString(0);
            } catch (RuntimeException e) { /* aplicatia care trimite nu spune numele */ }
            return "fisier.xlsx";
        }
    }
}

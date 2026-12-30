package io.github.tkwebse.reps.trial;

import android.app.Activity;
import android.os.Bundle;
import android.view.ViewGroup;
import android.webkit.*;

import java.io.*;


public final class MainActivity extends Activity {
    private WebView page;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        page = new WebView(this);
        page.setBackgroundColor(0xff090e1c);
        android.widget.FrameLayout frame = new android.widget.FrameLayout(this);
        frame.addView(page);
        frame.setOnApplyWindowInsetsListener((view, insets) -> {
            view.setPadding(insets.getSystemWindowInsetLeft(), insets.getSystemWindowInsetTop(),
                    insets.getSystemWindowInsetRight(), insets.getSystemWindowInsetBottom());
            return insets;
        });
        WebSettings settings = page.getSettings();
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setBlockNetworkLoads(true);
        settings.setJavaScriptEnabled(true);
        WebView.setWebContentsDebuggingEnabled(false);
        page.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
                return !"https://offline.invalid/index.html".equals(req.getUrl().toString().split("#", 2)[0]);
            }

            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req) {
                String url = req.getUrl().toString();
                String root = "https://offline.invalid/";
                if (url.startsWith(root)) {
                    String path = url.substring(root.length());
                    if (path.matches("index[.]html|style[.]css|js/(views/)?[a-z]+[.]js")) {
                        String type = path.endsWith(".js") ? "text/javascript" :
                                path.endsWith(".css") ? "text/css" : "text/html";
                        try {
                            return new WebResourceResponse(type, "UTF-8", getAssets().open(path));
                        } catch (IOException ignored) { /* fail closed */ }
                    }
                }
                return new WebResourceResponse("text/plain", "UTF-8", null);
            }
        });
        setContentView(frame);
        page.setImportantForAutofill(WebView.IMPORTANT_FOR_AUTOFILL_NO_EXCLUDE_DESCENDANTS);
        page.loadUrl("https://offline.invalid/index.html");
    }

    @Override public void onBackPressed() {
        if (page.canGoBack()) page.goBack();
        else super.onBackPressed();
    }

    @Override protected void onDestroy() {
        if (page.getParent() instanceof ViewGroup) ((ViewGroup) page.getParent()).removeView(page);
        page.destroy();
        super.onDestroy();
    }
}

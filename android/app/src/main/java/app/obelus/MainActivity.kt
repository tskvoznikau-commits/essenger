package app.obelus

import android.Manifest
import android.app.Activity
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Bundle
import android.provider.ContactsContract
import android.webkit.*

class MainActivity : Activity() {
    private var picker: ValueCallback<Array<Uri>>? = null

    override fun onCreate(state: Bundle?) {
        super.onCreate(state)
        val web = WebView(this)
        web.settings.javaScriptEnabled = true
        web.settings.domStorageEnabled = true
        web.addJavascriptInterface(Bridge(), "Android")
        web.webChromeClient = object : WebChromeClient() {
            override fun onShowFileChooser(v: WebView, cb: ValueCallback<Array<Uri>>, p: FileChooserParams): Boolean {
                picker?.onReceiveValue(null)
                picker = cb
                startActivityForResult(p.createIntent(), 1)
                return true
            }
        }
        setContentView(web)
        web.loadUrl("file:///android_asset/index.html")
        ask(Manifest.permission.READ_CONTACTS, 10)
    }

    private fun ask(permission: String, code: Int) = requestPermissions(arrayOf(permission), code)

    // сначала контакты, потом звонки
    override fun onRequestPermissionsResult(code: Int, p: Array<out String>, r: IntArray) {
        if (code == 10) ask(Manifest.permission.CALL_PHONE, 11)
    }

    override fun onActivityResult(code: Int, result: Int, data: Intent?) {
        picker?.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(result, data))
        picker = null
    }

    inner class Bridge {
        @JavascriptInterface
        fun findContact(phone: String): String {
            if (checkSelfPermission(Manifest.permission.READ_CONTACTS) != PackageManager.PERMISSION_GRANTED) return ""
            val uri = Uri.withAppendedPath(ContactsContract.PhoneLookup.CONTENT_FILTER_URI, Uri.encode(phone))
            contentResolver.query(uri, arrayOf(ContactsContract.PhoneLookup.DISPLAY_NAME), null, null, null)?.use {
                if (it.moveToFirst()) return it.getString(0) ?: ""
            }
            return ""
        }

        @JavascriptInterface
        fun invite(phone: String) {
            val i = Intent(Intent.ACTION_SENDTO, Uri.parse("smsto:" + Uri.encode(phone)))
            i.putExtra("sms_body", "Заходи в MafratMessenger!")
            runOnUiThread { runCatching { startActivity(i) } }
        }
    }
}

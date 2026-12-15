package com.follnexa.app.ui

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.compose.ui.platform.ComposeView

/**
 * Minimal test Activity used by Compose UI tests.
 *
 * NOTE: Real `AppViewModel` injection requires an injectable seam for `AppContainer`
 * (currently uses real `EncryptedSharedPreferences`/AndroidKeyStore which Robolectric
 * cannot emulate). This Activity exists to satisfy `createAndroidComposeRule` requirements;
 * wire a real/fake `AppViewModel` via dependency injection once the seam is in place.
 */
class LoginTestActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val composeView = ComposeView(this)
        composeView.setContent {
            // Placeholder content — replaced by per-test screen composition.
            androidx.compose.material3.Text("LoginTestActivity")
        }
        setContent(composeView)
    }
}

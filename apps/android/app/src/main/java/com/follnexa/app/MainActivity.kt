package com.follnexa.app

import android.content.Intent
import android.net.Uri
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.runtime.SideEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.core.view.WindowCompat
import com.follnexa.app.ui.FollnexaRoot
import com.follnexa.app.ui.theme.FollnexaTheme
import kotlinx.coroutines.flow.MutableStateFlow

class MainActivity : ComponentActivity() {

    /** Password-reset links open the app directly instead of the static marketing site. */
    private val resetLinkToken = MutableStateFlow<String?>(null)

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        // Transparent system bars; the icon *contrast* is set below from the resolved theme.
        enableEdgeToEdge()
        resetLinkToken.value = resetTokenFrom(intent)
        val app = application as FollnexaApp
        setContent {
            val themeMode by app.container.preferences.themeMode.collectAsState(initial = "system")
            val systemDark = isSystemInDarkTheme()
            val dark = when (themeMode) {
                "dark" -> true
                "light" -> false
                else -> systemDark
            }

            // enableEdgeToEdge() only inspects the *device* night mode, so a user who forces
            // "light" on a dark device (or "dark" on a light device) would get icons that
            // match the system instead of the app: white-on-white in the first case.
            // SideEffect re-applies the resolved flag on every recomposition, which covers
            // preference changes, system night changes and activity recreation.
            SideEffect {
                WindowCompat.getInsetsController(window, window.decorView).apply {
                    isAppearanceLightStatusBars = !dark
                    isAppearanceLightNavigationBars = !dark
                }
            }

            val token by resetLinkToken.collectAsState()
            FollnexaTheme(darkTheme = dark) {
                FollnexaRoot(
                    container = app.container,
                    initialResetToken = token,
                    onResetHandled = { resetLinkToken.value = null },
                )
            }
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        resetLinkToken.value = resetTokenFrom(intent)
    }

    private fun resetTokenFrom(intent: Intent): String? {
        val data: Uri = intent.data ?: return null
        if (!data.scheme.equals("https", ignoreCase = true)) return null
        if (!data.host.equals("parsa-apps.ir", ignoreCase = true)) return null
        val path = data.path.orEmpty()
        if (!path.startsWith("/reset-password")) return null
        val fromQuery = data.getQueryParameter("token")
        if (!fromQuery.isNullOrBlank()) return fromQuery
        return path.removePrefix("/reset-password/").takeIf { it.isNotBlank() }
    }
}

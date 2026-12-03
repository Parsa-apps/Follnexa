package com.follnexa.app

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import com.follnexa.app.ui.FollnexaRoot
import com.follnexa.app.ui.theme.FollnexaTheme

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        val app = application as FollnexaApp
        setContent {
            val themeMode by app.container.preferences.themeMode.collectAsState(initial = "system")
            val dark = when (themeMode) {
                "dark" -> true
                "light" -> false
                else -> androidx.compose.foundation.isSystemInDarkTheme()
            }
            FollnexaTheme(darkTheme = dark) {
                FollnexaRoot(container = app.container)
            }
        }
    }
}

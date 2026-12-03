package com.follnexa.app.data.prefs

import android.content.Context
import androidx.datastore.core.DataStore
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.booleanPreferencesKey
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.emptyPreferences
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.catch
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.map
import java.io.IOException

private val Context.appDataStore: DataStore<Preferences> by preferencesDataStore(name = "follnexa_prefs")

/** Non-sensitive UI preferences: language, theme mode and onboarding state. */
class AppPreferences(context: Context) {

    private val store = context.applicationContext.appDataStore

    private val safeData: Flow<Preferences> = store.data.catch { error ->
        if (error is IOException) emit(emptyPreferences()) else throw error
    }

    val language: Flow<String> = safeData.map { it[Keys.LANGUAGE] ?: "fa" }
    val themeMode: Flow<String> = safeData.map { it[Keys.THEME] ?: "system" }
    val onboardingDone: Flow<Boolean> = safeData.map { it[Keys.ONBOARDING] ?: false }

    suspend fun setLanguage(language: String) {
        store.edit { it[Keys.LANGUAGE] = if (language == "fa") "fa" else "en" }
    }

    suspend fun setThemeMode(mode: String) {
        store.edit { it[Keys.THEME] = if (mode in setOf("light", "dark", "system")) mode else "system" }
    }

    suspend fun setOnboardingDone() {
        store.edit { it[Keys.ONBOARDING] = true }
    }

    suspend fun isOnboardingDone(): Boolean = onboardingDone.first()

    private object Keys {
        val LANGUAGE = stringPreferencesKey("language")
        val THEME = stringPreferencesKey("theme_mode")
        val ONBOARDING = booleanPreferencesKey("onboarding_done")
    }
}

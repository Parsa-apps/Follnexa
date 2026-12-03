package com.follnexa.app.data.session

import android.content.Context
import android.content.SharedPreferences
import androidx.security.crypto.EncryptedSharedPreferences
import androidx.security.crypto.MasterKey
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow

/**
 * Stores the bearer token in EncryptedSharedPreferences (AES-256, Android Keystore).
 * The session cookie is intentionally not used by the Android client.
 */
class TokenStore(context: Context) {

    private val appContext = context.applicationContext
    private val prefs: SharedPreferences = createPreferences()

    private val _token = MutableStateFlow(prefs.getString(KEY_TOKEN, null))
    val token: StateFlow<String?> = _token.asStateFlow()

    fun peek(): String? = _token.value

    fun save(token: String) {
        prefs.edit().putString(KEY_TOKEN, token).apply()
        _token.value = token
    }

    fun clear() {
        prefs.edit().remove(KEY_TOKEN).apply()
        _token.value = null
    }

    private fun createPreferences(): SharedPreferences {
        return try {
            build()
        } catch (_: Exception) {
            // A keystore reset (restore/backup edge case) can leave an unreadable file.
            appContext.deleteSharedPreferences(FILE_NAME)
            build()
        }
    }

    private fun build(): SharedPreferences {
        val masterKey = MasterKey.Builder(appContext)
            .setKeyScheme(MasterKey.KeyScheme.AES256_GCM)
            .build()
        return EncryptedSharedPreferences.create(
            appContext,
            FILE_NAME,
            masterKey,
            EncryptedSharedPreferences.PrefKeyEncryptionScheme.AES256_SIV,
            EncryptedSharedPreferences.PrefValueEncryptionScheme.AES256_GCM,
        )
    }

    private companion object {
        const val FILE_NAME = "follnexa_secure_session"
        const val KEY_TOKEN = "bearer_token"
    }
}

package com.follnexa.app.ui.viewmodel

import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.viewModelScope
import com.follnexa.app.data.AppContainer
import com.follnexa.app.data.model.User
import com.google.gson.JsonElement
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

/**
 * App-wide session, preference and boot state.
 *
 * Coroutine convention for this module (P3-001): anything that must outlive the composition
 * — session restore, login/register, preference writes, token refresh — runs in
 * [viewModelScope]. Screens own only composition-scoped work: `LaunchedEffect` for the
 * initial load of a route and `rememberCoroutineScope()` for a user-triggered action that is
 * cancelled when the screen leaves the back stack. `GlobalScope` and `MainScope` are banned
 * in this module.
 */
class AppViewModel(private val container: AppContainer) : ViewModel() {
    val user: StateFlow<User?> = container.sessionManager.user
    val unread = container.sessionManager.unread
    val language = container.preferences.language
    val themeMode = container.preferences.themeMode

    private val _bootstrapping = MutableStateFlow(true)
    val bootstrapping: StateFlow<Boolean> = _bootstrapping.asStateFlow()

    private val _onboardingDone = MutableStateFlow(false)
    val onboardingDone: StateFlow<Boolean> = _onboardingDone.asStateFlow()

    init {
        viewModelScope.launch {
            _onboardingDone.value = container.preferences.isOnboardingDone()
            container.sessionManager.restore()
            _bootstrapping.value = false
        }
    }

    fun completeOnboarding() {
        viewModelScope.launch {
            container.preferences.setOnboardingDone()
            _onboardingDone.value = true
        }
    }

    fun setLanguage(lang: String) { viewModelScope.launch { container.preferences.setLanguage(lang) } }
    fun setThemeMode(mode: String) { viewModelScope.launch { container.preferences.setThemeMode(mode) } }

    fun login(email: String, password: String, onResult: (Result<User>) -> Unit) {
        viewModelScope.launch { onResult(container.sessionManager.login(email, password)) }
    }

    fun register(name: String, email: String, password: String, referral: String?, onResult: (Result<User>) -> Unit) {
        viewModelScope.launch { onResult(container.sessionManager.register(name, email, password, referral)) }
    }

    fun refreshUser() { viewModelScope.launch { container.sessionManager.refreshUser() } }

    fun logout() { viewModelScope.launch { container.sessionManager.logout() } }

    fun forgotPassword(email: String, onResult: (Result<JsonElement>) -> Unit) {
        viewModelScope.launch { onResult(container.sessionManager.forgotPassword(email)) }
    }

    fun resetPassword(token: String, password: String, onResult: (Result<JsonElement>) -> Unit) {
        viewModelScope.launch { onResult(container.sessionManager.resetPassword(token, password)) }
    }

    companion object {
        fun factory(container: AppContainer) = object : ViewModelProvider.Factory {
            @Suppress("UNCHECKED_CAST")
            override fun <T : ViewModel> create(modelClass: Class<T>): T = AppViewModel(container) as T
        }
    }
}

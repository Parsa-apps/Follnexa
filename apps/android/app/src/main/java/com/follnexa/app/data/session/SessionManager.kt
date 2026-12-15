package com.follnexa.app.data.session

import com.follnexa.app.data.api.FollnexaApi
import com.follnexa.app.data.api.apiCall
import com.follnexa.app.data.model.LoginRequest
import com.follnexa.app.data.model.RegisterRequest
import com.follnexa.app.data.model.ForgotPasswordRequest
import com.follnexa.app.data.model.ResetPasswordRequest
import com.follnexa.app.data.model.User
import com.google.gson.JsonElement
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow

/**
 * Owns the authenticated session. The token lives in encrypted storage, the current user
 * is mirrored in memory so navigation and drawers react immediately.
 */
class SessionManager(
    private val tokenStore: TokenStore,
    private val api: FollnexaApi,
) {
    val token: StateFlow<String?> = tokenStore.token

    private val _user = MutableStateFlow<User?>(null)
    val user: StateFlow<User?> = _user.asStateFlow()

    private val _unread = MutableStateFlow(0)
    val unread: StateFlow<Int> = _unread.asStateFlow()

    fun setUser(user: User?) {
        _user.value = user
    }

    fun setUnread(count: Int) {
        _unread.value = count.coerceAtLeast(0)
    }

    fun peekToken(): String? = tokenStore.peek()

    suspend fun login(email: String, password: String): Result<User> {
        val result = apiCall(tokenStore) { api.login(LoginRequest(email.trim(), password)) }
        return result.mapCatching { data ->
            val token = data.token ?: error("The server did not return a bearer token.")
            tokenStore.save(token)
            _user.value = data.user
            data.user
        }
    }

    suspend fun register(
        name: String,
        email: String,
        password: String,
        referralCode: String?,
    ): Result<User> {
        val result = apiCall(tokenStore) {
            api.register(
                RegisterRequest(
                    name = name.trim(),
                    email = email.trim(),
                    password = password,
                    referralCode = referralCode?.trim()?.takeIf { it.isNotEmpty() },
                ),
            )
        }
        return result.mapCatching { data ->
            val token = data.token ?: error("The server did not return a bearer token.")
            tokenStore.save(token)
            _user.value = data.user
            data.user
        }
    }

    /** Called from splash. Returns true when a stored token still belongs to a valid session. */
    suspend fun restore(): Boolean {
        if (tokenStore.peek().isNullOrBlank()) return false
        val result = apiCall(tokenStore) { api.me() }
        return result.fold(
            onSuccess = { data ->
                if (data.user != null) {
                    _user.value = data.user
                    _unread.value = data.unreadNotifications
                    true
                } else {
                    tokenStore.clear()
                    _user.value = null
                    false
                }
            },
            onFailure = {
                _user.value = null
                false
            },
        )
    }

    suspend fun refreshUser(): Result<User?> {
        val result = apiCall(tokenStore) { api.me() }
        return result.map { data ->
            if (data.user != null) {
                _user.value = data.user
                _unread.value = data.unreadNotifications
            }
            data.user
        }
    }

    suspend fun logout() {
        // Best-effort server revoke; local credentials are always removed.
        runCatching { api.logout() }
        tokenStore.clear()
        _user.value = null
        _unread.value = 0
    }

    suspend fun forgotPassword(email: String): Result<JsonElement> =
        apiCall(tokenStore) { api.forgotPassword(ForgotPasswordRequest(email)) }

    suspend fun resetPassword(token: String, password: String): Result<JsonElement> =
        apiCall(tokenStore) { api.resetPassword(ResetPasswordRequest(token, password)) }
}

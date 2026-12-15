package com.follnexa.app.ui.common

import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.res.stringResource
import com.follnexa.app.R
import com.follnexa.app.data.api.ApiException
import java.io.IOException

/**
 * Maps a failed API call onto the Follnexa envelope code that [errorRes] understands.
 *
 * Screens never read `Throwable.message` directly for the error state: the raw message is
 * English-only and can be null, while the envelope code is stable and localizable.
 * Transport failures have no envelope, so they map onto `network_error`.
 */
fun Throwable.toErrorCode(): String? = when (this) {
    is ApiException -> code
    is IOException -> "network_error"
    else -> null
}

/**
 * Maps a server error code (Follnexa envelope `error.code`) onto the closest
 * localized string resource. Unknown codes fall back to the generic error state.
 */
fun errorRes(code: String?): Int = when (code) {
    "invalid_credentials" -> R.string.error_invalid_credentials
    "network_error" -> R.string.error_network
    "auth_required" -> R.string.error_unauthorized
    "forbidden" -> R.string.error_forbidden
    "not_found" -> R.string.error_not_found
    "rate_limited" -> R.string.error_rate_limited
    "insufficient_points" -> R.string.error_insufficient_points
    "suspended" -> R.string.error_suspended
    "session_expired" -> R.string.error_session_expired
    "email_taken" -> R.string.error_email_taken
    "handle_taken" -> R.string.error_handle_taken
    "invalid_transition" -> R.string.error_invalid_transition
    "campaign_not_open" -> R.string.error_campaign_not_open
    "already_applied" -> R.string.error_already_applied
    "own_service" -> R.string.error_own_service
    "email_required" -> R.string.error_email_required
    "email_invalid" -> R.string.error_email_invalid
    "password_required" -> R.string.error_password_required
    "password_short" -> R.string.error_password_short
    "password_mismatch" -> R.string.error_password_mismatch
    "name_required" -> R.string.error_name_required
    "terms_required" -> R.string.error_terms_required
    "shift_required" -> R.string.error_shift_required
    "handle_invalid" -> R.string.error_handle_invalid
    "generic" -> R.string.error_generic
    else -> R.string.error_generic
}

/**
 * Pre-resolves every server error code to a localized String inside composable context.
 *
 * Retrofit `fold` callbacks and Button `onClick` lambdas are NOT composable contexts, so
 * they cannot call `@Composable stringResource(...)`. Call this once in each screen body
 * (it is `remember`ed) and look up the resolved message by code in non-composable callbacks.
 */
@Composable
fun follnexaServerErrorMessages(): Map<String, String> = remember {
    buildMap {
        put("invalid_credentials", stringResource(R.string.error_invalid_credentials))
        put("email_taken", stringResource(R.string.error_email_taken))
        put("network_error", stringResource(R.string.error_network))
        put("auth_required", stringResource(R.string.error_unauthorized))
        put("forbidden", stringResource(R.string.error_forbidden))
        put("not_found", stringResource(R.string.error_not_found))
        put("rate_limited", stringResource(R.string.error_rate_limited))
        put("insufficient_points", stringResource(R.string.error_insufficient_points))
        put("suspended", stringResource(R.string.error_suspended))
        put("session_expired", stringResource(R.string.error_session_expired))
        put("generic", stringResource(R.string.error_generic))
    }
}

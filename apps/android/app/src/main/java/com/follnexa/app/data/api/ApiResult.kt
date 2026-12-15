package com.follnexa.app.data.api

import com.follnexa.app.data.model.ApiEnvelope
import com.follnexa.app.data.model.ApiError
import com.follnexa.app.data.session.TokenStore
import com.google.gson.JsonElement
import com.google.gson.JsonParser
import retrofit2.HttpException
import java.io.IOException

/**
 * A typed API failure. [code] is the server envelope code (for example `invalid_credentials`)
 * and [status] is the HTTP status. Both are useful for localized error mapping.
 */
class ApiException(
    val code: String,
    override val message: String,
    val details: JsonElement? = null,
    val status: Int = 0,
) : Exception(message)

fun statusErrorCode(status: Int): String = when (status) {
    400 -> "bad_request"
    401 -> "auth_required"
    403 -> "forbidden"
    404 -> "not_found"
    409 -> "conflict"
    413 -> "file_too_large"
    415 -> "unsupported_media"
    422 -> "validation_failed"
    429 -> "rate_limited"
    in 500..599 -> "server_error"
    else -> "request_failed"
}

/**
 * Runs a Retrofit envelope call and converts the Follnexa envelope into kotlin.Result.
 * A 401 clears the locally stored bearer token so the navigation host returns to login.
 */
suspend fun <T> apiCall(
    tokenStore: TokenStore? = null,
    block: suspend () -> ApiEnvelope<T>,
): Result<T> {
    return try {
        val envelope = block()
        if (envelope.ok) {
            val data = envelope.data
            if (data != null) {
                Result.success(data)
            } else {
                Result.failure(ApiException("empty_response", "The server returned an empty response.", status = 200))
            }
        } else {
            val error = envelope.error ?: ApiError()
            Result.failure(ApiException(error.code, error.message, error.details))
        }
    } catch (cancelled: kotlinx.coroutines.CancellationException) {
        // Preserve structured cancellation when a search or screen changes.
        throw cancelled
    } catch (http: HttpException) {
        if (http.code() == 401) tokenStore?.clear()
        Result.failure(parseHttpException(http))
    } catch (io: IOException) {
        Result.failure(io)
    } catch (error: Exception) {
        Result.failure(error)
    }
}

private fun parseHttpException(http: HttpException): ApiException {
    val fallbackCode = statusErrorCode(http.code())
    val body = runCatching { http.response()?.errorBody()?.string() }.getOrNull()
    if (body.isNullOrBlank()) {
        return ApiException(fallbackCode, http.message().ifBlank { "Request failed." }, status = http.code())
    }
    return runCatching {
        val root = JsonParser.parseString(body)
        if (!root.isJsonObject) return@runCatching null
        val error = root.asJsonObject.getAsJsonObject("error") ?: return@runCatching null
        ApiException(
            code = error.get("code")?.takeIf { !it.isJsonNull }?.asString ?: fallbackCode,
            message = error.get("message")?.takeIf { !it.isJsonNull }?.asString ?: "Request failed.",
            details = error.get("details")?.takeIf { !it.isJsonNull },
            status = http.code(),
        )
    }.getOrNull() ?: ApiException(fallbackCode, http.message().ifBlank { "Request failed." }, status = http.code())
}

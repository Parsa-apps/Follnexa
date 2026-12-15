package com.follnexa.app.data.repository

import com.follnexa.app.data.api.FollnexaApi
import com.follnexa.app.data.api.apiCall
import com.follnexa.app.data.model.*
import com.follnexa.app.data.session.TokenStore
import com.google.gson.JsonElement
import okhttp3.MediaType.Companion.toMediaTypeOrNull
import okhttp3.MultipartBody
import okhttp3.RequestBody.Companion.asRequestBody
import java.io.File

class FollnexaRepository(
    private val api: FollnexaApi,
    private val tokenStore: TokenStore,
) {
    suspend fun services(page: Int = 1, q: String? = null, category: String? = null, sort: String = "newest") =
        apiCall(tokenStore) { api.services(page = page, q = q, category = category, sort = sort) }

    suspend fun service(id: String) = apiCall(tokenStore) { api.service(id) }

    suspend fun createOrder(serviceId: String, brief: String) =
        apiCall(tokenStore) { api.createOrder(CreateOrderRequest(serviceId, brief)) }

    suspend fun orders(scope: String = "all") = apiCall(tokenStore) { api.orders(scope) }
    suspend fun order(id: String) = apiCall(tokenStore) { api.order(id) }
    suspend fun orderAction(id: String, action: String, note: String? = null) =
        apiCall(tokenStore) { api.orderAction(id, OrderActionRequest(action = action, note = note)) }

    suspend fun reviewOrder(id: String, rating: Int, comment: String) =
        apiCall(tokenStore) { api.reviewOrder(id, OrderReviewRequest(rating = rating, comment = comment)) }

    suspend fun campaigns(page: Int = 1, q: String? = null, category: String? = null, status: String? = null) =
        apiCall(tokenStore) { api.campaigns(page = page, q = q, category = category, status = status) }

    suspend fun campaign(id: String) = apiCall(tokenStore) { api.campaign(id) }
    suspend fun campaignAction(id: String, body: CampaignActionRequest): Result<JsonElement> =
        apiCall(tokenStore) { api.campaignAction(id, body) }

    suspend fun creators(page: Int = 1, q: String? = null, category: String? = null) =
        apiCall(tokenStore) { api.creators(page = page, q = q, category = category) }
    suspend fun creator(id: String) = apiCall(tokenStore) { api.creator(id) }

    suspend fun points(page: Int = 1) = apiCall(tokenStore) { api.points(page) }
    suspend fun referrals() = apiCall(tokenStore) { api.referrals() }

    suspend fun notifications() = apiCall(tokenStore) { api.notifications() }
    suspend fun markAllNotificationsRead() = apiCall(tokenStore) { api.markAllNotificationsRead() }
    suspend fun markNotificationRead(id: String) = apiCall(tokenStore) { api.markNotificationRead(id) }

    suspend fun notificationPreferences() = apiCall(tokenStore) { api.notificationPreferences() }
    suspend fun updateNotificationPreferences(body: NotificationPreferencesRequest) =
        apiCall(tokenStore) { api.updateNotificationPreferences(body) }

    suspend fun profile() = apiCall(tokenStore) { api.profile() }
    suspend fun updateProfile(body: ProfileUpdateRequest) = apiCall(tokenStore) { api.updateProfile(body) }
    suspend fun uploadAvatar(file: File): Result<AvatarData> {
        // Server contract (apps/web/src/app/api/profile/avatar/route.ts) reads the
        // multipart field named "avatar" (it also tolerates "file" for older clients).
        val part = MultipartBody.Part.createFormData(
            "avatar", file.name, file.asRequestBody("image/*".toMediaTypeOrNull())
        )
        return apiCall(tokenStore) { api.uploadAvatar(part) }
    }

    suspend fun sessions() = apiCall(tokenStore) { api.sessions() }
    suspend fun revokeSession(id: String) = apiCall(tokenStore) { api.revokeSession(id) }
    suspend fun revokeOtherSessions() = apiCall(tokenStore) { api.revokeOtherSessions() }

    suspend fun content(status: String? = null) = apiCall(tokenStore) { api.content(status) }
    suspend fun createContent(body: ContentRequest) = apiCall(tokenStore) { api.createContent(body) }
    suspend fun updateContent(id: String, body: ContentRequest) = apiCall(tokenStore) { api.updateContent(id, body) }
    suspend fun archiveContent(id: String) = apiCall(tokenStore) { api.archiveContent(id) }
    suspend fun ideas(body: IdeasRequest) = apiCall(tokenStore) { api.ideas(body) }

    suspend fun changePassword(currentPassword: String, newPassword: String) =
        apiCall(tokenStore) { api.changePassword(ChangePasswordRequest(currentPassword, newPassword)) }

    suspend fun forgotPassword(email: String) =
        apiCall(tokenStore) { api.forgotPassword(ForgotPasswordRequest(email)) }

    suspend fun resetPassword(token: String, password: String) =
        apiCall(tokenStore) { api.resetPassword(ResetPasswordRequest(token, password)) }

    suspend fun verifyEmail(token: String) =
        apiCall(tokenStore) { api.verifyEmail(VerifyEmailRequest(token)) }

    suspend fun health() = apiCall(tokenStore) { api.health() }
}

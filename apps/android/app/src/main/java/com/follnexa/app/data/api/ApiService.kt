package com.follnexa.app.data.api

import com.follnexa.app.data.model.ApiEnvelope
import com.follnexa.app.data.model.AuthData
import com.follnexa.app.data.model.AvatarData
import com.follnexa.app.data.model.CampaignActionRequest
import com.follnexa.app.data.model.CampaignDetailData
import com.follnexa.app.data.model.CampaignListData
import com.follnexa.app.data.model.ChangePasswordRequest
import com.follnexa.app.data.model.ContentItem
import com.follnexa.app.data.model.ContentListData
import com.follnexa.app.data.model.ContentRequest
import com.follnexa.app.data.model.CreateOrderRequest
import com.follnexa.app.data.model.CreatorDetailData
import com.follnexa.app.data.model.CreatorListData
import com.follnexa.app.data.model.HealthData
import com.follnexa.app.data.model.IdeasData
import com.follnexa.app.data.model.IdeasRequest
import com.follnexa.app.data.model.ForgotPasswordRequest
import com.follnexa.app.data.model.LoginRequest
import com.follnexa.app.data.model.MeData
import com.follnexa.app.data.model.NotificationPreferences
import com.follnexa.app.data.model.ResetPasswordRequest
import com.follnexa.app.data.model.VerifyEmailRequest
import com.follnexa.app.data.model.NotificationPreferencesRequest
import com.follnexa.app.data.model.NotificationsData
import com.follnexa.app.data.model.OrderActionRequest
import com.follnexa.app.data.model.OrderDetailData
import com.follnexa.app.data.model.OrderReviewRequest
import com.follnexa.app.data.model.OrdersData
import com.follnexa.app.data.model.PointsData
import com.follnexa.app.data.model.ProfileData
import com.follnexa.app.data.model.ProfileUpdateEnvelope
import com.follnexa.app.data.model.ProfileUpdateRequest
import com.follnexa.app.data.model.ReferralData
import com.follnexa.app.data.model.RegisterRequest
import com.follnexa.app.data.model.ServiceDetailData
import com.follnexa.app.data.model.ServiceListData
import com.follnexa.app.data.model.SessionsData
import com.google.gson.JsonElement
import okhttp3.MultipartBody
import retrofit2.http.Body
import retrofit2.http.DELETE
import retrofit2.http.GET
import retrofit2.http.Multipart
import retrofit2.http.PATCH
import retrofit2.http.POST
import retrofit2.http.Part
import retrofit2.http.Path
import retrofit2.http.Query

interface FollnexaApi {

    @POST("api/auth/login")
    suspend fun login(@Body body: LoginRequest): ApiEnvelope<AuthData>

    @POST("api/auth/register")
    suspend fun register(@Body body: RegisterRequest): ApiEnvelope<AuthData>

    @POST("api/auth/logout")
    suspend fun logout(): ApiEnvelope<JsonElement>

    @GET("api/auth/me")
    suspend fun me(): ApiEnvelope<MeData>

    @POST("api/auth/change-password")
    suspend fun changePassword(@Body body: ChangePasswordRequest): ApiEnvelope<JsonElement>

    @POST("api/auth/forgot-password")
    suspend fun forgotPassword(@Body body: ForgotPasswordRequest): ApiEnvelope<JsonElement>

    @POST("api/auth/reset-password")
    suspend fun resetPassword(@Body body: ResetPasswordRequest): ApiEnvelope<JsonElement>

    @POST("api/auth/verify-email")
    suspend fun verifyEmail(@Body body: VerifyEmailRequest): ApiEnvelope<JsonElement>

    @GET("api/services")
    suspend fun services(
        @Query("page") page: Int = 1,
        @Query("pageSize") pageSize: Int = 12,
        @Query("q") q: String? = null,
        @Query("category") category: String? = null,
        @Query("sort") sort: String = "newest",
    ): ApiEnvelope<ServiceListData>

    @GET("api/services/{id}")
    suspend fun service(@Path("id") id: String): ApiEnvelope<ServiceDetailData>

    @GET("api/orders")
    suspend fun orders(@Query("scope") scope: String = "all"): ApiEnvelope<OrdersData>

    @POST("api/orders")
    suspend fun createOrder(@Body body: CreateOrderRequest): ApiEnvelope<OrderDetailData>

    @GET("api/orders/{id}")
    suspend fun order(@Path("id") id: String): ApiEnvelope<OrderDetailData>

    @POST("api/orders/{id}/actions")
    suspend fun orderAction(
        @Path("id") id: String,
        @Body body: OrderActionRequest,
    ): ApiEnvelope<OrderDetailData>

    @POST("api/orders/{id}/actions")
    suspend fun reviewOrder(
        @Path("id") id: String,
        @Body body: OrderReviewRequest,
    ): ApiEnvelope<JsonElement>

    @GET("api/creators")
    suspend fun creators(
        @Query("q") q: String? = null,
        @Query("category") category: String? = null,
        @Query("page") page: Int = 1,
        @Query("pageSize") pageSize: Int = 12,
    ): ApiEnvelope<CreatorListData>

    @GET("api/creators/{id}")
    suspend fun creator(@Path("id") id: String): ApiEnvelope<CreatorDetailData>

    @GET("api/campaigns")
    suspend fun campaigns(
        @Query("q") q: String? = null,
        @Query("category") category: String? = null,
        @Query("status") status: String? = null,
        @Query("page") page: Int = 1,
        @Query("pageSize") pageSize: Int = 12,
    ): ApiEnvelope<CampaignListData>

    @GET("api/campaigns/{id}")
    suspend fun campaign(@Path("id") id: String): ApiEnvelope<CampaignDetailData>

    @POST("api/campaigns/{id}/actions")
    suspend fun campaignAction(
        @Path("id") id: String,
        @Body body: CampaignActionRequest,
    ): ApiEnvelope<JsonElement>

    @GET("api/points")
    suspend fun points(@Query("page") page: Int = 1): ApiEnvelope<PointsData>

    @GET("api/referrals")
    suspend fun referrals(): ApiEnvelope<ReferralData>

    @GET("api/notifications")
    suspend fun notifications(): ApiEnvelope<NotificationsData>

    @POST("api/notifications")
    suspend fun markAllNotificationsRead(): ApiEnvelope<JsonElement>

    @PATCH("api/notifications/{id}")
    suspend fun markNotificationRead(@Path("id") id: String): ApiEnvelope<JsonElement>

    @GET("api/notification-preferences")
    suspend fun notificationPreferences(): ApiEnvelope<NotificationPreferences>

    @PATCH("api/notification-preferences")
    suspend fun updateNotificationPreferences(
        @Body body: NotificationPreferencesRequest,
    ): ApiEnvelope<NotificationPreferences>

    @GET("api/profile")
    suspend fun profile(): ApiEnvelope<ProfileData>

    @PATCH("api/profile")
    suspend fun updateProfile(@Body body: ProfileUpdateRequest): ApiEnvelope<ProfileUpdateEnvelope>

    // The multipart part name is set by MultipartBody.Part.createFormData(...) in the
    // repository; it must be "avatar" to match the server route.
    @Multipart
    @POST("api/profile/avatar")
    suspend fun uploadAvatar(@Part avatar: MultipartBody.Part): ApiEnvelope<AvatarData>

    @GET("api/sessions")
    suspend fun sessions(): ApiEnvelope<SessionsData>

    @DELETE("api/sessions")
    suspend fun revokeOtherSessions(): ApiEnvelope<JsonElement>

    @DELETE("api/sessions/{id}")
    suspend fun revokeSession(@Path("id") id: String): ApiEnvelope<JsonElement>

    @GET("api/content")
    suspend fun content(@Query("status") status: String? = null): ApiEnvelope<ContentListData>

    @POST("api/content")
    suspend fun createContent(@Body body: ContentRequest): ApiEnvelope<ContentItem>

    @PATCH("api/content/{id}")
    suspend fun updateContent(
        @Path("id") id: String,
        @Body body: ContentRequest,
    ): ApiEnvelope<ContentItem>

    @DELETE("api/content/{id}")
    suspend fun archiveContent(@Path("id") id: String): ApiEnvelope<JsonElement>

    @POST("api/studio/ideas")
    suspend fun ideas(@Body body: IdeasRequest): ApiEnvelope<IdeasData>

    @GET("api/health")
    suspend fun health(): ApiEnvelope<HealthData>
}

package com.follnexa.app.data.model

import com.google.gson.JsonElement

/**
 * Models mirror the real JSON emitted by apps/web/src/app/api.
 * Field names are intentionally identical to the server payloads so Gson can map them.
 */

// ---------- Envelope ----------

data class ApiEnvelope<T>(
    val ok: Boolean = false,
    val data: T? = null,
    val error: ApiError? = null,
)

data class ApiError(
    val code: String = "unknown_error",
    val message: String = "Something went wrong.",
    val details: JsonElement? = null,
)

// ---------- Users ----------

data class User(
    val id: String,
    val email: String? = null,
    val name: String = "",
    val role: String = "member",
    val status: String = "active",
    val avatarUrl: String? = null,
    val bio: String? = null,
    val city: String? = null,
    val pointsBalance: Int? = null,
    val referralCode: String? = null,
    val emailVerified: Boolean = false,
    val createdAt: String = "",
)

data class AuthData(
    val user: User,
    val token: String? = null,
    val verification: VerificationInfo? = null,
)

data class VerificationInfo(
    val sent: Boolean = false,
    val developmentLink: String? = null,
)

data class MeData(
    val user: User? = null,
    val unreadNotifications: Int = 0,
)

data class ProfileData(
    val profile: User? = null,
)

data class ProfileUpdateData(
    val id: String = "",
    val name: String = "",
    val bio: String? = null,
    val city: String? = null,
    val avatarUrl: String? = null,
)

data class ProfileUpdateEnvelope(
    val profile: ProfileUpdateData = ProfileUpdateData(),
)

data class AvatarData(val avatarUrl: String? = null)

data class SessionInfo(
    val id: String,
    val ip: String? = null,
    val userAgent: String? = null,
    val createdAt: String = "",
    val lastSeenAt: String = "",
    val expiresAt: String = "",
)

data class SessionsData(
    val sessions: List<SessionInfo> = emptyList(),
    val currentSessionId: String = "",
)

data class NotificationPreferences(
    val orders: Boolean = true,
    val campaigns: Boolean = true,
    val marketing: Boolean = false,
    val account: Boolean = true,
)

// ---------- Marketplace ----------

data class ServiceSummary(
    val id: String,
    val sellerId: String,
    val sellerName: String = "",
    val sellerAvatarUrl: String? = null,
    val title: String = "",
    val titleFa: String = "",
    val description: String = "",
    val descriptionFa: String = "",
    val category: String = "",
    val pricePoints: Int = 0,
    val deliveryDays: Int = 0,
    val status: String = "active",
    val coverColor: String = "#0FA37F",
    val rating: Double = 0.0,
    val reviewsCount: Int = 0,
    val createdAt: String = "",
) {
    fun displayTitle(language: String): String =
        if (language == "fa" && titleFa.isNotBlank()) titleFa else title

    fun displayDescription(language: String): String =
        if (language == "fa" && descriptionFa.isNotBlank()) descriptionFa else description
}

data class CategoryCount(
    val category: String = "",
    val count: Int = 0,
)

data class ServiceListData(
    val items: List<ServiceSummary> = emptyList(),
    val total: Int = 0,
    val page: Int = 1,
    val pageSize: Int = 12,
    val pages: Int = 1,
    val categories: List<CategoryCount> = emptyList(),
)

data class SellerInfo(
    val id: String = "",
    val name: String = "",
    val avatarUrl: String? = null,
    val bio: String? = null,
    val city: String? = null,
    val headline: String? = null,
    val followersRange: String? = null,
    val engagementRate: Double? = null,
    val verified: Boolean = false,
    val categories: List<String> = emptyList(),
    val portfolio: List<PortfolioItem> = emptyList(),
)

data class PortfolioItem(
    val title: String = "",
    val url: String? = null,
    val description: String? = null,
)

data class ReviewItem(
    val id: String,
    val rating: Int = 0,
    val comment: String = "",
    val createdAt: String = "",
    val authorName: String? = null,
    val authorAvatarUrl: String? = null,
)

data class ServiceDetailData(
    val service: ServiceSummary,
    val seller: SellerInfo? = null,
    val reviews: List<ReviewItem> = emptyList(),
)

// ---------- Orders ----------

data class OrderSummary(
    val id: String,
    val serviceId: String = "",
    val serviceTitle: String = "",
    val buyerId: String = "",
    val buyerName: String = "",
    val sellerId: String = "",
    val sellerName: String = "",
    val status: String = "pending",
    val pricePoints: Int = 0,
    val feePoints: Int = 0,
    val sellerEarnings: Int = 0,
    val brief: String = "",
    val deadline: String? = null,
    val createdAt: String = "",
    val updatedAt: String = "",
    val hasReview: Boolean = false,
)

data class OrdersData(
    val orders: List<OrderSummary> = emptyList(),
)

data class OrderEvent(
    val id: String,
    val fromStatus: String = "",
    val toStatus: String = "",
    val note: String? = null,
    val createdAt: String = "",
    val actorName: String = "",
)

data class Dispute(
    val id: String,
    val reason: String = "",
    val status: String = "",
    val resolution: String? = null,
    val createdAt: String = "",
    val resolvedAt: String? = null,
)

data class OrderReview(
    val id: String,
    val rating: Int = 0,
    val comment: String = "",
    val createdAt: String = "",
)

data class OrderDetailData(
    val order: OrderSummary,
    val events: List<OrderEvent> = emptyList(),
    val dispute: Dispute? = null,
    val review: OrderReview? = null,
)

// ---------- Campaigns ----------

data class CampaignSummary(
    val id: String,
    val brandId: String = "",
    val brandName: String = "",
    val title: String = "",
    val description: String = "",
    val category: String = "",
    val budgetPoints: Int = 0,
    val status: String = "open",
    val deadline: String? = null,
    val requirements: String = "",
    val escrowPoints: Int = 0,
    val createdAt: String = "",
    val updatedAt: String = "",
    val applicationsCount: Int = 0,
    val hasApplied: Boolean = false,
)

data class CampaignListData(
    val items: List<CampaignSummary> = emptyList(),
    val total: Int = 0,
    val page: Int = 1,
    val pageSize: Int = 12,
    val pages: Int = 1,
)

data class CampaignApplication(
    val id: String,
    val creatorId: String = "",
    val creatorName: String = "",
    val creatorAvatarUrl: String? = null,
    val headline: String? = null,
    val categories: List<String> = emptyList(),
    val message: String = "",
    val status: String = "pending",
    val createdAt: String = "",
)

data class CampaignUpdate(
    val id: String,
    val note: String = "",
    val progress: Int = 0,
    val createdAt: String = "",
    val authorName: String = "",
)

data class CampaignDetailData(
    val campaign: CampaignSummary,
    val applications: List<CampaignApplication> = emptyList(),
    val updates: List<CampaignUpdate> = emptyList(),
)

// ---------- Creators ----------

data class CreatorProfile(
    val userId: String,
    val name: String = "",
    val avatarUrl: String? = null,
    val headline: String = "",
    val bio: String = "",
    val categories: List<String> = emptyList(),
    val portfolio: List<PortfolioItem> = emptyList(),
    val followersRange: String = "",
    val engagementRate: Double = 0.0,
    val verified: Boolean = false,
    val city: String? = null,
    val rating: Double = 0.0,
    val completedOrders: Int = 0,
    val servicesCount: Int = 0,
)

data class CreatorListData(
    val items: List<CreatorProfile> = emptyList(),
    val total: Int = 0,
    val page: Int = 1,
    val pageSize: Int = 12,
    val pages: Int = 1,
)

data class CreatorService(
    val id: String,
    val title: String = "",
    val titleFa: String = "",
    val description: String = "",
    val descriptionFa: String = "",
    val category: String = "",
    val pricePoints: Int = 0,
    val deliveryDays: Int = 0,
    val coverColor: String = "#0FA37F",
    val rating: Double = 0.0,
) {
    fun displayTitle(language: String): String =
        if (language == "fa" && titleFa.isNotBlank()) titleFa else title
}

data class CreatorCampaign(
    val id: String,
    val title: String = "",
    val status: String = "open",
)

data class CreatorDetailData(
    val profile: CreatorProfile,
    val services: List<CreatorService> = emptyList(),
    val campaigns: List<CreatorCampaign> = emptyList(),
)

// ---------- Points / referrals ----------

data class LedgerEntry(
    val id: String,
    val amount: Int = 0,
    val type: String = "",
    val description: String = "",
    val balanceAfter: Int = 0,
    val createdAt: String = "",
    val referenceType: String? = null,
    val referenceId: String? = null,
)

data class PointsData(
    val balance: Int = 0,
    val earned: Int = 0,
    val spent: Int = 0,
    val items: List<LedgerEntry> = emptyList(),
    val total: Int = 0,
    val page: Int = 1,
    val pageSize: Int = 30,
    val pages: Int = 1,
)

data class ReferralItem(
    val id: String,
    val referredName: String = "",
    val status: String = "pending",
    val rewardReferrer: Int = 0,
    val rewardReferred: Int = 0,
    val createdAt: String = "",
    val rewardedAt: String? = null,
    val flaggedReason: String? = null,
)

data class ReferralData(
    val code: String = "",
    val emailVerified: Boolean = false,
    val totalInvited: Int = 0,
    val pointsEarned: Int = 0,
    val pending: Int = 0,
    val items: List<ReferralItem> = emptyList(),
)

// ---------- Notifications ----------

data class NotificationItem(
    val id: String,
    val type: String = "account",
    val title: String = "",
    val body: String = "",
    val href: String? = null,
    val readAt: String? = null,
    val createdAt: String = "",
) {
    val isRead: Boolean get() = !readAt.isNullOrBlank()
}

data class NotificationsData(
    val notifications: List<NotificationItem> = emptyList(),
)

// ---------- Studio ----------

data class ContentItem(
    val id: String,
    val userId: String = "",
    val title: String = "",
    val body: String = "",
    val hashtags: String = "",
    val status: String = "draft",
    val scheduledFor: String? = null,
    val createdAt: String = "",
    val updatedAt: String = "",
)

data class ContentSummary(
    val drafts: Int = 0,
    val scheduled: Int = 0,
    val published: Int = 0,
    val upcoming: Int = 0,
)

data class ContentListData(
    val items: List<ContentItem> = emptyList(),
    val summary: ContentSummary = ContentSummary(),
)

data class ContentIdea(
    val title: String = "",
    val hook: String = "",
    val format: String = "",
    val outline: List<String> = emptyList(),
    val cta: String = "",
    val hashtags: List<String> = emptyList(),
)

data class IdeasData(
    val ideas: List<ContentIdea> = emptyList(),
    val generatedAt: String = "",
)

// ---------- Health ----------

data class HealthData(
    val status: String = "",
    val database: String = "",
    val users: Int = 0,
    val migrations: Int = 0,
    val time: String = "",
)

// ---------- Requests ----------

data class LoginRequest(
    val email: String,
    val password: String,
)

data class RegisterRequest(
    val name: String,
    val email: String,
    val password: String,
    val referralCode: String? = null,
)

data class CreateOrderRequest(
    val serviceId: String,
    val brief: String,
)

data class OrderActionRequest(
    val action: String,
    val note: String? = null,
)

data class OrderReviewRequest(
    val action: String = "review",
    val rating: Int,
    val comment: String,
)

data class CampaignActionRequest(
    val action: String,
    val message: String? = null,
    val applicationId: String? = null,
    val decision: String? = null,
    val note: String? = null,
    val progress: Int? = null,
    val reason: String? = null,
)

data class ContentRequest(
    val title: String,
    val body: String,
    val hashtags: String,
    val status: String,
    val scheduledFor: String? = null,
)

data class IdeasRequest(
    val niche: String,
    val audience: String,
    val goal: String,
    val platform: String,
    val tone: String,
    val locale: String,
)

data class ProfileUpdateRequest(
    val name: String? = null,
    val bio: String? = null,
    val city: String? = null,
)

data class ChangePasswordRequest(
    val currentPassword: String,
    val newPassword: String,
)

data class ForgotPasswordRequest(val email: String)

data class ResetPasswordRequest(val token: String, val password: String)

data class VerifyEmailRequest(val token: String)

data class NotificationPreferencesRequest(
    val orders: Boolean,
    val campaigns: Boolean,
    val marketing: Boolean,
    val account: Boolean,
)

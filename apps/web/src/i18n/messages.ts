import type { Locale } from "@follnexa/core";

export type MessageKey =
  | "app.tagline"
  | "nav.dashboard"
  | "nav.marketplace"
  | "nav.creators"
  | "nav.campaigns"
  | "nav.orders"
  | "nav.studio"
  | "nav.points"
  | "nav.referrals"
  | "nav.notifications"
  | "nav.settings"
  | "nav.admin"
  | "nav.sell"
  | "nav.signout"
  | "nav.signin"
  | "nav.register"
  | "common.search"
  | "common.loading"
  | "common.save"
  | "common.saving"
  | "common.cancel"
  | "common.submit"
  | "common.back"
  | "common.next"
  | "common.close"
  | "common.copy"
  | "common.copied"
  | "common.all"
  | "common.none"
  | "common.points"
  | "common.pointsUnit"
  | "common.days"
  | "common.rating"
  | "common.reviews"
  | "common.status"
  | "common.actions"
  | "common.date"
  | "common.amount"
  | "common.user"
  | "common.email"
  | "common.name"
  | "common.password"
  | "common.language"
  | "common.theme"
  | "common.dark"
  | "common.light"
  | "common.empty"
  | "common.error"
  | "common.retry"
  | "common.viewAll"
  | "common.new"
  | "common.optional"
  | "common.required"
  | "auth.loginTitle"
  | "auth.loginSubtitle"
  | "auth.registerTitle"
  | "auth.registerSubtitle"
  | "auth.email"
  | "auth.password"
  | "auth.name"
  | "auth.referralCode"
  | "auth.forgot"
  | "auth.noAccount"
  | "auth.hasAccount"
  | "auth.verifyTitle"
  | "auth.verifySubtitle"
  | "auth.resetTitle"
  | "auth.forgotTitle"
  | "auth.forgotSubtitle"
  | "auth.newPassword"
  | "auth.currentPassword"
  | "dashboard.title"
  | "dashboard.subtitle"
  | "dashboard.balance"
  | "dashboard.openOrders"
  | "dashboard.contentDrafts"
  | "dashboard.unread"
  | "dashboard.recommended"
  | "dashboard.recentOrders"
  | "dashboard.campaigns"
  | "dashboard.seller"
  | "marketplace.title"
  | "marketplace.subtitle"
  | "marketplace.filters"
  | "marketplace.category"
  | "marketplace.sort"
  | "marketplace.priceLow"
  | "marketplace.priceHigh"
  | "marketplace.rating"
  | "marketplace.newest"
  | "marketplace.orderNow"
  | "marketplace.aboutSeller"
  | "marketplace.delivery"
  | "marketplace.brief"
  | "marketplace.orderSuccess"
  | "orders.title"
  | "orders.subtitle"
  | "orders.buying"
  | "orders.selling"
  | "orders.all"
  | "orders.empty"
  | "orders.timeline"
  | "orders.review"
  | "orders.dispute"
  | "orders.accept"
  | "orders.deliver"
  | "orders.complete"
  | "orders.cancel"
  | "studio.title"
  | "studio.subtitle"
  | "studio.newDraft"
  | "studio.ideas"
  | "studio.calendar"
  | "studio.titleField"
  | "studio.body"
  | "studio.hashtags"
  | "studio.schedule"
  | "studio.generate"
  | "points.title"
  | "points.subtitle"
  | "points.earned"
  | "points.spent"
  | "points.history"
  | "points.ledgerNote"
  | "referrals.title"
  | "referrals.subtitle"
  | "referrals.yourCode"
  | "referrals.invited"
  | "referrals.earned"
  | "referrals.how"
  | "settings.title"
  | "settings.profile"
  | "settings.security"
  | "settings.sessions"
  | "settings.notifications"
  | "settings.dangerZone"
  | "admin.title"
  | "admin.subtitle"
  | "admin.users"
  | "admin.services"
  | "admin.orders"
  | "admin.disputes"
  | "admin.campaigns"
  | "admin.referrals"
  | "admin.transactions"
  | "admin.audit"
  | "admin.security"
  | "admin.settings"
  | "admin.suspend"
  | "admin.restore"
  | "admin.adjustPoints"
  | "admin.export"
  | "category.content-strategy"
  | "category.design"
  | "category.video"
  | "category.copywriting"
  | "category.campaign"
  | "category.analytics"
  | "category.consulting"
  | "category.partnership"
  | "status.pending"
  | "status.in_progress"
  | "status.delivered"
  | "status.completed"
  | "status.cancelled"
  | "status.disputed"
  | "status.open"
  | "status.active"
  | "status.paused"
  | "status.removed"
  | "status.draft"
  | "status.scheduled"
  | "status.published"
  | "status.archived"
  | "status.rewarded"
  | "status.flagged"
  | "status.void"
  | "status.suspended"
  | "status.accepted"
  | "status.rejected"
  | "status.withdrawn"
  | "error.generic";

export const messages: Record<Locale, Record<MessageKey, string>> = {
  en: {
    "app.tagline": "Grow Together. Create More.",
    "nav.dashboard": "Dashboard",
    "nav.marketplace": "Marketplace",
    "nav.creators": "Creators",
    "nav.campaigns": "Campaigns",
    "nav.orders": "Orders",
    "nav.studio": "Content studio",
    "nav.points": "Points",
    "nav.referrals": "Referrals",
    "nav.notifications": "Notifications",
    "nav.settings": "Settings",
    "nav.admin": "Administration",
    "nav.sell": "Offer a service",
    "nav.signout": "Sign out",
    "nav.signin": "Sign in",
    "nav.register": "Create account",
    "common.search": "Search",
    "common.loading": "Loading…",
    "common.save": "Save",
    "common.saving": "Saving…",
    "common.cancel": "Cancel",
    "common.submit": "Submit",
    "common.back": "Back",
    "common.next": "Next",
    "common.close": "Close",
    "common.copy": "Copy",
    "common.copied": "Copied",
    "common.all": "All",
    "common.none": "None",
    "common.points": "points",
    "common.pointsUnit": "points",
    "common.days": "days",
    "common.rating": "Rating",
    "common.reviews": "reviews",
    "common.status": "Status",
    "common.actions": "Actions",
    "common.date": "Date",
    "common.amount": "Amount",
    "common.user": "User",
    "common.email": "Email",
    "common.name": "Name",
    "common.password": "Password",
    "common.language": "Language",
    "common.theme": "Theme",
    "common.dark": "Dark",
    "common.light": "Light",
    "common.empty": "Nothing here yet.",
    "common.error": "Something went wrong.",
    "common.retry": "Try again",
    "common.viewAll": "View all",
    "common.new": "New",
    "common.optional": "optional",
    "common.required": "required",
    "auth.loginTitle": "Welcome back",
    "auth.loginSubtitle": "Sign in to manage orders, campaigns and your content.",
    "auth.registerTitle": "Create your Follnexa account",
    "auth.registerSubtitle": "A legitimate growth workspace for creators and small businesses.",
    "auth.email": "Email address",
    "auth.password": "Password",
    "auth.name": "Full name",
    "auth.referralCode": "Invite code",
    "auth.forgot": "Forgot your password?",
    "auth.noAccount": "New to Follnexa?",
    "auth.hasAccount": "Already have an account?",
    "auth.verifyTitle": "Verify your email",
    "auth.verifySubtitle": "Email verification unlocks referral rewards and protects your account.",
    "auth.resetTitle": "Choose a new password",
    "auth.forgotTitle": "Reset your password",
    "auth.forgotSubtitle": "If an account exists, we will prepare a secure reset link.",
    "auth.newPassword": "New password",
    "auth.currentPassword": "Current password",
    "dashboard.title": "Your growth workspace",
    "dashboard.subtitle": "Orders, campaigns and ideas in one calm place.",
    "dashboard.balance": "Points balance",
    "dashboard.openOrders": "Open orders",
    "dashboard.contentDrafts": "Open content",
    "dashboard.unread": "Unread alerts",
    "dashboard.recommended": "Recommended services",
    "dashboard.recentOrders": "Recent orders",
    "dashboard.campaigns": "Open campaigns",
    "dashboard.seller": "Seller snapshot",
    "marketplace.title": "The Follnexa marketplace",
    "marketplace.subtitle": "Hire real specialists for strategy, design, video and campaigns.",
    "marketplace.filters": "Filters",
    "marketplace.category": "Category",
    "marketplace.sort": "Sort by",
    "marketplace.priceLow": "Price: low to high",
    "marketplace.priceHigh": "Price: high to low",
    "marketplace.rating": "Highest rated",
    "marketplace.newest": "Newest",
    "marketplace.orderNow": "Order this service",
    "marketplace.aboutSeller": "About the seller",
    "marketplace.delivery": "Delivery",
    "marketplace.brief": "Project brief",
    "marketplace.orderSuccess": "Order placed. Payment is held in escrow until you approve delivery.",
    "orders.title": "Orders",
    "orders.subtitle": "Every order, deadline and release in one auditable timeline.",
    "orders.buying": "Buying",
    "orders.selling": "Selling",
    "orders.all": "All",
    "orders.empty": "No orders yet.",
    "orders.timeline": "Order timeline",
    "orders.review": "Leave a review",
    "orders.dispute": "Open a dispute",
    "orders.accept": "Accept order",
    "orders.deliver": "Mark delivered",
    "orders.complete": "Approve & release",
    "orders.cancel": "Cancel order",
    "studio.title": "Content studio",
    "studio.subtitle": "Turn a clear idea into a scheduled, on-brand draft.",
    "studio.newDraft": "New draft",
    "studio.ideas": "Idea generator",
    "studio.calendar": "Calendar",
    "studio.titleField": "Title",
    "studio.body": "Caption / notes",
    "studio.hashtags": "Hashtags",
    "studio.schedule": "Schedule for",
    "studio.generate": "Generate ideas",
    "points.title": "Points",
    "points.subtitle": "One transparent ledger for every point you earn or spend.",
    "points.earned": "Total earned",
    "points.spent": "Total spent",
    "points.history": "Transaction history",
    "points.ledgerNote": "Balances are server-controlled. Every change is written to an immutable ledger.",
    "referrals.title": "Referrals",
    "referrals.subtitle": "Invite real people. Rewards unlock after their email is verified.",
    "referrals.yourCode": "Your invite code",
    "referrals.invited": "Invited",
    "referrals.earned": "Points earned",
    "referrals.how": "How rewards work",
    "settings.title": "Settings",
    "settings.profile": "Profile",
    "settings.security": "Security",
    "settings.sessions": "Active sessions",
    "settings.notifications": "Notifications",
    "settings.dangerZone": "Account protection",
    "admin.title": "Administration",
    "admin.subtitle": "Operational control, with every action audited.",
    "admin.users": "Users",
    "admin.services": "Services",
    "admin.orders": "Orders",
    "admin.disputes": "Disputes",
    "admin.campaigns": "Campaigns",
    "admin.referrals": "Referrals",
    "admin.transactions": "Transactions",
    "admin.audit": "Audit log",
    "admin.security": "Security events",
    "admin.settings": "System settings",
    "admin.suspend": "Suspend",
    "admin.restore": "Restore",
    "admin.adjustPoints": "Adjust points",
    "admin.export": "Export CSV",
    "category.content-strategy": "Content strategy",
    "category.design": "Design",
    "category.video": "Video",
    "category.copywriting": "Copywriting",
    "category.campaign": "Campaigns",
    "category.analytics": "Analytics",
    "category.consulting": "Consulting",
    "category.partnership": "Partnerships",
    "status.pending": "Pending",
    "status.in_progress": "In progress",
    "status.delivered": "Delivered",
    "status.completed": "Completed",
    "status.cancelled": "Cancelled",
    "status.disputed": "Disputed",
    "status.open": "Open",
    "status.active": "Active",
    "status.paused": "Paused",
    "status.removed": "Removed",
    "status.draft": "Draft",
    "status.scheduled": "Scheduled",
    "status.published": "Published",
    "status.archived": "Archived",
    "status.rewarded": "Rewarded",
    "status.flagged": "Flagged",
    "status.void": "Void",
    "status.suspended": "Suspended",
    "status.accepted": "Accepted",
    "status.rejected": "Rejected",
    "status.withdrawn": "Withdrawn",
    "error.generic": "Something went wrong. Please try again.",
  },
  fa: {
    "app.tagline": "با هم رشد کنیم. بیشتر بسازیم.",
    "nav.dashboard": "داشبورد",
    "nav.marketplace": "بازار خدمات",
    "nav.creators": "کریتورها",
    "nav.campaigns": "کمپین‌ها",
    "nav.orders": "سفارش‌ها",
    "nav.studio": "استودیوی محتوا",
    "nav.points": "امتیازها",
    "nav.referrals": "دعوت‌ها",
    "nav.notifications": "اعلان‌ها",
    "nav.settings": "تنظیمات",
    "nav.admin": "مدیریت",
    "nav.sell": "ارائه خدمت",
    "nav.signout": "خروج",
    "nav.signin": "ورود",
    "nav.register": "ساخت حساب",
    "common.search": "جستجو",
    "common.loading": "در حال بارگذاری…",
    "common.save": "ذخیره",
    "common.saving": "در حال ذخیره…",
    "common.cancel": "لغو",
    "common.submit": "ارسال",
    "common.back": "بازگشت",
    "common.next": "بعدی",
    "common.close": "بستن",
    "common.copy": "کپی",
    "common.copied": "کپی شد",
    "common.all": "همه",
    "common.none": "هیچ‌کدام",
    "common.points": "امتیاز",
    "common.pointsUnit": "امتیاز",
    "common.days": "روز",
    "common.rating": "امتیاز کاربران",
    "common.reviews": "نظر",
    "common.status": "وضعیت",
    "common.actions": "اقدام‌ها",
    "common.date": "تاریخ",
    "common.amount": "مقدار",
    "common.user": "کاربر",
    "common.email": "ایمیل",
    "common.name": "نام",
    "common.password": "گذرواژه",
    "common.language": "زبان",
    "common.theme": "پوسته",
    "common.dark": "تاریک",
    "common.light": "روشن",
    "common.empty": "فعلاً چیزی اینجا نیست.",
    "common.error": "مشکلی پیش آمد.",
    "common.retry": "تلاش دوباره",
    "common.viewAll": "مشاهده همه",
    "common.new": "جدید",
    "common.optional": "اختیاری",
    "common.required": "الزامی",
    "auth.loginTitle": "خوش برگشتی",
    "auth.loginSubtitle": "برای مدیریت سفارش‌ها، کمپین‌ها و محتوا وارد شو.",
    "auth.registerTitle": "حساب فالنکسا بساز",
    "auth.registerSubtitle": "فضای رشد حرفه‌ای و قانونی برای کریتورها و کسب‌وکارهای کوچک.",
    "auth.email": "ایمیل",
    "auth.password": "گذرواژه",
    "auth.name": "نام و نام خانوادگی",
    "auth.referralCode": "کد دعوت",
    "auth.forgot": "گذرواژه را فراموش کرده‌ای؟",
    "auth.noAccount": "تازه به فالنکسا آمده‌ای؟",
    "auth.hasAccount": "قبلاً حساب ساخته‌ای؟",
    "auth.verifyTitle": "تأیید ایمیل",
    "auth.verifySubtitle": "تأیید ایمیل پاداش دعوت را فعال می‌کند و از حساب محافظت می‌کند.",
    "auth.resetTitle": "گذرواژه جدید انتخاب کن",
    "auth.forgotTitle": "بازیابی گذرواژه",
    "auth.forgotSubtitle": "اگر حسابی وجود داشته باشد، لینک بازیابی امن آماده می‌شود.",
    "auth.newPassword": "گذرواژه جدید",
    "auth.currentPassword": "گذرواژه فعلی",
    "dashboard.title": "فضای رشد تو",
    "dashboard.subtitle": "سفارش‌ها، کمپین‌ها و ایده‌ها در یک جای مرتب.",
    "dashboard.balance": "موجودی امتیاز",
    "dashboard.openOrders": "سفارش‌های باز",
    "dashboard.contentDrafts": "محتوای باز",
    "dashboard.unread": "اعلان خوانده‌نشده",
    "dashboard.recommended": "خدمات پیشنهادی",
    "dashboard.recentOrders": "سفارش‌های اخیر",
    "dashboard.campaigns": "کمپین‌های باز",
    "dashboard.seller": "نمای فروشنده",
    "marketplace.title": "بازار خدمات فالنکسا",
    "marketplace.subtitle": "برای استراتژی، طراحی، ویدیو و کمپین، متخصص واقعی استخدام کن.",
    "marketplace.filters": "فیلترها",
    "marketplace.category": "دسته",
    "marketplace.sort": "مرتب‌سازی",
    "marketplace.priceLow": "ارزان‌ترین",
    "marketplace.priceHigh": "گران‌ترین",
    "marketplace.rating": "بیشترین امتیاز",
    "marketplace.newest": "جدیدترین",
    "marketplace.orderNow": "ثبت سفارش",
    "marketplace.aboutSeller": "درباره فروشنده",
    "marketplace.delivery": "زمان تحویل",
    "marketplace.brief": "شرح پروژه",
    "marketplace.orderSuccess": "سفارش ثبت شد. پرداخت تا تأیید تحویل در امانت می‌ماند.",
    "orders.title": "سفارش‌ها",
    "orders.subtitle": "هر سفارش، مهلت و آزادسازی پرداخت در یک خط زمان قابل حسابرسی.",
    "orders.buying": "خریدها",
    "orders.selling": "فروش‌ها",
    "orders.all": "همه",
    "orders.empty": "هنوز سفارشی نداری.",
    "orders.timeline": "خط زمان سفارش",
    "orders.review": "ثبت نظر",
    "orders.dispute": "باز کردن اختلاف",
    "orders.accept": "پذیرش سفارش",
    "orders.deliver": "علامت‌گذاری تحویل",
    "orders.complete": "تأیید و آزادسازی",
    "orders.cancel": "لغو سفارش",
    "studio.title": "استودیوی محتوا",
    "studio.subtitle": "یک ایده روشن را به پیش‌نویس هم‌لحن و زمان‌بندی‌شده تبدیل کن.",
    "studio.newDraft": "پیش‌نویس جدید",
    "studio.ideas": "ایده‌ساز",
    "studio.calendar": "تقویم",
    "studio.titleField": "عنوان",
    "studio.body": "کپشن / یادداشت",
    "studio.hashtags": "هشتگ‌ها",
    "studio.schedule": "زمان‌بندی برای",
    "studio.generate": "ساخت ایده",
    "points.title": "امتیازها",
    "points.subtitle": "یک دفتر شفاف برای هر امتیازی که می‌گیری یا خرج می‌کنی.",
    "points.earned": "کل دریافتی",
    "points.spent": "کل خرج‌شده",
    "points.history": "تاریخچه تراکنش‌ها",
    "points.ledgerNote": "موجودی فقط از سمت سرور کنترل می‌شود و هر تغییر در دفتر تغییرناپذیر ثبت می‌شود.",
    "referrals.title": "دعوت‌ها",
    "referrals.subtitle": "افراد واقعی را دعوت کن. پاداش بعد از تأیید ایمیل آن‌ها آزاد می‌شود.",
    "referrals.yourCode": "کد دعوت تو",
    "referrals.invited": "دعوت‌شده",
    "referrals.earned": "امتیاز کسب‌شده",
    "referrals.how": "پاداش چطور کار می‌کند",
    "settings.title": "تنظیمات",
    "settings.profile": "پروفایل",
    "settings.security": "امنیت",
    "settings.sessions": "نشست‌های فعال",
    "settings.notifications": "اعلان‌ها",
    "settings.dangerZone": "محافظت از حساب",
    "admin.title": "مدیریت",
    "admin.subtitle": "کنترل عملیاتی، با ثبت حسابرسی تمام اقدام‌ها.",
    "admin.users": "کاربران",
    "admin.services": "خدمات",
    "admin.orders": "سفارش‌ها",
    "admin.disputes": "اختلاف‌ها",
    "admin.campaigns": "کمپین‌ها",
    "admin.referrals": "دعوت‌ها",
    "admin.transactions": "تراکنش‌ها",
    "admin.audit": "گزارش حسابرسی",
    "admin.security": "رویدادهای امنیتی",
    "admin.settings": "تنظیمات سیستم",
    "admin.suspend": "تعلیق",
    "admin.restore": "بازگردانی",
    "admin.adjustPoints": "اصلاح امتیاز",
    "admin.export": "خروجی CSV",
    "category.content-strategy": "استراتژی محتوا",
    "category.design": "طراحی",
    "category.video": "ویدیو",
    "category.copywriting": "کپی‌رایتینگ",
    "category.campaign": "کمپین",
    "category.analytics": "تحلیل",
    "category.consulting": "مشاوره",
    "category.partnership": "همکاری",
    "status.pending": "در انتظار",
    "status.in_progress": "در حال انجام",
    "status.delivered": "تحویل شده",
    "status.completed": "تکمیل شده",
    "status.cancelled": "لغو شده",
    "status.disputed": "در اختلاف",
    "status.open": "باز",
    "status.active": "فعال",
    "status.paused": "متوقف",
    "status.removed": "حذف شده",
    "status.draft": "پیش‌نویس",
    "status.scheduled": "زمان‌بندی‌شده",
    "status.published": "منتشرشده",
    "status.archived": "بایگانی",
    "status.rewarded": "پاداش گرفته",
    "status.flagged": "نیازمند بررسی",
    "status.void": "باطل",
    "status.suspended": "تعلیق‌شده",
    "status.accepted": "پذیرفته",
    "status.rejected": "ردشده",
    "status.withdrawn": "انصراف",
    "error.generic": "مشکلی پیش آمد. دوباره تلاش کن.",
  },
};

export function t(locale: Locale, key: MessageKey): string {
  return messages[locale][key] ?? messages.en[key] ?? key;
}

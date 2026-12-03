import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Banknote,
  BarChart3,
  Check,
  Globe2,
  LockKeyhole,
  Megaphone,
  Palette,
  PenLine,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  TrendingUp,
  Users,
  Video,
  Wallet,
  X,
  type LucideIcon,
} from "lucide-react";
import type { Locale, ServiceCategory } from "@follnexa/core";
import { getSessionUser } from "@/server/auth";
import { getDb } from "@/server/db";
import { listServices } from "@/server/services/marketplace";
import { listCreators } from "@/server/services/creators";
import { listCampaigns } from "@/server/services/campaigns";
import { getLocale } from "@/i18n/server";
import { t } from "@/i18n/messages";
import { formatNumber } from "@/lib/format";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { CATEGORY_ICONS, CampaignCard, ServiceCard, categoryLabel } from "@/components/service-card";
import { Avatar, Badge, Card, Stars, buttonStyles } from "@/components/ui";

export const dynamic = "force-dynamic";

const CATEGORY_ORDER: ServiceCategory[] = [
  "content-strategy",
  "design",
  "video",
  "copywriting",
  "campaign",
  "analytics",
  "consulting",
  "partnership",
];

export default async function LandingPage() {
  const [locale, user] = await Promise.all([getLocale(), getSessionUser()]);
  const db = getDb();
  const services = listServices(db, { page: 1, pageSize: 6, sort: "rating" }).items;
  const creators = listCreators(db, { page: 1, pageSize: 4 }).items;
  const campaigns = listCampaigns(db, { page: 1, pageSize: 2 }, undefined).items;
  const counts = db
    .prepare(
      `SELECT
        (SELECT COUNT(*) FROM services WHERE status = 'active') AS services,
        (SELECT COUNT(*) FROM users WHERE role = 'creator' AND status = 'active') AS creators,
        (SELECT COUNT(*) FROM orders WHERE status = 'completed') AS completed,
        (SELECT COUNT(*) FROM campaigns WHERE status IN ('open','in_progress')) AS campaigns`,
    )
    .get() as { services: number; creators: number; completed: number; campaigns: number };
  const categoryCounts = db
    .prepare("SELECT category, COUNT(*) AS count FROM services WHERE status = 'active' GROUP BY category")
    .all() as { category: ServiceCategory; count: number }[];
  const countMap = new Map(categoryCounts.map((row) => [row.category, row.count]));
  const Arrow = locale === "fa" ? ArrowLeft : ArrowRight;

  const copy =
    locale === "fa"
      ? {
          heroBadge: "رشد قانونی، نه آمار توخالی",
          heroTitleA: "با هم رشد کنیم.",
          heroTitleB: "بیشتر بسازیم.",
          heroBody:
            "فالنکسا کریتورهای واقعی و کسب‌وکارهای کوچک را به هم وصل می‌کند: استراتژی محتوا، طراحی، تدوین ویدیو و کمپین‌های قابل اندازه‌گیری. بدون فالوور جعلی و بدون تعامل ساختگی.",
          primaryCta: "ورود به بازار خدمات",
          secondaryCta: "دیدن کریتورها",
          trustA: "پرداخت امانی",
          trustB: "بدون فالوور جعلی",
          trustC: "دوزبانه و راست‌به‌چپ",
          statServices: "خدمت فعال",
          statCreators: "کریتور تأییدشده",
          statOrders: "سفارش تکمیل‌شده",
          statCampaigns: "کمپین باز",
          categoriesKicker: "تخصص‌ها",
          categoriesTitle: "هر چیزی که برای رشد واقعی لازم داری",
          categoriesBody: "از ممیزی محتوا تا هویت برند و کمپین؛ متخصص مناسب را پیدا کن و با امتیاز شفاف پرداخت کن.",
          featuredKicker: "بازار",
          featuredTitle: "خدمات منتخب",
          featuredBody: "قیمت و زمان تحویل مشخص. پرداخت تا تأیید تو در امانت می‌ماند.",
          creatorsKicker: "کریتورها",
          creatorsTitle: "آدم‌های واقعی، کار واقعی",
          creatorsBody: "پروفایل، نمونه‌کار و امتیاز سفارش‌های تکمیل‌شده. تصمیم با توست.",
          campaignsKicker: "کمپین‌ها",
          campaignsTitle: "کمپین‌های باز",
          campaignsBody: "برندها بودجه را در امانت می‌گذارند و کریتورها با پیشنهاد شفاف درخواست می‌دهند.",
          howKicker: "روند کار",
          howTitle: "از ایده تا تحویل، بدون ابهام",
          forBusiness: "برای کسب‌وکار",
          forCreator: "برای کریتور",
          businessSteps: [
            ["۱. انتخاب خدمت", "دسته را انتخاب کن، قیمت و زمان تحویل را ببین و شرح پروژه بنویس."],
            ["۲. پرداخت امانی", "امتیاز از موجودی تو جدا می‌شود و تا تأیید تحویل نزد پلتفرم می‌ماند."],
            ["۳. تحویل و آزادسازی", "کار را بررسی کن. با تأیید تو، سهم فروشنده آزاد می‌شود."],
          ],
          creatorSteps: [
            ["۱. ساخت پروفایل", "تخصص، نمونه‌کار و سطح مخاطب را شفاف ثبت کن."],
            ["۲. فروش خدمت یا درخواست کمپین", "خدمت با قیمت ثابت بساز یا برای کمپین باز درخواست بفرست."],
            ["۳. رشد با اعتبار", "سفارش را تحویل بده، امتیاز بگیر و اعتبار واقعی بساز."],
          ],
          principlesKicker: "اصول ما",
          principlesTitle: "رشد پایدار، نه میان‌بر",
          principlesBody:
            "فالنکسا عمداً ابزارهای رشد مصنوعی را ارائه نمی‌دهد. ارزش ما در کار واقعی انسانی است.",
          doTitle: "چه چیزی می‌سازییم",
          dontTitle: "چه چیزی نمی‌سازیم",
          dos: ["استراتژی و ممیزی محتوا", "طراحی و تدوین ویدیو", "کمپین و همکاری برند", "تحلیل مخاطب و گزارش عملکرد"],
          donts: ["فالوور یا لایک جعلی", "فالو/آنفالو خودکار", "تبادل تعامل اجباری", "درخواست گذرواژه اینستاگرام"],
          finalTitle: "آماده‌ای اولین قدم را برداری؟",
          finalBody: "حساب بساز، ۲۵ امتیاز هدیه بگیر و با یک ممیزی محتوا شروع کن.",
          finalCta: "شروع رایگان",
          finalSecondary: "مشاهده بازار",
          escrow: "پرداخت امانی",
          delivered: "تحویل شد",
          released: "آزادسازی",
          verified: "کریتور تأییدشده",
          growth: "رشد این ماه",
          orderTitle: "ممیزی محتوا",
          orderSeller: "نیما راد",
          reviewNote: "بدون نظر ساختگی؛ فقط سفارش‌های واقعی امکان ثبت نظر دارند.",
        }
      : {
          heroBadge: "Legitimate growth, not vanity metrics",
          heroTitleA: "Grow together.",
          heroTitleB: "Create more.",
          heroBody:
            "Follnexa connects real creators with small businesses: content strategy, design, video editing and measurable campaigns. No fake followers, no manufactured engagement.",
          primaryCta: "Explore the marketplace",
          secondaryCta: "Meet the creators",
          trustA: "Escrow payments",
          trustB: "No fake engagement",
          trustC: "Bilingual · RTL ready",
          statServices: "active services",
          statCreators: "verified creators",
          statOrders: "completed orders",
          statCampaigns: "open campaigns",
          categoriesKicker: "Expertise",
          categoriesTitle: "Everything serious growth actually needs",
          categoriesBody: "From content audits to brand identity and campaigns, find the right specialist and pay with transparent points.",
          featuredKicker: "Marketplace",
          featuredTitle: "Selected services",
          featuredBody: "Clear price and delivery time. Payment stays in escrow until you approve.",
          creatorsKicker: "Creators",
          creatorsTitle: "Real people, real work",
          creatorsBody: "Profiles, portfolios and ratings from completed orders. The decision stays with you.",
          campaignsKicker: "Campaigns",
          campaignsTitle: "Open campaigns",
          campaignsBody: "Brands escrow the budget; creators apply with a clear, honest proposal.",
          howKicker: "How it works",
          howTitle: "From idea to delivery, without ambiguity",
          forBusiness: "For businesses",
          forCreator: "For creators",
          businessSteps: [
            ["1. Choose a service", "Pick a category, see the price and delivery window, then write a clear brief."],
            ["2. Pay into escrow", "Points leave your balance and stay held by the platform until you approve delivery."],
            ["3. Approve and release", "Review the work. Your approval releases the seller's earnings."],
          ],
          creatorSteps: [
            ["1. Build your profile", "State your skills, portfolio and audience range honestly."],
            ["2. Sell or apply", "Publish a fixed-price service or apply to an open campaign."],
            ["3. Grow with reputation", "Deliver, earn points and build a verifiable track record."],
          ],
          principlesKicker: "Our principles",
          principlesTitle: "Sustainable growth, not shortcuts",
          principlesBody:
            "Follnexa deliberately does not offer artificial growth tools. The value is real human work.",
          doTitle: "What we build",
          dontTitle: "What we never build",
          dos: ["Content strategy and audits", "Design and video editing", "Campaigns and brand partnerships", "Audience analysis and reporting"],
          donts: ["Fake followers or likes", "Automated follow / unfollow", "Forced engagement exchanges", "Instagram password collection"],
          finalTitle: "Ready to take the first step?",
          finalBody: "Create an account, get 25 welcome points and start with a content audit.",
          finalCta: "Start free",
          finalSecondary: "Browse marketplace",
          escrow: "Escrow payment",
          delivered: "Delivered",
          released: "Released",
          verified: "Verified creator",
          growth: "Growth this month",
          orderTitle: "Content audit",
          orderSeller: "Nima Rad",
          reviewNote: "No invented testimonials. Only real completed orders can leave a review.",
        };

  return (
    <div className="min-h-dvh">
      <SiteHeader locale={locale} user={user} />
      <main id="main">
        <section className="relative overflow-hidden">
          <div className="pointer-events-none absolute -end-40 -top-40 h-[34rem] w-[34rem] rounded-full bg-jade-400/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-56 -start-32 h-[30rem] w-[30rem] rounded-full bg-sand-400/20 blur-3xl" />
          <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 pb-20 pt-16 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16 lg:px-8 lg:pb-28 lg:pt-24">
            <div className="animate-fade-up">
              <span className="inline-flex items-center gap-2 rounded-full border border-jade-600/20 bg-jade-50/80 px-3.5 py-1.5 text-xs font-bold text-jade-800 dark:border-jade-400/20 dark:bg-jade-400/10 dark:text-jade-200">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                {copy.heroBadge}
              </span>
              <h1 className="mt-6 max-w-2xl font-display text-4xl font-extrabold leading-[1.08] tracking-tight text-ink-950 sm:text-5xl lg:text-6xl dark:text-white">
                {copy.heroTitleA}
                <br />
                <span className="gradient-text">{copy.heroTitleB}</span>
              </h1>
              <p className="mt-6 max-w-xl text-base leading-8 text-ink-600 dark:text-ink-300 sm:text-lg">{copy.heroBody}</p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link href="/marketplace" className={buttonStyles({ size: "lg" })}>
                  {copy.primaryCta}
                  <Arrow className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link href="/creators" className={buttonStyles({ variant: "secondary", size: "lg" })}>
                  {copy.secondaryCta}
                </Link>
              </div>
              <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-xs font-semibold text-ink-500 dark:text-ink-400">
                <li className="inline-flex items-center gap-1.5"><ShieldCheck className="h-4 w-4 text-jade-600" aria-hidden="true" />{copy.trustA}</li>
                <li className="inline-flex items-center gap-1.5"><LockKeyhole className="h-4 w-4 text-jade-600" aria-hidden="true" />{copy.trustB}</li>
                <li className="inline-flex items-center gap-1.5"><Globe2 className="h-4 w-4 text-jade-600" aria-hidden="true" />{copy.trustC}</li>
              </ul>
            </div>

            <div className="relative mx-auto w-full max-w-md animate-fade-up [animation-delay:120ms]">
              <div className="absolute -inset-6 rounded-[2.5rem] bg-gradient-to-br from-jade-400/20 via-transparent to-sand-400/20 blur-2xl" />
              <Card className="relative overflow-hidden p-5 sm:p-6">
                <div className="mb-5 flex items-center justify-between">
                  <div>
                    <p className="text-[0.65rem] font-bold uppercase tracking-widest text-ink-400">FOLLNEXA · #{`ORD-2471`}</p>
                    <p className="mt-1 font-display text-lg font-extrabold text-ink-950 dark:text-white">{copy.orderTitle}</p>
                  </div>
                  <Badge tone="jade">{copy.escrow}</Badge>
                </div>
                <div className="flex items-center gap-3 rounded-2xl bg-ink-950/[0.03] p-3 dark:bg-white/[0.04]">
                  <Avatar name={copy.orderSeller} size="md" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-ink-900 dark:text-white">{copy.orderSeller}</p>
                    <div className="mt-0.5 flex items-center gap-2">
                      <Stars rating={5} count={12} />
                      <span className="text-[0.65rem] text-jade-700 dark:text-jade-300">● {copy.verified}</span>
                    </div>
                  </div>
                  <div className="text-end">
                    <p className="font-display text-sm font-extrabold text-ink-950 dark:text-white">900</p>
                    <p className="text-[0.6rem] text-ink-400">{t(locale, "common.pointsUnit")}</p>
                  </div>
                </div>
                <div className="mt-5 space-y-4">
                  {[
                    { label: copy.escrow, done: true },
                    { label: copy.delivered, done: true },
                    { label: copy.released, done: false },
                  ].map((step, index) => (
                    <div key={step.label} className="flex items-center gap-3">
                      <span
                        className={`flex h-7 w-7 items-center justify-center rounded-full text-[0.65rem] font-extrabold ${
                          step.done ? "bg-jade-600 text-white" : "border border-ink-200 text-ink-400 dark:border-white/15"
                        }`}
                      >
                        {step.done ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : index + 1}
                      </span>
                      <div className="flex-1">
                        <div className="flex items-center justify-between text-xs font-semibold">
                          <span className={step.done ? "text-ink-800 dark:text-ink-100" : "text-ink-400"}>{step.label}</span>
                          {step.done && <span className="text-[0.6rem] text-jade-700 dark:text-jade-300">OK</span>}
                        </div>
                        <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-ink-950/[0.06] dark:bg-white/10">
                          <div className={`h-full rounded-full ${step.done ? "w-full bg-jade-500" : "w-1/3 bg-sand-400"}`} />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-6 rounded-2xl border border-ink-950/[0.06] p-4 dark:border-white/[0.08]">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold text-ink-700 dark:text-ink-200">{copy.growth}</p>
                    <span className="inline-flex items-center gap-1 text-[0.65rem] font-bold text-jade-700 dark:text-jade-300">
                      <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" /> +38%
                    </span>
                  </div>
                  <div className="mt-3 flex h-16 items-end gap-1.5" aria-hidden="true">
                    {[28, 36, 30, 48, 44, 60, 54, 72, 66, 84, 78, 96].map((height, index) => (
                      <div
                        key={index}
                        className="flex-1 rounded-t-md bg-gradient-to-t from-jade-600/30 to-jade-500"
                        style={{ height: `${height}%` }}
                      />
                    ))}
                  </div>
                </div>
              </Card>
              <div className="absolute -bottom-5 -start-5 hidden rounded-2xl border border-white/60 bg-white/90 p-3 shadow-lift backdrop-blur sm:block dark:border-white/10 dark:bg-ink-900/90">
                <div className="flex items-center gap-2">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-jade-100 text-jade-700 dark:bg-jade-500/15 dark:text-jade-300">
                    <BadgeCheck className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-[0.65rem] font-extrabold text-ink-900 dark:text-white">{copy.verified}</p>
                    <p className="text-[0.6rem] text-ink-400">Nima Rad</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="border-y border-ink-950/[0.06] bg-white/50 dark:border-white/[0.06] dark:bg-white/[0.02]">
          <div className="mx-auto grid max-w-7xl grid-cols-2 gap-px px-4 sm:px-6 md:grid-cols-4 lg:px-8">
            {[
              { value: counts.services, label: copy.statServices, icon: Search },
              { value: counts.creators, label: copy.statCreators, icon: Users },
              { value: counts.completed, label: copy.statOrders, icon: BadgeCheck },
              { value: counts.campaigns, label: copy.statCampaigns, icon: Megaphone },
            ].map((stat) => (
              <div key={stat.label} className="flex items-center gap-3 px-2 py-6 sm:px-4">
                <stat.icon className="h-5 w-5 text-jade-600 dark:text-jade-400" aria-hidden="true" />
                <div>
                  <p className="font-display text-xl font-extrabold text-ink-950 dark:text-white">{formatNumber(stat.value, locale)}</p>
                  <p className="text-[0.65rem] font-semibold uppercase tracking-wide text-ink-400">{stat.label}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section id="categories" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-24">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-jade-700 dark:text-jade-300">{copy.categoriesKicker}</p>
            <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-ink-950 dark:text-white sm:text-4xl">{copy.categoriesTitle}</h2>
            <p className="mt-4 text-sm leading-7 text-ink-500 dark:text-ink-400">{copy.categoriesBody}</p>
          </div>
          <div className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {CATEGORY_ORDER.map((category) => {
              const Icon = CATEGORY_ICONS[category];
              return (
                <Link
                  key={category}
                  href={`/marketplace?category=${category}`}
                  className="focus-ring group rounded-2xl border border-ink-950/[0.06] bg-white/70 p-4 transition hover:-translate-y-0.5 hover:border-jade-500/30 hover:shadow-soft dark:border-white/[0.07] dark:bg-white/[0.03]"
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-jade-100 text-jade-700 transition group-hover:bg-jade-600 group-hover:text-white dark:bg-jade-500/10 dark:text-jade-300">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <p className="mt-3 text-sm font-bold text-ink-900 dark:text-white">{categoryLabel(locale, category)}</p>
                  <p className="mt-0.5 text-[0.65rem] text-ink-400">
                    {formatNumber(countMap.get(category) ?? 0, locale)} {locale === "fa" ? "خدمت" : "services"}
                  </p>
                </Link>
              );
            })}
          </div>
        </section>

        <section className="bg-white/60 py-20 dark:bg-white/[0.02] lg:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="max-w-2xl">
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-jade-700 dark:text-jade-300">{copy.featuredKicker}</p>
                <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-ink-950 dark:text-white">{copy.featuredTitle}</h2>
                <p className="mt-2 text-sm text-ink-500 dark:text-ink-400">{copy.featuredBody}</p>
              </div>
              <Link href="/marketplace" className={buttonStyles({ variant: "secondary", size: "sm" })}>
                {t(locale, "common.viewAll")} <Arrow className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {services.map((service) => (
                <ServiceCard key={service.id} locale={locale} service={service} />
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-24">
          <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:items-center">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-jade-700 dark:text-jade-300">{copy.creatorsKicker}</p>
              <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-ink-950 dark:text-white">{copy.creatorsTitle}</h2>
              <p className="mt-4 text-sm leading-7 text-ink-500 dark:text-ink-400">{copy.creatorsBody}</p>
              <Link href="/creators" className={buttonStyles({ variant: "secondary", className: "mt-6" })}>
                {copy.secondaryCta} <Arrow className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {creators.map((creator) => (
                <Card key={creator.userId} as="article" className="p-4 transition hover:shadow-lift">
                  <Link href={`/creators/${creator.userId}`} className="focus-ring flex items-start gap-3">
                    <Avatar name={creator.name} src={creator.avatarUrl} size="md" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <p className="truncate text-sm font-extrabold text-ink-950 dark:text-white">{creator.name}</p>
                        {creator.verified && <BadgeCheck className="h-4 w-4 shrink-0 text-jade-600 dark:text-jade-400" aria-label={copy.verified} />}
                      </div>
                      <p className="mt-0.5 line-clamp-2 text-xs leading-5 text-ink-500 dark:text-ink-400">{creator.headline}</p>
                      <div className="mt-2 flex items-center gap-2 text-[0.65rem] text-ink-400">
                        <Star className="h-3 w-3 fill-sand-400 text-sand-500" aria-hidden="true" />
                        <span>{creator.rating.toFixed(1)}</span>
                        <span>·</span>
                        <span>{formatNumber(creator.completedOrders, locale)} {locale === "fa" ? "سفارش" : "orders"}</span>
                      </div>
                    </div>
                  </Link>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {campaigns.length > 0 && (
          <section className="border-y border-ink-950/[0.06] bg-white/60 py-20 dark:border-white/[0.06] dark:bg-white/[0.02] lg:py-24">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="mb-8 max-w-2xl">
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-jade-700 dark:text-jade-300">{copy.campaignsKicker}</p>
                <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-ink-950 dark:text-white">{copy.campaignsTitle}</h2>
                <p className="mt-2 text-sm text-ink-500 dark:text-ink-400">{copy.campaignsBody}</p>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                {campaigns.map((campaign) => (
                  <CampaignCard key={campaign.id} locale={locale} campaign={campaign} />
                ))}
              </div>
            </div>
          </section>
        )}

        <section id="how" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-24">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-jade-700 dark:text-jade-300">{copy.howKicker}</p>
            <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-ink-950 dark:text-white sm:text-4xl">{copy.howTitle}</h2>
          </div>
          <div className="mt-10 grid gap-4 lg:grid-cols-2">
            {[
              { title: copy.forBusiness, icon: Wallet, steps: copy.businessSteps, tone: "jade" as const },
              { title: copy.forCreator, icon: Palette, steps: copy.creatorSteps, tone: "sand" as const },
            ].map((column) => (
              <Card key={column.title} className="p-6">
                <div className="mb-5 flex items-center gap-3">
                  <span className={`flex h-10 w-10 items-center justify-center rounded-2xl ${column.tone === "jade" ? "bg-jade-100 text-jade-700 dark:bg-jade-500/10 dark:text-jade-300" : "bg-sand-100 text-sand-700 dark:bg-sand-400/10 dark:text-sand-300"}`}>
                    <column.icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <h3 className="font-display text-lg font-extrabold text-ink-950 dark:text-white">{column.title}</h3>
                </div>
                <ol className="space-y-4">
                  {column.steps.map((step, index) => (
                    <li key={step[0]} className="flex gap-3">
                      <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-ink-950/[0.05] text-[0.65rem] font-extrabold text-ink-600 dark:bg-white/10 dark:text-ink-300">
                        {index + 1}
                      </span>
                      <div>
                        <p className="text-sm font-bold text-ink-900 dark:text-white">{(step[0] ?? "").replace(/^[۰-۹0-9]+\.\s*/, "")}</p>
                        <p className="mt-1 text-xs leading-6 text-ink-500 dark:text-ink-400">{step[1] ?? ""}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              </Card>
            ))}
          </div>
        </section>

        <section id="principles" className="bg-ink-950 py-20 text-white lg:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid gap-10 lg:grid-cols-[1fr_1.2fr] lg:items-center">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-sand-300">{copy.principlesKicker}</p>
                <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">{copy.principlesTitle}</h2>
                <p className="mt-4 max-w-lg text-sm leading-7 text-ink-300">{copy.principlesBody}</p>
                <div className="mt-6 flex flex-wrap gap-2 text-[0.65rem] font-bold uppercase tracking-wide text-ink-300">
                  <span className="rounded-full border border-white/10 px-3 py-1.5">Escrow</span>
                  <span className="rounded-full border border-white/10 px-3 py-1.5">RLS-ready schema</span>
                  <span className="rounded-full border border-white/10 px-3 py-1.5">Audit log</span>
                  <span className="rounded-full border border-white/10 px-3 py-1.5">Open source</span>
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-3xl border border-jade-400/20 bg-jade-400/5 p-5">
                  <div className="flex items-center gap-2 text-sm font-extrabold text-jade-200"><Check className="h-4 w-4" aria-hidden="true" />{copy.doTitle}</div>
                  <ul className="mt-4 space-y-3">
                    {copy.dos.map((item) => (
                      <li key={item} className="flex items-start gap-2 text-xs leading-5 text-ink-200"><Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-jade-400" aria-hidden="true" />{item}</li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-3xl border border-rose-400/20 bg-rose-400/5 p-5">
                  <div className="flex items-center gap-2 text-sm font-extrabold text-rose-200"><X className="h-4 w-4" aria-hidden="true" />{copy.dontTitle}</div>
                  <ul className="mt-4 space-y-3">
                    {copy.donts.map((item) => (
                      <li key={item} className="flex items-start gap-2 text-xs leading-5 text-ink-200"><X className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-400" aria-hidden="true" />{item}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-24">
          <Card className="relative overflow-hidden bg-gradient-to-br from-jade-950 to-ink-950 p-8 text-white sm:p-12">
            <div className="pointer-events-none absolute -end-16 -top-16 h-64 w-64 rounded-full bg-jade-400/20 blur-3xl" />
            <div className="relative flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
              <div className="max-w-2xl">
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-sand-300">FOLLNEXA · {t(locale, "app.tagline")}</p>
                <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">{copy.finalTitle}</h2>
                <p className="mt-3 text-sm leading-7 text-ink-300">{copy.finalBody}</p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Link href="/register" className={buttonStyles({ variant: "sand", size: "lg" })}>
                  {copy.finalCta} <Arrow className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link href="/marketplace" className={buttonStyles({ variant: "secondary", size: "lg", className: "border-white/20 bg-white/5 text-white hover:bg-white/10" })}>
                  {copy.finalSecondary}
                </Link>
              </div>
            </div>
          </Card>
          <p className="mt-4 text-center text-[0.68rem] text-ink-400">{copy.reviewNote}</p>
        </section>
      </main>
      <SiteFooter locale={locale} />
    </div>
  );
}

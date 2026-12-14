import type { DatabaseSync } from "node:sqlite";
import bcrypt from "bcryptjs";
import { nowIso, newId, transaction } from "./util";
import { applyPoints } from "./points";

const DEMO_PASSWORD = process.env.FOLLNEXA_DEMO_PASSWORD;
const ADMIN_PASSWORD = process.env.FOLLNEXA_ADMIN_PASSWORD;

function daysFromNow(days: number): string {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString();
}

function hoursAgo(hours: number): string {
  return new Date(Date.now() - hours * 3600_000).toISOString();
}

interface SeedUser {
  id: string;
  name: string;
  email: string;
  role: "member" | "creator" | "admin";
  city: string;
  bio: string;
  credit: number;
}

/**
 * Idempotent demo seed. It runs only when the database has no users, so it never
 * overwrites real data. Demo credentials are intentionally public and are only
 * appropriate for local/staging environments.
 */
export function seedDatabase(db: DatabaseSync): void {
  if (!DEMO_PASSWORD || !ADMIN_PASSWORD) {
    throw new Error(
      "FOLLNEXA_DEMO_PASSWORD and FOLLNEXA_ADMIN_PASSWORD must be set before seeding",
    );
  }
  const existing = db.prepare("SELECT COUNT(*) AS count FROM users").get() as { count: number };
  if (existing.count > 0) return;
  if (process.env.FOLLNEXA_SKIP_SEED === "true") return;

  const demoHash = bcrypt.hashSync(DEMO_PASSWORD, 10);
  const adminHash = bcrypt.hashSync(ADMIN_PASSWORD, 10);
  const createdAt = daysFromNow(-45);

  const users: SeedUser[] = [
    {
      id: newId(),
      name: "Farshad Parsa",
      email: "admin@follnexa.app",
      role: "admin",
      city: "Tehran",
      bio: "Founder of Follnexa. Building legitimate creator growth infrastructure.",
      credit: 500,
    },
    {
      id: newId(),
      name: "Sara Ahmadi",
      email: "sara@follnexa.app",
      role: "member",
      city: "Tehran",
      bio: "Founder of a small ceramics studio. Looking for content that sells without shouting.",
      credit: 5000,
    },
    {
      id: newId(),
      name: "Nima Rad",
      email: "nima@follnexa.app",
      role: "creator",
      city: "Shiraz",
      bio: "Video editor and content strategist. 8 years turning raw footage into stories people finish.",
      credit: 1500,
    },
    {
      id: newId(),
      name: "Mina Karimi",
      email: "mina@follnexa.app",
      role: "creator",
      city: "Isfahan",
      bio: "Brand designer focused on small businesses that deserve to look established.",
      credit: 1200,
    },
    {
      id: newId(),
      name: "Reza Nouri",
      email: "reza@follnexa.app",
      role: "creator",
      city: "Tabriz",
      bio: "Campaign strategist. I build measurable creator collaborations, not vanity metrics.",
      credit: 800,
    },
    {
      id: newId(),
      name: "Mahsa Tehrani",
      email: "mahsa@follnexa.app",
      role: "creator",
      city: "Mashhad",
      bio: "Persian copywriter and content editor. Clear writing, warm voice, zero filler.",
      credit: 300,
    },
  ];

  const byEmail = new Map(users.map((user) => [user.email, user]));
  const admin = byEmail.get("admin@follnexa.app")!;
  const sara = byEmail.get("sara@follnexa.app")!;
  const nima = byEmail.get("nima@follnexa.app")!;
  const mina = byEmail.get("mina@follnexa.app")!;
  const reza = byEmail.get("reza@follnexa.app")!;
  const mahsa = byEmail.get("mahsa@follnexa.app")!;

  const referralCodes: Record<string, string> = {
    [admin.id]: "PARSA2026",
    [sara.id]: "SARA2026",
    [nima.id]: "NIMA2026",
    [mina.id]: "MINA2026",
    [reza.id]: "REZA2026",
    [mahsa.id]: "MAHSA2026",
  };

  transaction(db, () => {
    for (const user of users) {
      const passwordHash = user.role === "admin" ? adminHash : demoHash;
      db.prepare(
        `INSERT INTO users
          (id, email, password_hash, name, role, status, email_verified_at, bio, city, points_balance, referral_code, referred_by, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, 'active', ?, ?, ?, 0, ?, ?, ?, ?)`,
      ).run(
        user.id,
        user.email,
        passwordHash,
        user.name,
        user.role,
        createdAt,
        user.bio,
        user.city,
        referralCodes[user.id]!,
        user.id === nima.id ? sara.id : null,
        createdAt,
        createdAt,
      );

      applyPoints(db, {
        userId: user.id,
        amount: 25,
        type: "signup_bonus",
        description: "Welcome bonus",
        idempotencyKey: `seed:signup:${user.id}`,
        createdBy: admin.id,
      });
      applyPoints(db, {
        userId: user.id,
        amount: user.credit,
        type: "admin_adjustment",
        description: "Demo account starting balance",
        idempotencyKey: `seed:credit:${user.id}`,
        createdBy: admin.id,
      });

      db.prepare(
        "INSERT INTO notification_preferences (user_id, orders, campaigns, marketing, account) VALUES (?, 1, 1, 0, 1)",
      ).run(user.id);
    }

    // A verified referral: Sara invited Nima.
    const referralId = newId();
    db.prepare(
      `INSERT INTO referrals
        (id, referrer_id, referred_id, code, status, reward_referrer, reward_referred, ip, created_at, rewarded_at)
       VALUES (?, ?, ?, 'SARA2026', 'rewarded', 50, 25, '203.0.113.10', ?, ?)`,
    ).run(referralId, sara.id, nima.id, createdAt, createdAt);
    applyPoints(db, {
      userId: sara.id,
      amount: 50,
      type: "referral_bonus",
      description: "Referral reward · Nima Rad",
      idempotencyKey: `seed:referral:${referralId}:referrer`,
      referenceType: "referral",
      referenceId: referralId,
      createdBy: admin.id,
    });
    applyPoints(db, {
      userId: nima.id,
      amount: 25,
      type: "referral_join",
      description: "Referral welcome reward",
      idempotencyKey: `seed:referral:${referralId}:referred`,
      referenceType: "referral",
      referenceId: referralId,
      createdBy: admin.id,
    });

    const profiles = [
      {
        user: nima,
        headline: "Short-form video that people actually finish",
        categories: ["video", "content-strategy"],
        followers: "10k-50k",
        engagement: 4.8,
        portfolio: [
          { title: "Ceramics studio launch reel", description: "3 reels, 41% average watch-through." },
          { title: "Founder story series", description: "6-part vertical series for a B2B SaaS." },
        ],
      },
      {
        user: mina,
        headline: "Quietly premium brand identities for small teams",
        categories: ["design", "partnership"],
        followers: "1k-10k",
        engagement: 3.2,
        portfolio: [
          { title: "Noghli café identity", description: "Logo, menu system and social kit." },
          { title: "Dastnevesht stationery", description: "Packaging and launch templates." },
        ],
      },
      {
        user: reza,
        headline: "Campaigns measured in customers, not impressions",
        categories: ["campaign", "analytics", "consulting"],
        followers: "10k-50k",
        engagement: 2.9,
        portfolio: [
          { title: "Spring creator collab", description: "12 creators, 3.4x return on spend." },
          { title: "Local café audience study", description: "Competitor and audience map for 3 neighborhoods." },
        ],
      },
      {
        user: mahsa,
        headline: "Persian copy that sounds like a person",
        categories: ["copywriting", "content-strategy"],
        followers: "<1k",
        engagement: 5.4,
        portfolio: [
          { title: "Caption system for a jewelry brand", description: "30 captions and a reusable voice guide." },
          { title: "Creator media kit", description: "Bilingual kit that booked 4 paid partnerships." },
        ],
      },
    ];

    for (const profile of profiles) {
      db.prepare(
        `INSERT INTO creator_profiles
          (user_id, headline, bio, categories, portfolio, followers_range, engagement_rate, verified, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ).run(
        profile.user.id,
        profile.headline,
        profile.user.bio,
        JSON.stringify(profile.categories),
        JSON.stringify(profile.portfolio),
        profile.followers,
        profile.engagement,
        profile.user.id === nima.id || profile.user.id === mina.id ? 1 : 0,
        createdAt,
        createdAt,
      );
    }

    const serviceRows = [
      {
        seller: nima,
        title: "30-Day Content Audit & Growth Plan",
        titleFa: "ممیزی ۳۰ روزه محتوا و برنامه رشد",
        description:
          "A written review of your last 30 days of content, what worked, what to stop, and a prioritized 30-day plan with hooks and formats. Delivered as a PDF plus a 30-minute walkthrough.",
        descriptionFa:
          "بررسی مکتوب محتوای ۳۰ روز گذشته، آنچه کار کرده، آنچه باید متوقف شود و یک برنامه اولویت‌دار ۳۰ روزه با قلاب‌ها و فرمت‌ها. تحویل به‌صورت PDF و جلسه ۳۰ دقیقه‌ای.",
        category: "content-strategy",
        price: 900,
        days: 5,
        color: "#0B6E5B",
      },
      {
        seller: nima,
        title: "Short-Form Video Editing (Reels & Shorts)",
        titleFa: "تدوین ویدیوی کوتاه (ریلز و شورتس)",
        description:
          "Editing for three short-form videos: pacing, subtitles, sound cleanup, hook refinement and two rounds of revisions. You send footage; I return publish-ready vertical files.",
        descriptionFa:
          "تدوین سه ویدیوی کوتاه: ریتم، زیرنویس، پاک‌سازی صدا، اصلاح قلاب و دو دور بازبینی. شما فایل خام می‌فرستید؛ فایل عمودی آماده انتشار تحویل می‌گیرید.",
        category: "video",
        price: 1200,
        days: 3,
        color: "#1D4ED8",
      },
      {
        seller: mina,
        title: "Brand Identity Mini Kit",
        titleFa: "کیت کوچک هویت برند",
        description:
          "A focused identity package for small businesses: primary logo, color system, type pairing, and a two-page usage guide. Includes two concept directions and two revision rounds.",
        descriptionFa:
          "بسته هویت متمرکز برای کسب‌وکارهای کوچک: لوگوی اصلی، سیستم رنگ، جفت‌فونت و راهنمای دو صفحه‌ای. شامل دو مسیر مفهومی و دو دور بازبینی.",
        category: "design",
        price: 1500,
        days: 7,
        color: "#9A3412",
      },
      {
        seller: mina,
        title: "Instagram Carousel Design Pack",
        titleFa: "بسته طراحی کاروسل اینستاگرام",
        description:
          "Five cohesive carousel slides designed from your copy, with editable source files and export presets for feed and stories.",
        descriptionFa:
          "پنج اسلاید کاروسل منسجم بر اساس متن شما، همراه فایل منبع قابل ویرایش و تنظیمات خروجی فید و استوری.",
        category: "design",
        price: 600,
        days: 2,
        color: "#BE185D",
      },
      {
        seller: reza,
        title: "Campaign Strategy Sprint",
        titleFa: "اسپرینت استراتژی کمپین",
        description:
          "A one-week sprint that turns a business goal into a creator campaign: audience, offer, creator mix, budget split, timeline and measurement plan.",
        descriptionFa:
          "اسپرینت یک‌هفته‌ای که هدف کسب‌وکار را به کمپین کریتور تبدیل می‌کند: مخاطب، پیشنهاد، ترکیب کریتورها، تقسیم بودجه، زمان‌بندی و برنامه سنجش.",
        category: "campaign",
        price: 1800,
        days: 6,
        color: "#6D28D9",
      },
      {
        seller: reza,
        title: "Audience & Competitor Analysis",
        titleFa: "تحلیل مخاطب و رقبا",
        description:
          "A practical report on your audience, five competitors and content gaps, with a prioritized opportunity list and suggested posting cadence.",
        descriptionFa:
          "گزارش کاربردی درباره مخاطب، پنج رقیب و شکاف‌های محتوایی، همراه فهرست اولویت‌دار فرصت‌ها و ریتم پیشنهادی انتشار.",
        category: "analytics",
        price: 700,
        days: 4,
        color: "#0369A1",
      },
      {
        seller: mahsa,
        title: "Persian Caption & Copy Pack",
        titleFa: "بسته کپشن و متن فارسی",
        description:
          "Ten Persian captions in your brand voice: five educational, three story-led and two promotional. Includes hooks, CTAs and a short voice guide.",
        descriptionFa:
          "ده کپشن فارسی با لحن برند شما: پنج آموزشی، سه روایی و دو تبلیغاتی. همراه قلاب‌ها، دعوت به اقدام و راهنمای کوتاه لحن.",
        category: "copywriting",
        price: 350,
        days: 2,
        color: "#B45309",
      },
      {
        seller: mahsa,
        title: "Creator Media Kit",
        titleFa: "مدیا کیت کریتور",
        description:
          "A bilingual media kit that makes paid partnerships easier: audience snapshot, formats, past results, rates and a clear contact page.",
        descriptionFa:
          "مدیا کیت دوزبانه برای همکاری‌های پولی آسان‌تر: نمای مخاطب، فرمت‌ها، نتایج گذشته، نرخ‌ها و صفحه تماس مشخص.",
        category: "copywriting",
        price: 450,
        days: 3,
        color: "#166534",
      },
      {
        seller: nima,
        title: "Launch Consultation · 60 Minutes",
        titleFa: "مشاوره راه‌اندازی · ۶۰ دقیقه",
        description:
          "A focused call to pressure-test your launch: positioning, content sequence, production capacity and the three decisions that matter most.",
        descriptionFa:
          "یک جلسه متمرکز برای آزمون راه‌اندازی: جایگاه‌یابی، توالی محتوا، ظرفیت تولید و سه تصمیم مهم.",
        category: "consulting",
        price: 500,
        days: 1,
        color: "#0F766E",
      },
      {
        seller: mina,
        title: "Partnership Outreach Kit",
        titleFa: "کیت ارتباط با شرکای تجاری",
        description:
          "A tailored outreach package: one-page collaboration proposal, email sequence and visual one-pager for brand partnerships.",
        descriptionFa:
          "بسته اختصاصی ارتباط با برند: پیشنهاد همکاری یک‌صفحه‌ای، توالی ایمیل و یک‌پیجر تصویری.",
        category: "partnership",
        price: 800,
        days: 4,
        color: "#7C2D12",
      },
    ];

    const serviceIds: string[] = [];
    for (const row of serviceRows) {
      const id = newId();
      serviceIds.push(id);
      db.prepare(
        `INSERT INTO services
          (id, seller_id, title, title_fa, description, description_fa, category, price_points, delivery_days, status, cover_color, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?, ?, ?)`,
      ).run(
        id,
        row.seller.id,
        row.title,
        row.titleFa,
        row.description,
        row.descriptionFa,
        row.category,
        row.price,
        row.days,
        row.color,
        hoursAgo(24 * 20),
        hoursAgo(2),
      );
    }

    const makeCompletedOrder = (serviceIndex: number, buyer: SeedUser, seller: SeedUser, rating: number, review: string) => {
      const serviceId = serviceIds[serviceIndex]!;
      const price = serviceRows[serviceIndex]!.price;
      const fee = Math.round(price * 0.1);
      const earnings = price - fee;
      const orderId = newId();
      const created = hoursAgo(24 * 9);
      const completed = hoursAgo(24 * 7);
      db.prepare(
        `INSERT INTO orders
          (id, service_id, buyer_id, seller_id, status, price_points, fee_points, seller_earnings, brief, deadline, created_at, updated_at, completed_at)
         VALUES (?, ?, ?, ?, 'completed', ?, ?, ?, ?, ?, ?, ?, ?)`,
      ).run(
        orderId,
        serviceId,
        buyer.id,
        seller.id,
        price,
        fee,
        earnings,
        "Seeded demonstration project: audit the last month and propose a focused plan for the next campaign.",
        daysFromNow(-2),
        created,
        completed,
        completed,
      );
      db.prepare(
        `INSERT INTO order_events (id, order_id, actor_id, from_status, to_status, note, created_at)
         VALUES (?, ?, ?, 'pending', 'in_progress', 'Seller accepted the brief.', ?)`,
      ).run(newId(), orderId, seller.id, hoursAgo(24 * 8.5));
      db.prepare(
        `INSERT INTO order_events (id, order_id, actor_id, from_status, to_status, note, created_at)
         VALUES (?, ?, ?, 'in_progress', 'delivered', 'Final files delivered.', ?)`,
      ).run(newId(), orderId, seller.id, hoursAgo(24 * 7.5));
      db.prepare(
        `INSERT INTO order_events (id, order_id, actor_id, from_status, to_status, note, created_at)
         VALUES (?, ?, ?, 'delivered', 'completed', 'Buyer approved and released payment.', ?)`,
      ).run(newId(), orderId, buyer.id, completed);

      applyPoints(db, {
        userId: buyer.id,
        amount: -price,
        type: "order_spend",
        description: `Order payment · ${serviceRows[serviceIndex]!.title}`,
        idempotencyKey: `seed:order:${orderId}:spend`,
        referenceType: "order",
        referenceId: orderId,
        createdBy: buyer.id,
      });
      applyPoints(db, {
        userId: seller.id,
        amount: earnings,
        type: "order_earning",
        description: `Order earnings · ${serviceRows[serviceIndex]!.title}`,
        idempotencyKey: `seed:order:${orderId}:earning`,
        referenceType: "order",
        referenceId: orderId,
        createdBy: buyer.id,
      });
      db.prepare(
        `INSERT INTO reviews (id, order_id, author_id, rating, comment, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
      ).run(newId(), orderId, buyer.id, rating, review, completed);
      db.prepare(
        `INSERT INTO notifications (id, user_id, type, title, body, href, created_at)
         VALUES (?, ?, 'order', 'Order completed', 'Your order was completed. Tell others how it went.', ?, ?)`,
      ).run(newId(), buyer.id, `/orders/${orderId}`, completed);
    };

    makeCompletedOrder(0, sara, nima, 5, "Nima found the one thing that was holding our content back. Clear, kind and unusually specific.");
    makeCompletedOrder(1, sara, nima, 5, "Fast turnaround, thoughtful edits and captions that actually sound like us.");
    makeCompletedOrder(3, sara, mina, 4, "Beautiful carousel system. One small delay, but the quality was worth it.");

    const campaignRows = [
      {
        brand: admin,
        title: "Neighborhood Coffee Week",
        description:
          "We are inviting eight local coffee shops to a week-long collaboration. Creators will produce one honest visit story and one practical guide. We care about real foot traffic, not inflated reach.",
        category: "campaign",
        budget: 5000,
        status: "open",
        requirements: "Based in Tehran, 3k+ engaged followers, one visit during the campaign week.",
      },
      {
        brand: sara,
        title: "Ceramics Studio Spring Launch",
        description:
          "A small-batch ceramics collection needs a warm launch: three reels, one carousel and a newsletter story. We will share product samples with selected creators.",
        category: "video",
        budget: 3000,
        status: "open",
        requirements: "Portfolio with lifestyle or product storytelling. Persian or bilingual captions.",
      },
      {
        brand: reza,
        title: "Local Fitness App Creator Sprint",
        description:
          "A four-week creator sprint for a fitness app: honest trial content, weekly check-ins and a final performance report. No guaranteed-download scripts.",
        category: "analytics",
        budget: 2500,
        status: "in_progress",
        requirements: "Fitness or habit content, 5k+ followers, comfortable sharing real progress.",
      },
    ];

    const campaignIds: string[] = [];
    for (const campaign of campaignRows) {
      const id = newId();
      campaignIds.push(id);
      db.prepare(
        `INSERT INTO campaigns
          (id, brand_id, title, description, category, budget_points, status, deadline, requirements, escrow_points, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ).run(
        id,
        campaign.brand.id,
        campaign.title,
        campaign.description,
        campaign.category,
        campaign.budget,
        campaign.status,
        daysFromNow(21),
        campaign.requirements,
        campaign.status === "in_progress" ? campaign.budget : 0,
        hoursAgo(24 * 12),
        hoursAgo(4),
      );
    }

    db.prepare(
      `INSERT INTO campaign_applications (id, campaign_id, creator_id, message, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, 'pending', ?, ?)`,
    ).run(
      newId(),
      campaignIds[0]!,
      mina.id,
      "I live in the neighborhood and have a design-led audience that values local shops. I would visit three cafés and build a saveable guide.",
      hoursAgo(20),
      hoursAgo(20),
    );
    db.prepare(
      `INSERT INTO campaign_applications (id, campaign_id, creator_id, message, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, 'accepted', ?, ?)`,
    ).run(
      newId(),
      campaignIds[1]!,
      nima.id,
      "I can deliver the three reels and a carousel in the timeline. My portfolio already has two product launch stories with strong watch-through.",
      hoursAgo(30),
      hoursAgo(26),
    );
    db.prepare(
      `INSERT INTO campaign_updates (id, campaign_id, author_id, note, progress, created_at)
       VALUES (?, ?, ?, ?, 35, ?)`,
    ).run(
      newId(),
      campaignIds[2]!,
      reza.id,
      "Kickoff complete. Three creators onboarded; first trial content is scheduled for this week.",
      hoursAgo(5),
    );

    const contentRows = [
      {
        user: sara,
        title: "Why our glaze takes 11 days",
        body: "A short story about patience, the kiln and the one batch we almost lost. Hook: Most people think pottery is slow. It is not slow enough.",
        hashtags: "#ceramics #handmade #tehran #process",
        status: "scheduled",
        scheduled: daysFromNow(2),
      },
      {
        user: sara,
        title: "Three questions before commissioning a custom mug",
        body: "Helpful buying guide. Cover size, use case, care and timeline. End with an invitation to message for a studio visit.",
        hashtags: "#customgift #pottery #smallbusiness",
        status: "draft",
        scheduled: null,
      },
      {
        user: nima,
        title: "The edit that saved a launch",
        body: "Case study: removed 14 seconds of setup, opened on the result, watch-through doubled. Show before/after timeline.",
        hashtags: "#videoediting #reels #contentstrategy",
        status: "draft",
        scheduled: null,
      },
    ];
    for (const item of contentRows) {
      db.prepare(
        `INSERT INTO content_items (id, user_id, title, body, hashtags, status, scheduled_for, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ).run(
        newId(),
        item.user.id,
        item.title,
        item.body,
        item.hashtags,
        item.status,
        item.scheduled,
        hoursAgo(30),
        hoursAgo(6),
      );
    }

    const notifications = [
      {
        user: sara,
        type: "order",
        title: "Order delivered",
        body: "Nima delivered the content audit. Review it and release payment when you are ready.",
        href: "/orders",
        read: null,
      },
      {
        user: sara,
        type: "campaign",
        title: "New campaign matches your studio",
        body: "Neighborhood Coffee Week is accepting creator applications.",
        href: "/campaigns",
        read: null,
      },
      {
        user: admin,
        type: "account",
        title: "Referral needs review",
        body: "A shared-IP referral is waiting for manual approval.",
        href: "/admin/referrals",
        read: null,
      },
    ];
    for (const notification of notifications) {
      db.prepare(
        `INSERT INTO notifications (id, user_id, type, title, body, href, read_at, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      ).run(
        newId(),
        notification.user.id,
        notification.type,
        notification.title,
        notification.body,
        notification.href,
        notification.read,
        hoursAgo(3),
      );
    }

    const settings: Record<string, string> = {
      platform_name: "Follnexa",
      support_email: "support@follnexa.app",
      platform_fee_percent: "10",
      signup_bonus: "25",
      referral_referrer_reward: "50",
      referral_referred_reward: "25",
      min_order_points: "50",
      maintenance_mode: "false",
      registration_open: "true",
      announcement_en: "Follnexa is open for creators and small businesses.",
      announcement_fa: "فالنکسا برای کریتورها و کسب‌وکارهای کوچک باز است.",
    };
    for (const [key, value] of Object.entries(settings)) {
      db.prepare("INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?)").run(key, value, createdAt);
    }

    for (const action of [
      ["seed.demo.created", "system"],
      ["admin.settings.initialized", "settings"],
      ["campaign.review.pending", "campaign"],
    ] as const) {
      db.prepare(
        `INSERT INTO audit_logs (id, actor_id, action, entity, entity_id, metadata, ip, created_at)
         VALUES (?, ?, ?, ?, NULL, ?, '127.0.0.1', ?)`,
      ).run(newId(), admin.id, action[0], action[1], JSON.stringify({ seeded: true }), createdAt);
    }
  });
}

export const SEED_USER_EMAILS = [
  { role: "Admin", email: "admin@follnexa.app" },
  { role: "Member", email: "sara@follnexa.app" },
  { role: "Creator", email: "nima@follnexa.app" },
];

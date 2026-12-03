import type { Locale } from "./types";
import type { IdeasInput } from "./validation";

export interface ContentIdea {
  title: string;
  hook: string;
  format: string;
  outline: string[];
  cta: string;
  hashtags: string[];
}

interface Template {
  format: { en: string; fa: string };
  title: (niche: string, audience: string, locale: Locale) => string;
  hook: (audience: string, locale: Locale) => string;
  outline: (niche: string, audience: string, locale: Locale) => string[];
}

const templates: Template[] = [
  {
    format: { en: "Carousel · 7 slides", fa: "کاروسل · ۷ اسلاید" },
    title: (n, a, l) =>
      l === "fa" ? `۷ اشتباه رایج ${a} در ${n}` : `7 mistakes ${a} make with ${n}`,
    hook: (a, l) =>
      l === "fa"
        ? `اگر ${a} هستی، این یک اشتباه را احتمالاً امروز هم تکرار می‌کنی.`
        : `If you're ${a}, you probably repeated this mistake today.`,
    outline: (_n, _a, l) =>
      l === "fa"
        ? ["قلاب: هزینهٔ اشتباه را نشان بده", "اشتباه ۱ تا ۳ با مثال", "اشتباه ۴ تا ۶ با راه‌حل", "چک‌لیست اصلاح", "دعوت به ذخیره"]
        : ["Hook: show the cost of the mistake", "Mistakes 1–3 with examples", "Mistakes 4–6 with fixes", "A one-page checklist", "Save-worthy closing slide"],
  },
  {
    format: { en: "Reel · 30s", fa: "ریلز · ۳۰ ثانیه" },
    title: (n, a, l) =>
      l === "fa" ? `پشت صحنهٔ یک پروژهٔ ${n} برای ${a}` : `Behind the scenes of a ${n} project for ${a}`,
    hook: (_a, l) => (l === "fa" ? "این ۳۰ ثانیه را ببین، بعد تصمیم بگیر." : "Watch these 30 seconds before you decide."),
    outline: (_n, _a, l) =>
      l === "fa"
        ? ["۰–۳ ثانیه: نتیجهٔ نهایی", "۳–۱۲ ثانیه: فرایند واقعی", "۱۲–۲۲ ثانیه: یک تصمیم کلیدی", "۲۲–۳۰ ثانیه: پیشنهاد"]
        : ["0–3s: the finished result", "3–12s: the real process", "12–22s: one key decision", "22–30s: the offer"],
  },
  {
    format: { en: "Tutorial · 5 min read", fa: "آموزش · ۵ دقیقه مطالعه" },
    title: (n, _a, l) => (l === "fa" ? `${n} از صفر: راهنمای عملی ۵ دقیقه‌ای` : `${n} from zero: a practical 5-minute guide`),
    hook: (_a, l) => (l === "fa" ? "بدون تئوری؛ فقط کاری که همین امروز می‌توانی انجام دهی." : "No theory. Just what you can do today."),
    outline: (_n, _a, l) =>
      l === "fa"
        ? ["تعریف مسئله در یک جمله", "سه ابزار ضروری", "گام‌به‌گام اجرا", "اشتباه‌های پرهزینه", "قالب آماده"]
        : ["Define the problem in one sentence", "Three essential tools", "Step-by-step execution", "Costly mistakes", "A reusable template"],
  },
  {
    format: { en: "Case study · carousel", fa: "مطالعهٔ موردی · کاروسل" },
    title: (n, a, l) =>
      l === "fa" ? `چطور ${a} با ${n} نتیجه گرفت؟` : `How ${a} got results with ${n}`,
    hook: (_a, l) => (l === "fa" ? "اعداد واقعی، بدون بزرگ‌نمایی." : "Real numbers, no exaggeration."),
    outline: (n, _a, l) =>
      l === "fa"
        ? ["وضعیت قبل", "کاری که انجام شد", `نتیجهٔ ${n}`, "چه چیزی قابل تکرار است", "قدم بعدی"]
        : ["Before", "What was done", `The ${n} result`, "What is repeatable", "Next step"],
  },
  {
    format: { en: "Poll · story", fa: "نظرسنجی · استوری" },
    title: (_n, a, l) => (l === "fa" ? `یک سؤال ساده از ${a}` : `One simple question for ${a}`),
    hook: (_a, l) => (l === "fa" ? "جوابت را بده؛ ویدیوی بعدی را با آن می‌سازم." : "Answer this; I'll build the next video around it."),
    outline: (_n, _a, l) =>
      l === "fa"
        ? ["سؤال دوگزینه‌ای", "شرح کوتاه گزینه‌ها", "پاسخ رایج", "دعوت به رأی‌دادن"]
        : ["A binary question", "A short explanation of each option", "The most common answer", "Invite the vote"],
  },
  {
    format: { en: "Checklist · post", fa: "چک‌لیست · پست" },
    title: (_n, a, l) => (l === "fa" ? `چک‌لیست آماده برای ${a}` : `A ready-to-use checklist for ${a}`),
    hook: (_a, l) => (l === "fa" ? "این را ذخیره کن؛ دفعهٔ بعد ۲۰ دقیقه وقتت را نجات می‌دهد." : "Save this; it will save you 20 minutes next time."),
    outline: (_n, _a, l) =>
      l === "fa"
        ? ["چرا چک‌لیست", "۷ مورد ضروری", "اشتباه رایج در استفاده", "نسخهٔ قابل دانلود", "دعوت به ذخیره"]
        : ["Why a checklist", "7 essential items", "The common usage mistake", "Downloadable version", "Save the post"],
  },
  {
    format: { en: "Myth vs fact · carousel", fa: "باور غلط در برابر واقعیت · کاروسل" },
    title: (n, _a, l) => (l === "fa" ? `سه باور غلط دربارهٔ ${n}` : `Three myths about ${n}`),
    hook: (_a, l) => (l === "fa" ? "باور دوم بیشتر از همه ضرر می‌زند." : "The second one does the most damage."),
    outline: (_n, _a, l) =>
      l === "fa"
        ? ["باور غلط ۱ + واقعیت", "باور غلط ۲ + مثال", "باور غلط ۳ + راه‌حل", "جمع‌بندی", "دعوت به اشتراک"]
        : ["Myth 1 + fact", "Myth 2 + example", "Myth 3 + fix", "Summary", "Share prompt"],
  },
  {
    format: { en: "Q&A · live clip", fa: "پرسش و پاسخ · کلیپ زنده" },
    title: (_n, a, l) => (l === "fa" ? `پرپرسش‌ترین سؤال ${a}` : `The question ${a} ask most`),
    hook: (_a, l) => (l === "fa" ? "جواب کوتاه است، اما جزئیات مهم‌اند." : "The short answer is easy. The details matter."),
    outline: (_n, _a, l) =>
      l === "fa"
        ? ["سؤال را عیناً بخوان", "جواب ۳۰ ثانیه‌ای", "یک مثال واقعی", "استثناها", "دعوت به پرسش بعدی"]
        : ["Read the question verbatim", "A 30-second answer", "One real example", "The exceptions", "Ask the next question"],
  },
];

const goalCta: Record<IdeasInput["goal"], { en: string; fa: string }> = {
  reach: { en: "Ask viewers to share it with one person who needs it.", fa: "از مخاطب بخواه آن را با یک نفر که به آن نیاز دارد به اشتراک بگذارد." },
  engagement: { en: "End with a specific question, not a generic 'thoughts?'.", fa: "با یک سؤال مشخص تمام کن، نه «نظرت چیه؟» کلی." },
  leads: { en: "Offer a free audit template in exchange for a DM keyword.", fa: "یک قالب ممیزی رایگان در ازای کلمهٔ کلیدی در دایرکت پیشنهاد بده." },
  sales: { en: "Show the outcome first, then the service and a clear next step.", fa: "اول نتیجه را نشان بده، بعد خدمت و قدم بعدی مشخص." },
  authority: { en: "Publish one original insight with a source or real example.", fa: "یک بینش اصیل همراه با منبع یا مثال واقعی منتشر کن." },
};

function hash(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function tagify(input: string): string[] {
  return input
    .toLowerCase()
    .split(/[^a-z0-9\u0600-\u06FF]+/u)
    .filter((part) => part.length > 2)
    .slice(0, 3)
    .map((part) => `#${part}`);
}

export function generateContentIdeas(input: IdeasInput): ContentIdea[] {
  const seed = hash(`${input.niche}|${input.audience}|${input.goal}|${input.platform}|${input.tone}`);
  const platformTags = [`#${input.platform}`, `#${input.goal}`, `#${input.niche.replace(/\s+/g, "")}`];
  return Array.from({ length: 6 }, (_, index) => {
    const template = templates[(seed + index) % templates.length]!;
    const hashtags = [...new Set([...tagify(input.niche), ...tagify(input.audience).slice(0, 2), ...platformTags])]
      .filter(Boolean)
      .slice(0, 6);
    return {
      title: template.title(input.niche, input.audience, input.locale),
      hook: template.hook(input.audience, input.locale),
      format: template.format[input.locale],
      outline: template.outline(input.niche, input.audience, input.locale),
      cta: goalCta[input.goal][input.locale],
      hashtags,
    };
  });
}

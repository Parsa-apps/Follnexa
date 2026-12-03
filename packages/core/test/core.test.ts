import { describe, expect, it } from "vitest";
import { splitOrderPrice, formatPoints, pointsAfter } from "../src/points";
import { transitionOrder, isOpenOrder } from "../src/orders";
import { evaluateReferral, generateReferralCode, isValidReferralCode } from "../src/referrals";
import { generateContentIdeas } from "../src/content-ideas";
import { registerSchema, serviceSchema } from "../src/validation";

describe("points", () => {
  it("splits an order price into platform fee and seller earnings", () => {
    expect(splitOrderPrice(1000)).toEqual({ feePoints: 100, sellerEarnings: 900 });
    expect(splitOrderPrice(155)).toEqual({ feePoints: 16, sellerEarnings: 139 });
  });

  it("keeps the ledger arithmetic safe", () => {
    expect(pointsAfter(100, -40)).toBe(60);
    expect(() => pointsAfter(Number.MAX_SAFE_INTEGER, 2)).toThrow("points_overflow");
  });

  it("formats Persian and English numerals", () => {
    expect(formatPoints(1250, "en")).toBe("1,250");
    expect(formatPoints(1250, "fa")).toContain("۱");
  });
});

describe("order state machine", () => {
  const order = { buyerId: "buyer", sellerId: "seller", status: "pending" as const };

  it("allows the seller to accept a pending order", () => {
    expect(transitionOrder(order, "accept", { id: "seller", role: "creator" })).toMatchObject({
      ok: true,
      next: "in_progress",
    });
  });

  it("refuses the buyer accepting their own order", () => {
    expect(transitionOrder(order, "accept", { id: "buyer", role: "member" }).ok).toBe(false);
  });

  it("refunds a cancelled pending order and releases a completed one", () => {
    expect(transitionOrder(order, "cancel", { id: "buyer", role: "member" })).toMatchObject({
      ok: true,
      effect: "refund",
    });
    expect(
      transitionOrder(
        { ...order, status: "delivered" },
        "complete",
        { id: "buyer", role: "member" },
      ),
    ).toMatchObject({ ok: true, effect: "release" });
  });

  it("prevents double completion", () => {
    expect(
      transitionOrder(
        { ...order, status: "completed" },
        "complete",
        { id: "buyer", role: "member" },
      ).ok,
    ).toBe(false);
  });

  it("lets an admin resolve a dispute", () => {
    expect(
      transitionOrder(
        { ...order, status: "disputed" },
        "release",
        { id: "admin", role: "admin" },
      ),
    ).toMatchObject({ ok: true, effect: "release" });
  });

  it("recognizes open states", () => {
    expect(isOpenOrder("delivered")).toBe(true);
    expect(isOpenOrder("completed")).toBe(false);
  });
});

describe("referrals", () => {
  it("generates readable, valid codes", () => {
    const code = generateReferralCode(() => 0.42);
    expect(code).toHaveLength(8);
    expect(isValidReferralCode(code)).toBe(true);
  });

  it("rejects self-referral", () => {
    expect(
      evaluateReferral({
        referrerId: "u1",
        referredId: "u1",
        referrerEmailVerified: true,
        referredEmailVerified: true,
        alreadyReferred: false,
        sameIp: false,
        referrerStatus: "active",
      }).status,
    ).toBe("reject");
  });

  it("flags shared-IP referrals for review", () => {
    expect(
      evaluateReferral({
        referrerId: "u1",
        referredId: "u2",
        referrerEmailVerified: true,
        referredEmailVerified: true,
        alreadyReferred: false,
        sameIp: true,
        referrerStatus: "active",
      }),
    ).toMatchObject({ status: "flagged", reason: "shared_ip" });
  });

  it("rewards a clean verified referral", () => {
    expect(
      evaluateReferral({
        referrerId: "u1",
        referredId: "u2",
        referrerEmailVerified: true,
        referredEmailVerified: true,
        alreadyReferred: false,
        sameIp: false,
        referrerStatus: "active",
      }),
    ).toMatchObject({ status: "reward", rewards: { referrer: 50, referred: 25 } });
  });
});

describe("content ideas", () => {
  it("returns six complete bilingual ideas", () => {
    const ideas = generateContentIdeas({
      niche: "handmade jewelry",
      audience: "small business owners",
      goal: "leads",
      platform: "instagram",
      tone: "friendly",
      locale: "en",
    });
    expect(ideas).toHaveLength(6);
    for (const idea of ideas) {
      expect(idea.title.length).toBeGreaterThan(3);
      expect(idea.outline.length).toBeGreaterThan(3);
      expect(idea.cta.length).toBeGreaterThan(10);
    }
  });
});

describe("validation", () => {
  it("rejects weak passwords", () => {
    expect(
      registerSchema.safeParse({ name: "Sara", email: "sara@example.com", password: "short" }).success,
    ).toBe(false);
  });

  it("rejects out-of-range service prices", () => {
    const base = {
      title: "Content audit",
      titleFa: "ممیزی محتوا",
      description: "A thorough audit of your last 30 days of content with a written plan.",
      descriptionFa: "بررسی کامل محتوای ۳۰ روز گذشته همراه با برنامهٔ مکتوب.",
      category: "content-strategy",
      deliveryDays: 3,
      coverColor: "#0FA37F",
    };
    expect(serviceSchema.safeParse({ ...base, pricePoints: 10 }).success).toBe(false);
    expect(serviceSchema.safeParse({ ...base, pricePoints: 500 }).success).toBe(true);
  });
});

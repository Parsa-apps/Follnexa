export const MIN_SERVICE_PRICE = 50;
export const MAX_SERVICE_PRICE = 50_000;
export const MAX_ADMIN_ADJUSTMENT = 100_000;
export const SIGNUP_BONUS = 25;
export const REFERRAL_REFERRER_REWARD = 50;
export const REFERRAL_REFERRED_REWARD = 25;

export function platformFeePercent(): number {
  return 10;
}

export function splitOrderPrice(pricePoints: number, feePercent = platformFeePercent()): {
  feePoints: number;
  sellerEarnings: number;
} {
  const price = Math.trunc(pricePoints);
  if (!Number.isFinite(price) || price < 0) throw new Error("invalid_price");
  const feePoints = Math.round((price * feePercent) / 100);
  return { feePoints, sellerEarnings: price - feePoints };
}

export function isValidPointAmount(amount: number, max = MAX_ADMIN_ADJUSTMENT): boolean {
  return Number.isInteger(amount) && amount !== 0 && Math.abs(amount) <= max;
}

export function pointsAfter(balance: number, amount: number): number {
  const next = balance + amount;
  if (!Number.isSafeInteger(next)) throw new Error("points_overflow");
  return next;
}

export function assertNonNegativeBalance(balance: number): void {
  if (balance < 0) throw new Error("insufficient_points");
}

export function formatPoints(amount: number, locale: "fa" | "en"): string {
  return new Intl.NumberFormat(locale === "fa" ? "fa-IR" : "en-US").format(amount);
}

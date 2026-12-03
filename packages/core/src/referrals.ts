import { REFERRAL_REFERRED_REWARD, REFERRAL_REFERRER_REWARD } from "./points";

const REFERRAL_RE = /^[A-Z0-9]{6,12}$/;

export function normalizeReferralCode(input: string): string {
  return input.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
}

export function isValidReferralCode(input: string): boolean {
  return REFERRAL_RE.test(normalizeReferralCode(input));
}

export function generateReferralCode(random: () => number = Math.random): string {
  // Avoid ambiguous characters (0/O, 1/I) for readable invite codes.
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 8; i += 1) {
    code += alphabet[Math.floor(random() * alphabet.length)] ?? "A";
  }
  return code;
}

export function referralRewards(): { referrer: number; referred: number } {
  return { referrer: REFERRAL_REFERRER_REWARD, referred: REFERRAL_REFERRED_REWARD };
}

export interface ReferralEligibilityInput {
  referrerId: string;
  referredId: string;
  referrerEmailVerified: boolean;
  referredEmailVerified: boolean;
  alreadyReferred: boolean;
  sameIp: boolean;
  referrerStatus: string;
}

export type ReferralDecision =
  | { status: "reward"; rewards: { referrer: number; referred: number } }
  | { status: "flagged"; reason: string }
  | { status: "reject"; reason: string };

/**
 * Referral rewards are only released after the invited account verifies its email.
 * Self-referrals and duplicate referrals are rejected outright. Shared-IP signups are
 * flagged for human review instead of auto-rewarded, to limit farming rings.
 */
export function evaluateReferral(input: ReferralEligibilityInput): ReferralDecision {
  if (input.referrerId === input.referredId) return { status: "reject", reason: "self_referral" };
  if (input.alreadyReferred) return { status: "reject", reason: "already_referred" };
  if (input.referrerStatus !== "active") return { status: "reject", reason: "referrer_inactive" };
  if (!input.referrerEmailVerified || !input.referredEmailVerified) {
    return { status: "flagged", reason: "verification_required" };
  }
  if (input.sameIp) return { status: "flagged", reason: "shared_ip" };
  return { status: "reward", rewards: referralRewards() };
}

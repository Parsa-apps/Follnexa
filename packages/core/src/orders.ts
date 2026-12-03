import type { OrderAction, OrderStatus, Role } from "./types";

export interface OrderActor {
  id: string;
  role: Role;
}

export interface OrderContext {
  buyerId: string;
  sellerId: string;
  status: OrderStatus;
}

export interface TransitionResult {
  ok: boolean;
  next?: OrderStatus;
  effect?: "refund" | "release" | "none";
  error?: string;
}

const ACTOR_MATRIX: Record<OrderAction, { from: OrderStatus[]; by: "buyer" | "seller" | "admin"; next: OrderStatus; effect: TransitionResult["effect"] }> = {
  accept: { from: ["pending"], by: "seller", next: "in_progress", effect: "none" },
  deliver: { from: ["in_progress"], by: "seller", next: "delivered", effect: "none" },
  complete: { from: ["delivered"], by: "buyer", next: "completed", effect: "release" },
  cancel: { from: ["pending"], by: "buyer", next: "cancelled", effect: "refund" },
  dispute: { from: ["in_progress", "delivered"], by: "buyer", next: "disputed", effect: "none" },
  refund: { from: ["disputed", "delivered", "in_progress"], by: "admin", next: "cancelled", effect: "refund" },
  release: { from: ["disputed"], by: "admin", next: "completed", effect: "release" },
};

export function transitionOrder(
  order: OrderContext,
  action: OrderAction,
  actor: OrderActor,
): TransitionResult {
  const rule = ACTOR_MATRIX[action];
  if (!rule) return { ok: false, error: "unknown_action" };
  if (!rule.from.includes(order.status)) {
    return { ok: false, error: "invalid_state" };
  }

  const isBuyer = actor.id === order.buyerId;
  const isSeller = actor.id === order.sellerId;
  const isAdmin = actor.role === "admin";

  let allowed = false;
  if (rule.by === "admin") allowed = isAdmin;
  else if (rule.by === "buyer") allowed = isBuyer || isAdmin;
  else if (rule.by === "seller") allowed = isSeller || isAdmin;

  if (!allowed) return { ok: false, error: "forbidden" };
  return { ok: true, next: rule.next, effect: rule.effect };
}

export function isOpenOrder(status: OrderStatus): boolean {
  return status === "pending" || status === "in_progress" || status === "delivered" || status === "disputed";
}

export const ORDER_STATUS_LABELS: Record<OrderStatus, { en: string; fa: string }> = {
  pending: { en: "Awaiting seller", fa: "در انتظار فروشنده" },
  in_progress: { en: "In progress", fa: "در حال انجام" },
  delivered: { en: "Delivered", fa: "تحویل شده" },
  completed: { en: "Completed", fa: "تکمیل شده" },
  cancelled: { en: "Cancelled", fa: "لغو شده" },
  disputed: { en: "Disputed", fa: "در اختلاف" },
};

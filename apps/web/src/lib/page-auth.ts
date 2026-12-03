import { notFound, redirect } from "next/navigation";
import { getSessionUser, type AuthUser } from "@/server/auth";

/**
 * Page-level authentication guard. API routes enforce their own authorization;
 * this only decides what a browser is allowed to render.
 */
export async function requirePageUser(nextPath: string): Promise<AuthUser> {
  const user = await getSessionUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(nextPath)}`);
  return user;
}

/**
 * Admin pages are server-guarded. A hidden link is never treated as security.
 * Non-admins receive a 404 so the existence of the area is not disclosed.
 */
export async function requirePageAdmin(nextPath: string): Promise<AuthUser> {
  const user = await requirePageUser(nextPath);
  if (user.role !== "admin") notFound();
  return user;
}

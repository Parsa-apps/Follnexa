import { redirect } from "next/navigation";
import { getSessionUser } from "@/server/auth";
import { RegisterForm } from "@/components/auth-forms";

export const dynamic = "force-dynamic";
export const metadata = { title: "Create account" };

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ ref?: string }>;
}) {
  const user = await getSessionUser();
  if (user) redirect("/dashboard");
  const params = await searchParams;
  return <RegisterForm referral={params.ref?.slice(0, 12).toUpperCase()} />;
}

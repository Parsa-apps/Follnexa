import Link from "next/link";
import { VerifyEmailPanel } from "@/components/auth-forms";
import { Alert, buttonStyles } from "@/components/ui";

export const metadata = { title: "Verify email" };

export default async function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  if (!token) {
    return (
      <div className="space-y-5">
        <Alert tone="error">This verification link is missing its token.</Alert>
        <Link href="/dashboard" className={buttonStyles({ className: "w-full" })}>
          Go to dashboard
        </Link>
      </div>
    );
  }
  return <VerifyEmailPanel token={token} />;
}

import { Suspense } from "react";
import { AuthForm } from "@/components/auth-form";

async function LoginWithNotice({ searchParams }: { searchParams: PageProps<"/login">["searchParams"] }) {
  const { error } = await searchParams;
  const notice = error === "link" ? "That link has expired or was already used. Log in with your email and password." : undefined;
  return <AuthForm mode="login" notice={notice} />;
}

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <main className="mx-auto w-full max-w-sm px-5 py-16">
      <Suspense fallback={<AuthForm mode="login" />}>
        <LoginWithNotice searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

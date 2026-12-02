import { AuthForm } from "@/components/auth-form";

export default function SignupPage() {
  return (
    <main className="mx-auto w-full max-w-sm px-5 py-16">
      <AuthForm mode="signup" />
      <p className="mt-8 text-xs leading-relaxed text-ink-soft">
        Your resume and job search data are private to your account. Jobim never shares them and never adds anything to
        your resume that you haven&apos;t confirmed.
      </p>
    </main>
  );
}

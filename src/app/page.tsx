import Link from "next/link";

const REQUIREMENTS = [
  { text: "3+ years building backend services in Node.js", mark: "have", note: "4 years at Lumen" },
  { text: "Strong SQL, PostgreSQL preferred", mark: "have", note: "PostgreSQL in 2 roles" },
  { text: "Experience with AWS", mark: "close", note: "You've used GCP" },
  { text: "Hands-on Kubernetes in production", mark: "miss", note: "Not in your resume" },
  { text: "Fluent English", mark: "have", note: "Stated in resume" },
] as const;

const MARK_LABEL = { have: "You have it", close: "Close match", miss: "Missing" } as const;

function PostingDemo() {
  return (
    <figure
      aria-label="Example: Jobim marks each requirement of a job posting against your resume"
      className="relative rounded-lg border border-line bg-paper p-6 shadow-[0_1px_0_#dfe4ec,0_24px_48px_-24px_rgba(22,35,58,0.25)] sm:p-8"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="font-display text-xl font-bold">Backend Engineer</p>
          <p className="text-sm text-ink-soft">Riverbank Security, Tel Aviv, hybrid</p>
        </div>
        <div className="text-right">
          <p className="font-display text-3xl font-extrabold leading-none">72%</p>
          <p className="text-xs text-ink-soft">match</p>
        </div>
      </div>

      <p className="mt-6 text-sm font-semibold">Requirements</p>
      <ul className="mt-2 space-y-3">
        {REQUIREMENTS.map((r, i) => (
          <li key={r.text} className="text-[15px] leading-snug">
            <span className={`mark-${r.mark} mark-draw`} style={{ animationDelay: `${300 + i * 180}ms` }}>
              {r.text}
            </span>
            <span className="mt-0.5 block text-xs text-ink-soft">
              {MARK_LABEL[r.mark]}: {r.note}
            </span>
          </li>
        ))}
      </ul>

      <div className="mt-6 flex items-center justify-between rounded-md bg-wash px-4 py-3 text-sm">
        <span>After tailoring your resume to this role</span>
        <span className="font-display text-lg font-bold">86%</span>
      </div>
    </figure>
  );
}

const STEPS = [
  { title: "Upload your resume", body: "Jobim reads it, reviews it, and lists your skills and experience for you to confirm." },
  { title: "Get matched every morning", body: "New jobs from LinkedIn and Israeli job boards, sorted by how close they are to home and how well you fit." },
  { title: "Tailor in one click", body: "Your resume is rewritten for the role, with every change shown to you before you download it." },
  { title: "Walk in prepared", body: "Likely questions, topics to brush up on, the company's story, and a realistic salary range." },
  { title: "Learn from every answer", body: "Tell Jobim how each application and interview went. It finds the pattern and tells you what to fix." },
];

const FEATURES = [
  { title: "Match score you can read", body: "Not a black-box number. Every requirement is marked as yours, close, or missing." },
  { title: "Roles you didn't search for", body: "Jobim suggests adjacent roles your experience already fits, and explains why." },
  { title: "Salary expectations", body: "A range for each role based on published salaries and the market, with how confident it is." },
  { title: "Every application in one place", body: "Saved, applied, interviewing, offer. Update a status in one click." },
  { title: "Skills worth learning next", body: "The tools that keep showing up in your jobs and missing from your resume, ranked by impact." },
  { title: "Filters that fit Israel", body: "Hebrew or English postings, distance from home, sector from cyber to sport-tech, startup or enterprise." },
];

export default function Landing() {
  return (
    <main>
      {/* Hero */}
      <section className="mx-auto grid max-w-6xl items-center gap-12 px-5 pt-16 pb-20 lg:grid-cols-[1.05fr_1fr] lg:pt-24">
        <div className="max-w-xl">
          <h1 className="text-5xl font-extrabold leading-[1.02] sm:text-6xl">Know how well you fit before you apply.</h1>
          <p className="mt-6 text-lg leading-relaxed text-ink-soft">
            Jobim reads every new job, checks it against your resume line by line, and tailors your resume to the role,
            using only what&apos;s true about you. Then it gets you ready for the interview.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/signup" className="btn px-6 py-3 text-base">
              Create free account
            </Link>
            <Link href="/login" className="btn-quiet px-6 py-3 text-base">
              Log in
            </Link>
          </div>
        </div>
        <PostingDemo />
      </section>

      {/* Honesty */}
      <section className="bg-ink text-white">
        <div className="mx-auto grid max-w-6xl gap-8 px-5 py-16 md:grid-cols-[1fr_1.2fr] md:items-center">
          <h2 className="text-3xl font-bold leading-tight sm:text-4xl">Your resume, sharpened. Never invented.</h2>
          <p className="text-lg leading-relaxed text-white/80">
            Jobim only works with facts you&apos;ve confirmed. It rewords, reorders and emphasizes, but it will never add a
            tool you haven&apos;t used, raise your level, or stretch your years. When something is missing, it says so and
            suggests how to learn it.
          </p>
        </div>
      </section>

      {/* How it works — a real sequence, so it's numbered */}
      <section className="mx-auto max-w-6xl px-5 py-20">
        <h2 className="text-3xl font-bold sm:text-4xl">How Jobim works</h2>
        <ol className="mt-10 grid gap-x-8 gap-y-10 md:grid-cols-5">
          {STEPS.map((s, i) => (
            <li key={s.title} className="border-t-2 border-ink pt-4">
              <span className="font-display text-sm font-bold text-ink-soft">{i + 1}</span>
              <h3 className="mt-1 text-lg font-bold leading-snug">{s.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">{s.body}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Features */}
      <section className="bg-wash">
        <div className="mx-auto max-w-6xl px-5 py-20">
          <h2 className="max-w-2xl text-3xl font-bold sm:text-4xl">Everything between the job ad and the offer</h2>
          <dl className="mt-10 grid gap-x-12 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <div key={f.title}>
                <dt className="text-lg font-bold">{f.title}</dt>
                <dd className="mt-1.5 leading-relaxed text-ink-soft">{f.body}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Final CTA */}
      <section className="mx-auto max-w-6xl px-5 py-20 text-center">
        <h2 className="mx-auto max-w-2xl text-3xl font-bold sm:text-4xl">
          Start with your resume. See your first matches tomorrow morning.
        </h2>
        <Link href="/signup" className="btn mt-8 px-6 py-3 text-base">
          Create free account
        </Link>
      </section>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-6 text-sm text-ink-soft">
          <span className="font-display font-bold text-ink">jobim.</span>
          <span>Your data stays private to your account.</span>
        </div>
      </footer>
    </main>
  );
}

"use client";

import { useActionState } from "react";
import { uploadResume, type UploadState } from "./actions";

export default function OnboardingPage() {
  const [state, action, pending] = useActionState<UploadState, FormData>(uploadResume, {});

  return (
    <div className="mx-auto max-w-lg card space-y-4">
      <h1 className="text-xl font-bold">העלאת קורות חיים</h1>
      <p className="text-sm text-slate-600">
        המערכת תפרק את הקו״ח למבנה, תיתן ביקורת כללית, ותבנה רשימת עובדות (כלים, ניסיון, השכלה) לאישורך.
        רק עובדות שאישרת ישמשו בהתאמת קו״ח למשרות — הפלטפורמה לא מוסיפה דבר שאין לך.
      </p>
      <form action={action} className="space-y-3">
        <input type="file" name="file" accept=".pdf,.docx" required className="input" />
        <button className="btn w-full" disabled={pending}>
          {pending ? "מפענח… (עד דקה)" : "העלה ופענח"}
        </button>
        {state.error && <p className="text-sm text-red-600">{state.error}</p>}
      </form>
    </div>
  );
}

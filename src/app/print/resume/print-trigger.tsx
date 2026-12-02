"use client";

import { useEffect } from "react";

/** Opens the print dialog once fonts are ready, plus a toolbar to print again or go back. */
export function PrintTrigger() {
  useEffect(() => {
    let cancelled = false;
    document.fonts.ready.then(() => !cancelled && setTimeout(() => window.print(), 300));
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="sticky top-0 z-10 flex items-center justify-center gap-3 border-b border-line bg-paper px-4 py-3 text-sm print:hidden">
      <span className="text-ink-soft">In the print window, choose &quot;Save as PDF&quot;.</span>
      <button type="button" className="btn py-1.5" onClick={() => window.print()}>
        Print or save as PDF
      </button>
      <button type="button" className="btn-quiet py-1.5" onClick={() => window.close()}>
        Close
      </button>
    </div>
  );
}

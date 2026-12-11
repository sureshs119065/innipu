"use client";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mx-auto max-w-screen-sm px-4 py-20 text-center">
      <h1 className="font-display text-3xl font-extrabold">Something went wrong</h1>
      <p className="mt-3 text-base text-ink/80">Please try again. If it keeps happening, reload the page.</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <button type="button" onClick={reset} className="pill-btn bg-flavor-mysore text-ink">Try again</button>
        <a href="/" className="pill-btn bg-white text-ink ring-1 ring-ink/20">Go to home</a>
      </div>
    </div>
  );
}

const REPO = "https://github.com/HarshwardhanTrivedi/tokentrim";

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-stone-200 bg-white">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-4 py-8 text-sm text-stone-600 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p>
          TokenTrim is free and needs no sign-up. Prices come from each provider&apos;s official
          pricing page.
        </p>
        <p className="flex gap-4">
          <a className="underline underline-offset-2 hover:text-stone-900" href={`${REPO}/blob/main/PRICING_SOURCES.md`}>
            Price sources
          </a>
          <a className="underline underline-offset-2 hover:text-stone-900" href={REPO}>
            Source code
          </a>
        </p>
      </div>
    </footer>
  );
}

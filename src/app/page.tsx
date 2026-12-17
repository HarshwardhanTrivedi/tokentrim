import { Calculator } from "@/components/calculator/Calculator";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-10 px-4 py-10 sm:px-6 sm:py-16">
      <header className="flex flex-col gap-4">
        <p className="text-sm font-semibold tracking-wide text-emerald-700">TokenTrim</p>
        <h1 className="max-w-3xl text-4xl font-semibold tracking-tight text-stone-900 sm:text-5xl">
          Find out what your LLM bill should be.
        </h1>
        <p className="max-w-2xl text-lg text-stone-700">
          Describe how you use OpenAI, Claude, Gemini and others. Get the cheaper models that still
          meet your quality bar, the caching and batch discounts you&apos;re missing, and the exact
          monthly saving. Free, no sign-up.
        </p>
      </header>

      <Calculator />
    </main>
  );
}

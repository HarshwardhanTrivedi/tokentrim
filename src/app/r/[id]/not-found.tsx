import Link from "next/link";

export default function ReportNotFound() {
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:px-6 sm:py-14">
      <h1 className="text-2xl font-semibold text-stone-900">We can&apos;t find that report.</h1>
      <p className="mt-2 text-stone-700">
        Check that the whole link was copied, or{" "}
        <Link href="/" className="font-medium text-emerald-700 underline">
          make a new report
        </Link>
        .
      </p>
    </main>
  );
}

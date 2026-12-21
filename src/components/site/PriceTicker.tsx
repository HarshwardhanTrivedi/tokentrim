import { MODELS } from "@/lib/pricing/catalog";

const price = (n: number) => `$${n < 1 ? n.toFixed(2) : Number.isInteger(n) ? n : n.toFixed(2)}`;

/**
 * A stock-ticker strip of every model's list price, straight from the catalogue.
 * Decorative: the same prices are in the calculator and PRICING_SOURCES.md.
 */
export function PriceTicker() {
  const items = MODELS.map((m) => (
    <li key={m.id} className="flex shrink-0 items-center gap-2 px-6">
      <span className="font-medium text-stone-200">{m.displayName}</span>
      <span className="font-mono text-emerald-300">{price(m.standard.inputPerM)}</span>
      <span className="text-stone-400">in</span>
      <span className="font-mono text-emerald-300">{price(m.standard.outputPerM)}</span>
      <span className="text-stone-400">out</span>
    </li>
  ));
  return (
    <div aria-hidden className="ticker relative overflow-hidden border-y border-white/10 bg-stone-950 py-3 text-sm">
      <div className="ticker-track flex w-max">
        <ul className="flex">{items}</ul>
        <ul className="flex">{items}</ul>
      </div>
      <p className="pointer-events-none absolute inset-y-0 left-0 flex items-center bg-stone-950 pr-3 pl-4 text-xs font-semibold tracking-wider text-stone-400 uppercase after:absolute after:inset-y-0 after:left-full after:w-16 after:bg-gradient-to-r after:from-stone-950 after:to-transparent sm:pl-6">
        Per 1M tokens
      </p>
    </div>
  );
}

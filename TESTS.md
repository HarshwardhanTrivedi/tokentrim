# Tests

61 automated tests in 10 files. They need no keys, no network and no running database: the storage tests start a real Postgres inside the test process.

```bash
npm ci
npm test                                                # everything
npx vitest run src/lib/engine                           # one folder
npx vitest run src/lib/engine/__tests__/optimize.test.ts   # one file
```

GitHub Actions runs lint, type-check and all tests on every push to `main`.

## Cost engine (17 tests)

### `src/lib/engine/__tests__/optimize.test.ts`

| Test | What it covers |
|---|---|
| **never double-counts: lever savings add up exactly to the total saving** | For every sample workload, the five lever savings sum to today's cost minus the new cost |
| measures caching on the recommended model, not on the model being replaced | Caching savings use the new model's prices |
| only recommends tier-1 models when the user needs frontier quality | The quality requirement is respected |
| routes only frontier lines, and never to a model below good-enough | Limits on the routing lever |
| stays with the current provider when another one costs the same | Ties don't cause a pointless switch |
| returns at most three options, cheapest first | The comparison table |
| calls a small, already-cheap setup efficient instead of inventing savings | The under-$50 message |
| flags large frontier-model workloads as high savings and totals the levers | The over-$1,000 verdict and report totals |

### `src/lib/engine/__tests__/cost.test.ts`

| Test | What it covers |
|---|---|
| prices input and output tokens at list price | The basic formula |
| switches to the long-context band above the threshold | Higher prices for long prompts |
| drops the cache discount on batched Groq requests, where the two don't stack | Provider-specific stacking rules |
| gives no caching saving when the repeated prefix is too short to cache | The 1,024-token minimum |
| bills cached tokens as a blend of cache writes and reads | Cache-write cost isn't ignored |
| halves the batched share and ignores batch for providers without a batch API | The batch lever |

### `src/lib/engine/__tests__/forecast.test.ts`

| Test | What it covers |
|---|---|
| at 1x is exactly today's report | The growth view starts from the real report |
| scales bills and savings with volume, keeping the same recommendations | "What if your usage grows?" |
| refuses a factor that isn't a positive number | Bad input can't produce a report |

## Validating LLM output (13 tests)

### `src/lib/intake/__tests__/interpret.test.ts`

| Test | What it covers |
|---|---|
| turns a valid answer into drafts that pass the form schema, keeping the guessed fields | The normal path |
| rejects answers that break the shape: unknown model, missing field, wrong type, NaN | Bad output never reaches the form |
| keeps out-of-range values but flags them for the user instead of clamping silently | Misreads stay visible |
| fits a guessed request count to it | "We spend $8k a month" gives a report that starts at $8k |
| fits guessed token counts to it when the request count was stated | A bill and a count together |
| shares one bill across uses in proportion to their guessed cost | One bill for several uses |
| never overrides values the text stated | Stated numbers win over the bill |
| reports text that isn't a workload, and caps lines and label length | Off-topic text and oversized answers |
| offers every priced model and fences the visitor's text as data | Prompt contents |

### `src/lib/intake/__tests__/client.test.ts`

| Test | What it covers |
|---|---|
| asks for strict JSON with every field required, and returns the answer with its usage | The request follows Groq's strict-mode rules |
| reports cut-off, refused and malformed answers instead of passing them on | Incomplete answers are never used |
| tells a busy minute apart from a used-up day, a timeout and an outage | The visitor gets the right message |

### `src/lib/intake/__tests__/prompts-doc.test.ts`

| Test | What it covers |
|---|---|
| quotes the system prompt exactly as the code sends it | `PROMPTS.md` can't drift from the code |

## Intake limits without a database (6 tests)

### `src/lib/intake/__tests__/guard.test.ts`

| Test | What it covers |
|---|---|
| allows a burst up to the per-minute limit, then asks the caller to wait | Per-minute limit |
| enforces the daily limit across minutes | Per-day limit |
| never lets reservations exceed the daily cap, and frees unused budget on settle | Reserve and settle |
| starts a fresh budget on a new UTC day | Daily reset |
| prices the worst case high enough to stay under $5 a day per instance | Worst-case estimate |
| takes the first address from x-forwarded-for | Finding the caller's IP |

## Saved reports, leads and shared limits (13 tests)

### `src/lib/reports/__tests__/store.test.ts`

| Test | What it covers |
|---|---|
| shows the same savings publicly, without the names the user typed | Privacy of shared reports |
| returns null for an unknown id | Missing reports |
| normalises the email and keeps one row per person and report | No duplicate leads |
| refuses a lead for a report that doesn't exist | Data integrity |
| rejects bad emails and oversized fields | Input checks |
| blocks past the limit, then allows again in the next window | Shared rate limit |
| never stores the raw IP, and purges old counters | Privacy of rate limits |
| holds the daily LLM cap when calls arrive together | Ten simultaneous calls, budget for four, four allowed |

### `src/lib/reports/__tests__/email.test.ts`

| Test | What it covers |
|---|---|
| links to the report and leaves out text the visitor typed | The email can't carry someone else's message |
| doesn't promise savings to an efficient setup | Honest wording |
| reports failure instead of throwing | A mail outage doesn't break lead capture |
| sends through Gmail when it is set up, from that address, without touching Resend | The free sender is used |
| reports a Gmail failure as not sent, and uses Resend when Gmail isn't set up | A wrong password doesn't break lead capture |

## Form and prices (12 tests)

### `src/lib/workload/__tests__/schema.test.ts`

| Test | What it covers |
|---|---|
| reads the ways people actually type volumes | "40k", "1.5M", "40,000" |
| returns NaN for text that is not a count | Bad numbers |
| accepts a well-formed line | Shared schema, valid case |
| rejects models that are not in the price catalogue | Unknown models |
| rejects shares outside 0..1 and unknown task types | Range and enum checks |
| turns the example draft into a valid line with shares as fractions | Percent conversion |
| reports errors against the form field the user typed in | Errors appear in the right place |
| round-trips through lineToDraft | Nothing lost converting back |
| rejects stale or tampered localStorage data instead of crashing the form | Corrupt saved data |

### `src/lib/pricing/__tests__/catalog.test.ts`

| Test | What it covers |
|---|---|
| has a quality-tier row for every model, and no row for a model it doesn't price | Prices and tiers match |
| covers at least six providers, each with a flagship and a small model | Coverage |
| only uses positive prices, with cache reads cheaper than fresh input | Catches typing mistakes |

## Not covered by automated tests

- Real calls to Groq and Gmail. The tests use fixed answers.
- The page itself. I check the form, report, sharing and error states by hand in a browser, and speed and accessibility with Lighthouse.

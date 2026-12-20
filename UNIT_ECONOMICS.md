# Unit economics

Meterline is fictional, so every input below is my assumption. I've kept them few and visible so they're easy to argue with.

## What a customer is worth

The tool cuts the bill Meterline then earns from, so I value a customer on their spend **after** the savings, not before.

| Step | Per month |
|---|---|
| List-price spend when they find us | $10,000 |
| After switching models, caching and batching (half) | $5,000 |
| What they pay Meterline (20% off list) | $4,000 |
| What Meterline pays providers (assume 30% off list for volume) | $3,500 |
| **Gross profit** | **$500** |

A one-year contract is $48,000 in billings and **$6,000 in gross profit**. If customers stay 24 months, lifetime gross profit is **$12,000**. That margin is thin, 12.5% of billings, so acquisition has to be cheap.

## Cost per customer by channel

My time is priced at $60 an hour, and each sales call takes 1.5 hours with preparation ($90). "Qualified" means a saving over $1,000 a month. Costs per report from AI (under $0.003) and hosting are too small to matter.

| Channel | Time | Reports | Qualified | Calls | Customers | Cost per customer |
|---|---|---|---|---|---|---|
| Direct messages (300 sent) | 40 h | 60 | 24 | 6.0 | 1.2 | **$2,450** |
| Hacker News and communities (four posts) | 20 h | 200 | 16 | 1.9 | 0.38 | **$3,580** |
| Teardown posts (ten, over a year) | 80 h | 600 | 72 | 10.8 | 2.16 | **$2,670** |
| Meterline index (one issue) | 16 h | 200 | 30 | 6.0 | 1.5 | **$1,000** |

Blended, that is $11,585 for 5.24 customers, or about **$2,210 each**. Against $12,000 of lifetime gross profit that is roughly 5 to 1, paid back in about 4 and a half months.

## Conversion needed to be profitable

Base case across all traffic: 10% of reports qualify, 15% of those book a call, and 20% of calls become customers. That is **3 customers per 1,000 reports**.

| Channel | Cost per report | Break-even | For 3 to 1 | Expected |
|---|---|---|---|---|
| Direct messages | $49.00 | 0.41% | 1.23% | 2.00% |
| Communities | $6.86 | 0.06% | 0.17% | 0.19% |
| Teardown posts | $9.62 | 0.08% | 0.24% | 0.36% |
| Meterline index | $7.50 | 0.06% | 0.19% | 0.75% |

Every channel could convert at half my estimate and still make money, but only the index would stay above 3 to 1. Communities are the weakest: I'd use them to learn and to get the first users, not as the main source.

## What $1M ARR in 18 months takes

A sale takes about two months, so only reports from the first 16 months count. I assume 4% of customers leave each month.

| ARR measured as | Active customers | Must sign | Reports a month |
|---|---|---|---|
| Billings ($48,000 each) | 21 | 28 | **about 580** |
| Gross profit ($6,000 each) | 167 | 222 | **about 4,600** |

$1M in billings is realistic. $1M in gross profit isn't, from this tool alone. I'd report both, because $1M in billings is only $125,000 in gross profit.

For the first to happen, all of these have to be true:

1. **About 580 reports a month**, every month. One launch spike won't do it; the index and shared links have to bring a steady flow.
2. **One in ten reports qualifies.** That depends on reaching teams that already spend thousands.
3. **Customers still spend $5,000 a month after we cut their bill.** If savings are nearer 90%, as with a simple chatbot, the same customer is worth a fifth as much.
4. **Meterline buys at 30% off.** At 25% off, gross profit halves and only the index stays above 3 to 1.

The third one worries me most. The better the tool works, the less the customer is worth, so the best leads are teams whose volume is still growing.

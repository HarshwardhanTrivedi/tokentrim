# Metrics

## North Star: qualified reports with an email, per week

That is, reports showing more than $1,000 a month to save where the visitor left an email address.

People check their LLM bill a few times a year, so daily or monthly active users would look bad even if the tool worked perfectly. Total reports is easy to inflate with students and curious visitors. This number only moves when three things happen together: the right person arrived, the tool found something worth acting on, and they believed it enough to give us their address. It is also the step just before revenue.

It can be read from the database today:

```sql
select date_trunc('week', l.created_at) as week,
       count(distinct l.email)          as qualified_leads
from leads l
join reports r on r.id = l.report_id
where l.kind = 'report' and r.saving_monthly > 1000
group by 1
order by 1;
```

## Three inputs that drive it

| Input | What it tells us | Target |
|---|---|---|
| **Completion:** visitors who start the form and reach a report | Whether the form asks for things people know | 50% |
| **Qualified share:** reports with more than $1,000 a month to save | Whether we're reaching teams with real spend | 10% |
| **Shared-report pull:** new reports started per 100 views of a shared report | Whether the tool spreads by itself | 10 |

The targets are estimates to be replaced after the first few hundred reports.

## What I'd instrument first

The database only knows about reports someone saved or emailed. It can't see people who calculated and left, which is the biggest blind spot.

1. `report_calculated`, with the size of the saving as a range and no workload details. Without it, none of the rates above has a denominator.
2. `intake_used`, with the number of fields the visitor corrected. This shows whether the AI reader helps or creates work.
3. `shared_report_viewed` and `started_from_shared_report`, to measure the share loop.

I'd use a cookieless counter. Asking an engineer to accept tracking before showing them a number would cost more than the data is worth.

## The number that would change my direction

**Fewer than 10% of qualified visitors leaving an email, once 100 people have seen a qualified report.**

It would mean we found people with at least $12,000 a year to save and nine in ten walked away, so the problem is trust, not traffic. I'd stop promoting the tool and call the ones who did leave an address. My first guess for a fix would be letting people upload a real usage export, so the report starts from their own numbers.

If instead fewer than 5% of reports qualify, the tool is fine and the audience is wrong. I'd drop the broad communities and put the time into direct messages.

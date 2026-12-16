# The Data Ownership Test

> **"If the third-party API is cut tomorrow, what remains that is only ours?"**

The single question that best predicted the outcomes of every company in this
research. Apply it before anything else.

## Why it works

Most B2B SaaS in a vertical sits on top of data it does not create. That is
fine while the pipe stays open — and fatal the moment the pipe owner changes
the terms, raises the fee, or ships the feature themselves.

The durable position is not *reading* data. It is **originating** it.

## Applying it

| Company | What remains if the API is cut | Verdict |
|---|---|---|
| **Nory** | Rotas, timecards, recipes, stock counts, supplier prices, payroll | Strong. Restaurant cannot run payroll without it |
| **Feefo** | Verified review corpus + the Google licence | Strong, but the licence is granted, not built |
| **125 / Feed It Back** | Survey responses | Unique data — but never made load-bearing for a daily decision |
| **Zoromi (concept)** | Nothing visible | No position |
| **GEO measurement** | Full citation time series across models | Strong, and compounds daily |

## The distinction that matters most

125 is the instructive case. They **did** own unique data — dish-level guest
ratings nobody else had. It still did not save them.

> The difference is not **"we have unique data"**.
> The difference is **"without us the work stops"**.

Unique data that informs a quarterly review is a line item to cut. Data that
blocks payroll on Friday is not.

## Corollaries

1. **Never build a product whose only input is someone else's API.**
2. **Aim to become the system of record for at least one entity** — the one whose loss halts operations.
3. **Read the partner-program terms before the architecture.** Fee, rate limit, and the vendor's right to compete with you.
4. **Measurement can be an origination strategy.** If measuring something requires generating observations that did not exist (see GEO), the measurement itself is the asset.

## The asymmetry it reveals

```
Ops platform  ->  add a CX module     EASY    (data already inside)
CX platform   ->  add an ops module   NEARLY IMPOSSIBLE
                                      (no data, no trust, no budget line)
```

Movement only works in one direction. Toast, Zonal and Lightspeed bolt on review
collection in weeks because transactions already sit with them. The reverse path
takes years and tens of millions.

This is why CX vendors in hospitality systematically lose, and why the winner in
this research set was the one holding operational data.

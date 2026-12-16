# The Layer War

How value and vulnerability are distributed in a vertical software stack.
Derived from hospitality but applies anywhere a transaction system sits at the
bottom.

## The stack

```
Layer 3 - GUEST / CX          125, HGEM, review tools
              ^ most vulnerable, first cut in a downturn
Layer 2 - OPERATIONS          Nory, Fourth, Restaurant365, MarketMan
              ^ tenant of the layer below
Layer 1 - POS / TILL          Toast, Zonal, Lightspeed, SumUp, Square
                              sits on transactions, physically in the venue,
                              touches the money - most defensible
```

Every layer is a tenant of the one beneath it. The higher you sit, the thinner
the ice.

## Who really owns what

The common mistake is assuming the POS owns the data. It does not.

> **The transaction data belongs to the operator. The POS owns the _pipe_.**

Legally the merchant can grant access to anyone. That is why partner APIs exist
at all. But owning the pipe is nearly as good as owning the data.

## What pipe ownership buys — the Toast example

`[VERIFIED]` / `[UNVERIFIED]` as marked:

| Control | Detail |
|---|---|
| Access | Eight-stage partner process ending in certification `[VERIFIED]` |
| Condition | Signed agreement plus approval `[VERIFIED]` |
| Rate limit | 20 requests/second `[VERIFIED]` |
| Fee | Unpublished. 2019 trade reporting put the cut at 30% revenue share `[UNVERIFIED]`, and seven years old |
| Disclosure | **The partner is barred from telling the merchant the fee** `[UNVERIFIED]` |

So the layer-2 vendor pays a tax to the till for access to its own customer's
data — and may not say so.

Meanwhile Toast sells reporting, inventory, labour, payroll and cost
management. For a layer-2 vendor the POS is simultaneously **supplier, toll
collector and direct competitor**.

## Why layer 2 is not doomed anyway

Four real defences, all visible in Nory:

1. **Multi-POS aggregation.** A 130-site group across UK and US almost certainly runs more than one till. Toast's own tools only work on Toast. A neutral layer that works across all of them is a necessity, not a preference. **Market fragmentation at layer 1 _is_ the layer-2 market** — especially in UK/EU where no POS dominates.
2. **Origination.** Rotas, timecards, recipes, stock counts are created in the layer-2 product, not imported. See `data-ownership-test.md`.
3. **Depth.** The POS builds a module good enough to tick a box. The specialist builds one thing seriously.
4. **Payroll as anchor.** The stickiest function in any business. Whoever runs payroll does not get replaced.

## Practical rules

- Before architecting, read the layer-1 partner terms: fee, rate limit, and the vendor's right to compete with you.
- Never depend on a single layer-1 vendor. Fragmentation is your market.
- Originate at least one dataset the layer below does not have.
- Prefer the function whose failure stops work (payroll, ordering) over the one that informs a meeting (dashboards).

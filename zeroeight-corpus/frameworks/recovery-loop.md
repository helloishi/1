# The Recovery Loop — Gift Cards as a Measurable Instrument

How 125 Data & Insights turns a complaint back into revenue. The mechanics
generalise to any business with a physical repeat visit.

## The full loop

```
Trigger (EPOS receipt / booking / Wi-Fi)
        v
Smart Survey  - guest rates the visit, including individual dishes
        v
Topic Analysis - AI tags topic + sentiment
        v
Negative -> a CASE is created automatically
        v
Single inbox: internal investigation + direct messaging with the guest
        v
Gift card issued (unique code + QR)
        v
Redeemed in venue -> the guest's return is now a recorded fact
```

## How the voucher is built

125 does not issue money itself. It calls an existing gift-card processor the
operator already runs. Confirmed integrations: **Toggle, Zonal Voucher Manager,
Eagle Eye**. `[VERIFIED]` Fallback without any of them: a pool of EPOS-redeemable
codes is uploaded and dispensed one at a time. `[VERIFIED]`

- **Unique code + QR generated per case** — not a shared promo code
- **Single use** — redeems exactly once
- **Bound to the case and the guest** — full audit trail: who complained, who issued, how much, redeemed or not

That binding is what turns "give them a voucher" into a **measurable
instrument**: every complaint acquires a binary outcome — the guest came back,
or did not.

## Why a gift card and not a refund

A refund resolves the conflict but **the guest leaves forever**. A gift card
resolves it **only via a return visit**.

Then the mechanic that works in hospitality and almost nowhere else:

> **Face value is not cost.** A £15 voucher is not £15 of expense — it is the
> food and drink cost of £15, roughly **£4–5** at a typical 30% food cost.

### Illustrative model

`[INFERRED]` — figures are an example, not vendor data. Substitute your own.

| | |
|---|---|
| Vouchers issued at £15 | 100 = £1,500 face value |
| Redeemed (say 40%) | 40 |
| Unredeemed 60 | **cost £0** — breakage |
| Guest returns, average spend | £35 |
| Voucher covers £15 | guest pays **£20 in cash** |
| COGS on the full £35 bill at 30% | £10.50 |
| **Gross profit per redeemed visit** | **~£9.50** |

100 complaints -> ~£380 gross profit, **plus** 40 retained guests, **plus** 40
negative Google reviews never written. At zero cash outlay to issue.

Hence the pitch: the platform does not spend money on compensation, it
**converts complaints back into revenue**.

## Two different uses — different economics

1. **Recovery** — compensation after a negative experience. The above.
2. **Incentive** — a voucher as bait **for completing the survey**. 125 publishes material on this.

The second feeds their core asset: volume. The headline **78% completion rate**
is partly bought with vouchers.

## Where it breaks

### 1. Voucher-for-survey corrupts the sample

The product's internal contradiction. Incentives raise response rate but
introduce **self-selection bias**: the people who answer are the ones motivated
by the voucher. The whole point of dish-level data is statistical honesty. The
harder you pump volume with money, the dirtier the signal you built everything
to collect.

### 2. "Manager closes the case with a voucher"

If the manager's KPI is closed cases, the cheapest path is handing out vouchers
instead of fixing the cause. Needs hard issuance limits and approvals.
`[UNVERIFIED]` whether 125 enforces thresholds.

### 3. Guests learn

Across a 50-site group, some guests quickly work out that a complaint equals
£15. Needs repeat-issuance control per guest.

### 4. Redemption is not proven ROI

Some redeemers would have returned anyway. True effect needs a control group,
which in practice almost nobody holds.

## Design rule

Never promise the voucher inside the survey. Promise it and you have started
**paying for complaints** — which trains complaint behaviour and poisons the
data exactly where it is most valuable.

Correct order: **complaint -> a human investigates -> apology -> and only then a
gesture.** The card must read as a response to a specific situation, not as a
vending machine.

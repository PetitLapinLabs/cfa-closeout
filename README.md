# Closeout

**The customer got their refund. The warehouse shipped the parcel anyway.**

[Open the live cancellation desk](https://petitlapinlabs.github.io/cfa-closeout/) · [How to reproduce it](GUIDE.md) · [Evidence and controls](FIELD-NOTES.md) · [Read the engine](dist/engine.js)

Closeout is a read-only check for teams that promise two things at once: *we'll return your money and stop your order*. It checks the agreed amount, currency and payment route against processor records, then looks for a confirmed stop for every expected parcel. No database, account, payment actions or installation.

## Start with these three cases

| Sample | What the ticket says | What the evidence says |
|---|---|---|
| C-1041 | Closed | USD 148.00 refunded. Parcel WH-501 shipped. Check recovery with logistics. |
| C-1044 | Closed | USD 96.00 promised to card, issued as store credit. Investigate before any retry. |
| C-1047 | Error | Refund and stop both confirmed. Reconcile the ticket without paying twice. |

Try **Closed with gaps**. Five of the six closed tickets in this deliberately difficult sample need attention. That is a property of the fixtures, not a merchant failure rate.

## Run it yourself

```sh
git clone https://github.com/PetitLapinLabs/cfa-closeout.git
cd cfa-closeout
node test.js
```

Open `dist/index.html` locally. Download the sample, change the status of WH-501 from `SHIPPED` to `REQUESTED`, then to `STOPPED` in separate synthetic copies. Reopen each with **Open JSON**. C-1041 should go from **Urgent** to **Review** to **Matched**. All other cases should stay unchanged.

## Where it stops

Bring a complete, normalized whole-order snapshot, not a raw Shopify export. Missing or contradictory evidence is not a reason to pay again. An omitted parcel is invisible if it is missing from both the source list and the observations. A match is evidence at a cutoff, not proof of bank receipt or future delivery status.

In [24 synthetic comparisons](FIELD-NOTES.md), a simple rule checking the refund and both warehouse stops tied Closeout. The question worth testing is whether the exception queue helps a team act faster than its existing process. No production or adoption claims.

**Found a case it gets wrong?** [Share a minimal synthetic example](https://github.com/PetitLapinLabs/cfa-closeout/issues/new) with the expected and actual decisions. Never post customer information, credentials, or real order records.

[Petit Lapin Labs](https://github.com/PetitLapinLabs) · [Related: Blindspot](https://github.com/PetitLapinLabs/cfa-blindspot)

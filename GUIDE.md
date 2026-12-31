# Closeout · Petit Lapin Labs

Open **dist/index.html** directly in a modern browser. Keep engine.js and sample.js beside it. No server, install, network, accounts or persistent app storage. Use synthetic or redacted data only. Downloads create local files.

Start with C-1041. The ticket says closed and the processor reports success, yet WH-501 shipped. Logistics should check interception. In C-1047 the ticket action reported an error but both ledgers support closure. Ticket state never changes the evidence result.

Select **Sample JSON** for an editable example, then **Open JSON** to replace the sample. Invalid imports leave the previous desk visible with an error. Filter and select a case to inspect evidence. **Export exceptions** saves only unresolved rows in that view with cutoff, scope, dataset label, filter, promise, linked facts, reasons and owner actions. The report is for handoff, not reimport. **Use sample** restores the demo.

## Snapshot contract

One UTF-8 JSON object up to 1 MiB with exactly five keys. Use unique JSON member names and plain integer literals for amounts. Native JSON parsing cannot detect repeated member names or recover precision already lost during normalization. Supply complete, authoritative, current records and globally stable IDs. No personal data, raw feeds, notes or extra fields.

- scope must be WHOLE_ORDER_FULL_REFUND. cutoff is explicit UTC. All times use YYYY-MM-DDTHH:mm:ssZ, no fractions or future observations.
- promises is a nonempty array. Each record has caseId, merchant, order, payment, amount, currency, route, expected (nonempty distinct fulfillment IDs covering every parcel), promisedAt and ticket (CLOSED, OPEN or ERROR). Supply the verified full refundable order amount for a single payment and route. No partial orders, mixed tender or shared payments.
- refunds contains current provider transactions. Include id, type REFUND, caseId, merchant, order, payment, method, amount, currency, status (SUCCESS, PENDING, FAILED or UNKNOWN) and observedAt. Bind each transaction to one promise upstream. Route and method use CARD, STORE_CREDIT or BANK.
- warehouse contains current observations with fulfillment, merchant, order, source, status, eventAt and observedAt. Only WAREHOUSE can confirm STOPPED. Other statuses are REQUESTED, SHIPPED, IN_TRANSIT, DELIVERED and UNKNOWN. Event time can precede observation. Preserve contradictory movement evidence. Do not hide prior shipment behind a later stop.
- IDs and source are case-sensitive ASCII tokens up to 80 characters starting with a letter or digit, then letters, digits or . _ : - characters. Currency is three uppercase letters. Amounts are positive safe integers in currency minor units. Caller verifies currency codes, units and meaning of provider states.

## Decision rules and limits

observedAt means the time through which the source was verified, not the last event time. Require exact cutoff equality for both ledgers. Never relabel stale observations. Supply snapshot rows, not a lifecycle log. Any differing rows for a transaction or fulfillment conflict. Identical repeats count once. Conflicting case IDs, invalid shapes, entirely unrelated evidence or more than 50,000 candidate evidence links reject the batch. Keep related claims together.

Indexes connect evidence by claim, payment, merchant/order and fulfillment. Shared or inconsistent identities block matching. Only distinct, correctly bound successful refunds on the agreed route and currency are summed with BigInt. The sum must equal the promise exactly. Even failed attempts require review. Every expected fulfillment must have one unambiguous warehouse stop. Unexpected dispatches block closure. Movement takes priority even if binding is disputed. Within priority, cases sort by ID.

Closed with gaps counts CLOSED tickets without a match. Matched despite open / error counts the reverse discrepancy. The sample has six closed tickets, five closed with gaps and two matches overall. These are snapshot counts. Ticket timestamps are absent, so the desk cannot establish when closure occurred relative to shipment.

Matched describes supplied evidence only. Closeout cannot verify completeness, upstream identity mapping, actual customer receipt, later movement or recovery. It never retries a refund or contacts a carrier. This is an offline review aid.

## Tests

From this directory run `node test.js` with modern Node (18+). Tests include evidence conflicts, permutations, malformed inputs, split allocation and a minimal DOM smoke test of the page script. The DOM stub does not verify browser rendering, file dialogs or downloads.

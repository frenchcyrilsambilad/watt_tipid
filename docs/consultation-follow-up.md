# Consultation follow-up — 30 October 2026

**Release status — 31 October 2026:** frontend #16/#17/#18 and backend #11/#12/#13 are merged and live. Older paragraphs about pending reviews or release approvals record the history of that work. Real-iPhone acceptance remains pending; browser emulation is not a real-device check. Frontend #19 is the separate draft iPhone-polish follow-up.

Source: the group's consultation notes and unverified transcript draft. Clear requests are tracked below; uncertain speech is not treated as a confirmed requirement. The group has confirmed **demo subscriptions only, with no real charges**. Demo prices are confirmed: Free ₱0, Standard ₱99/month and Premium ₱199/month. Plan benefits/limits and automatic-rate requirements are still unanswered.

## French and Lance's full work list

| Work | French — backend, integration and data | Lance — UI/UX and presentation | Current evidence / remaining work |
| --- | --- | --- | --- |
| Savings report | Keep bill totals and reviewed day counts consistent | Demonstrate previous/current bills, kWh change, savings and PDF output | Implemented and deployed through frontend #16/#17 and backend #11. Final acceptance demonstration remains. |
| Support reply flow | Check ownership, admin replies, unread/read state and persistence | Clearly distinguish technical support from energy advice; show where replies arrive | API journey passed with separate disposable household/admin accounts. New frontend adds AI-adviser link, technical defaults, reply location and refresh every 30 seconds while visible. Browser verification pending. |
| Subscription business reports | Keep demo enrolment/payment records and report totals consistent; exclude admins and distinguish sample income from real money | Plan comparison, demo subscription controls, business-report cards and clear printed exports | Implemented and deployed through backend #13/frontend #18. Disposable-account integration checks passed. Final real-device acceptance and plan benefits/limits remain pending. Reports use committed simulated events, not revenue inferred from registered users. |
| Plan inclusions | Enforce approved appliance/feature/AI limits on the server, preserve access to existing records, test upgrades/downgrades | Explain each plan and actual limits; keep account settings and support available; show upgrade/value journey | **Prices confirmed, benefits/limits pending.** Free ₱0, Standard ₱99/month, Premium ₱199/month. Admins enter Standard and Premium in Admin → Demo Plans (prices are not hard-coded); Free is built in. No feature access has changed. |
| Appliance sources | Store source name, exact URL, review date and usage assumptions; retain compatibility with existing records | Show source details to admins and households; clearly flag missing citations and keep actual inputs editable | Implemented in this branch and companion frontend. Existing records remain unsourced until a person checks them. |
| Electricity-rate sources | Preserve dated rate history; allow citation corrections without rewriting historical prices | Show provider, rate, effective date, source and limitations before a user applies it | Source fields implemented. **Automatic fetching not implemented**; no reliable API has been established or required with certainty. |
| Realistic demo data | Gather real model labels or meter readings and actual usage; verify calculations | Explain average operating power and cycling, label each demo scenario honestly | Existing seed remains synthetic. Real household inputs still need collection from the group; do not present sample numbers as measurements. |
| Replacement comparisons | Compare equal usage and units at saved household rate; monthly/annual savings, purchase cost, 3-year net savings and simple payback | Show a model/scenario form, side-by-side numbers and assumptions, including higher-cost outcomes | Implemented. Owner-scoped, deterministic, no AI/provider call or appliance mutation. Age is context, not an invented efficiency factor. |
| Printable household tips | Keep estimates tied to their saved basis; exclude outdated/stale tips | Printable guide with checklist, priority, effort, assumptions and source links | Implemented at `/savings-guide`. Visual and PDF-layout verification pending; no measured bill-savings claim. |
| Admin report presentation | Preserve exact row/totals calculations and existing CSV export | Add readable headings, filters, generated time, print/PDF output and table layout | Print/PDF control and print table styles implemented. Visual/PDF checks pending. Subscription report itself remains pending. |
| Announcements | Verify publish/schedule filtering and ascending display order | Check warning amber, information blue and success green on household screens | Existing code already has these rules and colours; do a real browser demonstration before marking adviser acceptance done. |
| Long text | Provide any required structured fields/data | Identify the exact screen from the attending groupmate; shorten it with useful headings/icons | **Screen unidentified.** Do not guess which feature should be redesigned. |
| Admin-created users / maintenance | Keep existing behaviour until group clarifies exact requested change | Identify demonstrated control and expected login behaviour | **Not a confirmed removal/change request.** No controls deleted and maintenance/security unchanged. |
| Module tracker | Record evidence and deployment state, not assumptions | Supply screenshots and complete free/paid journeys | Original document: 12 household + 7 admin = 19 role-module points. There are 18 named groups because User Management counts for both roles. Do not add subscription modules to the denominator without approval or claim a completion percentage without auditing all 19. |
| Full demonstration | Fresh account → profile → appliances → bill → tips/adviser/challenge → next bill → savings output; support request → reply; demo subscription → report | Run the same journey on desktop and a real iPhone; make start/end and free/paid differences clear | Final acceptance run pending. The user prefers feature completion before that final run; focused regression checks continue during development. |

## New backend contract

`POST /energy/appliances/{appliance_id}/replacement-comparison` requires authentication and an active appliance owned by the current household. It accepts:

```json
{
  "replacement_name": "Candidate model / scenario",
  "replacement_wattage_watts": 700,
  "purchase_cost_php": 60000,
  "existing_age_years": 12,
  "source_name": "Exact model energy label or specification",
  "source_url": "https://example.com/model-specific-source"
}
```

These numbers are a **synthetic calculation example**, not a universal air-conditioner rating or supplier recommendation. Cost covers all units being replaced. Existing watts, usage hours, quantity and rate come from the household records. Both scenarios use 30 days/month. A non-saving scenario retains negative savings; payback is null when savings are zero/negative or the purchase cost is unknown. Age does not alter the calculation. Installation/maintenance/financing and future rate changes are excluded.

Preset and rate create/update/read responses now support optional `source_name`, `source_url`, `source_checked_on` (ISO date or null), and `assumptions`. Old records/clients remain valid. Citations can be corrected on historical rates without changing price or effective date. A public HTTP(S) URL without embedded credentials is required when provided. The review date cannot be future-dated. Metadata records an admin's citation; it is not automatic certification of a manufacturer's claim.

## Sources and collection procedure

- [Philippine DOE PELP](https://pelp.eumb.ph/) and its [product directory](https://pelp.eumb.ph/product-list): locate the **exact model's** energy label. A link to the home page alone does not substantiate a particular wattage.
- [Virginia Cooperative Extension: estimating appliance energy use](https://www.pubs.ext.vt.edu/2901/2901-9014/2901-9014.html): wattage × operating hours / 1000 gives daily kWh; refrigerator compressor operation differs from time plugged in.
- For each actual household example, record model/capacity, nameplate watts or measured average watts, source/photo reference, usage hours, quantity, measurement dates, and limitations. Use comparable models and conditions. A refrigerator's 24 plugged-in hours at maximum compressor wattage is not an average-consumption measurement.
- For rates, retain the official utility advisory URL, provider/customer class, effective date, components included and date reviewed. Do not silently substitute a national average or an old monthly rate. Applying a reference rate remains an explicit household action.

## Verification of this batch

- 481 backend tests passed; mypy passed for 126 source files.
- Companion frontend: 20 regression tests, TypeScript and lint passed; Next.js Webpack production build passed. Default local Turbopack failed starting its worker; no build-script/dependency change was made.
- Disposable in-memory API journey: household signs in → submits technical request → separate admin replies → unread reply visible → household opens reply → badge clears. Another household receives 404 for that request and for replacement comparison of the first household's appliance.
- Source metadata passed an admin create → household read round trip. Replacement API returned the expected savings and made no external AI requests.
- **Browser and print preview are not verified in this batch** because local browser use is disabled in Work settings. No customer data, private credentials, live database, or real payments were used.

## Review / release order

Existing reviewed frontend #16 → backend #11 → frontend #17 must land first. This backend branch is based on #11; the companion frontend branch is based on #17. Release this new backend before its companion frontend so replacement comparisons have an API. All production merges are still pending user approval. No subscription prices, existing access limits, admin roles, accounts or maintenance controls have changed.


## Frontend review - 31 October 2026

Lance's two commits `7e4f13d` and `461f7e7` were fetched from frontend PR #18 and reviewed against backend #13 (`78c5532`). They add the plan comparison/activation/cancellation/history screens, admin plan editing, both business report types, guide/print polish, reviewed-day challenge display and registration-location prefill. Existing commit attribution was preserved.

The review fixed stale catalogue/state loops after 404/409 responses, retained full activation/cancellation payloads across ambiguous network/5xx outcomes, prevented cancellation retries from reusing an old subscription's request, described current state accurately for replayed receipts, and avoided displaying a missing expiry date as an em dash in a sentence. Admin edits remain in the open form while the background list refreshes.

Independent checks: 26 frontend regression tests, TypeScript, lint and a Webpack production build pass. The backend's 516 tests and signed-in disposable API checks cover the matching endpoints. No real payment, live database change, merge or production deployment was performed.

Browser/mobile/print-layout results for Lance's commits remain teammate-reported in this review; local browser access is disabled in the current Work settings. The newly added request-recovery checks exercise production logic with framework/IO stubs. The unidentified long-text screen, real household source collection and final pricing/feature-limit decisions remain open.

Release dependencies now include backend #13 before frontend #18: frontend #16 -> backend #11 -> frontend #17 -> backend #12 -> backend #13 -> frontend #18. The subscription UI requires #13's endpoints. This document records implementation/review evidence, not a new completion percentage or adviser acceptance.

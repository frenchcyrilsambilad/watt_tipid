# Savings Report review — 31 October 2026

PR #22 separates billed totals from daily use and adds a three-part mathematical decomposition. The local sample is internally consistent: 36 days / 432 kWh / PHP 5,400.00 versus 27 days / 195 kWh / PHP 2,511.28 produces period -1350.00, daily use -1612.50, effective-cost contribution +73.78 and total -2888.72. This sample is different from the original screenshot's bill records even though the total reduction is the same; calculate the report from the actual selected records.

## Calculation review fix

Independently rounded component labels could miss the total by one cent. Reproduction: 27 days, 123 kWh, PHP 1234.56 versus 28 days, 113 kWh, PHP 1178.91 produced displayed parts +45.72, -146.10, +44.72 = -55.66, whereas the displayed bill difference is -55.65.

The full-precision fields are retained. New `displayEffects` values round to integer centavos and assign any rounding residual to the component with the largest rounding error in the needed direction. The chart consumes those presentation values, including their total. This is display reconciliation, not a change to stored bills or a new causal model. Four added checks cover the reproduced mismatch, period-only reductions, opposing bill/daily-use trends and 48 combinations of signs/day counts/amounts. All 39 frontend tests, TypeScript and report lint pass.

## Presentation corrections still needed

The design remains Lance's work. Before release, revise the wording that says only daily use “reflects your habits.” Average daily consumption can also vary with household occupancy, weather, equipment and activity. It is a period-normalized consumption measure, not proof that habits, AI advice or WattTipid caused the change.

Suggested chart explanation: “Left lowers the calculated bill difference; right raises it. Daily use compares average consumption, which can also change with weather and household activity.” Keep the words concise and visible in print.

The chart/table currently call amount due / kWh “Price per kWh.” Use a label such as “Effective cost per kWh” and explain it is the recorded amount due divided by kWh, including charges/adjustments. It is not necessarily the utility tariff or a change solely in its energy price. Describe the three bars as a calculated breakdown using the order days → daily use → effective cost, not a unique measurement of real-world causes.

Also recommended from the original handoff: show the two providers and caution when providers differ or periods overlap, rather than claiming that day normalization alone makes bills equivalent. No new layout is prescribed by this review.

## Evidence and release state

The original head's Vercel preview passed. Desktop, mobile emulation and one-page A4 results are teammate-reported. No independent browser/PDF check was performed because local browser control is disabled and the screenshots/PDF were not supplied with this message. Keep PR #22 a draft while the presentation corrections are completed. No production merge or deployment is part of this review.

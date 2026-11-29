# Invoice and checkout totals

Checkout calculates GST after apportioning the coupon discount across HSN lines.
The invoice uses the saved billed amounts and the checkout calculation for its
line GST. Older orders store aggregate GST rather than per-line tax. If the
current calculation disagrees with the saved aggregates, the invoice shows the
billed amounts and omits the line GST figures.

Run `node --test` to verify checkout pricing, invoice rendering and reconciliation
with in-memory orders.

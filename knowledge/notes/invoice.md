# Invoice and checkout totals

Checkout calculates GST after apportioning the coupon discount across HSN lines.
The printable invoice recalculates GST on gross lines and uses the default rate
when the saved line has no explicit rate. Its percentage discount uses the
tax-inclusive subtotal and does not apply the checkout cap.

Run `node --test` to check the current checkout, invoice and reconciliation
behavior with in-memory orders. Reconciliation can flag a GST difference even
when the invoice and ledger totals match.

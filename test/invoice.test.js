const assert = require('node:assert/strict');
const { test } = require('node:test');
const invoice = require('../lib/invoice');
const orders = require('../lib/orders');
const pricing = require('../lib/pricing');
const reports = require('../lib/reports');

const rice = { id: 1, sku: 'RICE', name: 'Rice', hsn: '1006', price: 500, qty: 2 };
const ghee = { id: 2, sku: 'GHEE', name: 'Ghee', hsn: '0405', price: 1000, qty: 1 };
const tea = { id: 3, sku: 'TEA', name: 'Tea', hsn: '0902', price: 500, qty: 1 };

function addBilledOrder(db, items, coupon = '') {
  return orders.add(db, {
    items,
    coupon,
    date: '17/11/2021',
    ...pricing.computeTotals(items, coupon)
  });
}

test('checkout caps SAVE10 and calculates line GST on discounted HSN amounts', () => {
  const { lines, ...totals } = pricing.computeTotals([rice, ghee], 'SAVE10');

  assert.deepEqual(totals, {
    subtotal: 2000, discount: 150, taxable: 1850,
    tax: 157.25, cgst: 78.63, sgst: 78.62, total: 2007.25
  });
  assert.deepEqual(lines.map(({ gstPercent, discount, taxable, tax }) => ({
    gstPercent, discount, taxable, tax
  })), [
    { gstPercent: 5, discount: 75, taxable: 925, tax: 46.25 },
    { gstPercent: 12, discount: 75, taxable: 925, tax: 111 }
  ]);
});

test('CURRENT BEHAVIOUR: invoice uses 18% on gross HSN lines and ignores the SAVE10 cap', () => {
  const order = addBilledOrder({ orders: [], nextOrderId: 1 }, [rice, ghee], 'SAVE10');
  const { rows, ...figures } = invoice.computeInvoiceFigures(order);

  assert.deepEqual(figures, {
    subtotal: 2000, discount: 236, tax: 360,
    cgst: 180, sgst: 180, total: 2124
  });
  assert.deepEqual(rows.map(({ gstPercent, lineTax }) => ({ gstPercent, lineTax })), [
    { gstPercent: 18, lineTax: 180 },
    { gstPercent: 18, lineTax: 180 }
  ]);
});

test('CURRENT BEHAVIOUR: printed invoice shows the recalculated total and warns about the difference', () => {
  const order = addBilledOrder({ orders: [], nextOrderId: 1 }, [rice, ghee], 'SAVE10');
  const html = invoice.render(order);

  assert.match(html, /CGST \+ SGST \(Total GST\)<\/td><td class="r">₹360\.00/);
  assert.match(html, /Invoice Total<\/td><td class="r">₹2124\.00/);
  assert.match(html, /differs from Order Ledger recorded total \(₹2007\.25\) by \+₹116\.75/);
});

test('CURRENT BEHAVIOUR: reconciliation flags a GST mismatch even when the totals match', () => {
  const db = { orders: [], nextOrderId: 1 };
  addBilledOrder(db, [tea], 'WELCOME');
  addBilledOrder(db, [tea]);
  addBilledOrder(db, [rice]).status = 'cancelled';

  const { rows, ...summary } = reports.getGstReconciliation(db);
  assert.deepEqual(summary, { totalChecked: 2, mismatchCount: 1, totalDelta: 0 });
  assert.deepEqual(rows.map(({ orderId, ledgerTax, invoiceTax, ledgerTotal, invoiceTotal, delta, matched }) => ({
    orderId, ledgerTax, invoiceTax, ledgerTotal, invoiceTotal, delta, matched
  })), [
    { orderId: 1, ledgerTax: 85.5, invoiceTax: 90, ledgerTotal: 560.5, invoiceTotal: 560.5, delta: 0, matched: false },
    { orderId: 2, ledgerTax: 90, invoiceTax: 90, ledgerTotal: 590, invoiceTotal: 590, delta: 0, matched: true }
  ]);
});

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

test('printed invoice shows billed GST and total', () => {
  const order = addBilledOrder({ orders: [], nextOrderId: 1 }, [rice, ghee], 'SAVE10');
  const html = invoice.render(order);

  assert.match(html, /CGST \+ SGST \(Total GST\)<\/td><td class="r">₹157\.25/);
  assert.match(html, /Invoice Total<\/td><td class="r">₹2007\.25/);
  assert.doesNotMatch(html, /<div class="warn-box">/);
});

test('reconciliation matches the discounted invoice and skips cancelled orders', () => {
  const db = { orders: [], nextOrderId: 1 };
  addBilledOrder(db, [tea], 'WELCOME');
  addBilledOrder(db, [rice]).status = 'cancelled';

  const { rows, ...summary } = reports.getGstReconciliation(db);
  assert.deepEqual(summary, { totalChecked: 1, mismatchCount: 0, totalDelta: 0 });
  const { ledgerTax, invoiceTax, ledgerTotal, invoiceTotal, matched } = rows[0];
  assert.deepEqual({ ledgerTax, invoiceTax, ledgerTotal, invoiceTotal, matched }, {
    ledgerTax: 85.5, invoiceTax: 85.5, ledgerTotal: 560.5, invoiceTotal: 560.5, matched: true
  });
});

test('invoice preserves historical billed amounts when line GST cannot be reconstructed', () => {
  const order = { items: [rice], subtotal: 1000, discount: 0, tax: 100, total: 1100 };
  const figures = invoice.computeInvoiceFigures(order);

  assert.equal(figures.total, 1100);
  assert.equal(figures.tax, 100);
  assert.equal(figures.rows[0].lineTax, null);
  assert.match(invoice.render(order), /Line GST cannot be reconstructed/);
});

test('invoice total and GST breakdown match the billed order', () => {
  const items = [rice, ghee];
  const order = addBilledOrder({ orders: [], nextOrderId: 1 }, items, 'SAVE10');
  const figures = invoice.computeInvoiceFigures(order);

  assert.deepEqual({
    total: figures.total,
    tax: figures.tax,
    cgst: figures.cgst,
    sgst: figures.sgst,
    lines: figures.rows.map(({ gstPercent, lineTax }) => [gstPercent, lineTax])
  }, {
    total: 2007.25,
    tax: 157.25,
    cgst: 78.63,
    sgst: 78.62,
    lines: [[5, 46.25], [12, 111]]
  });
});

const test = require('node:test');
const assert = require('node:assert/strict');
const invoice = require('../lib/invoice');
const pricing = require('../lib/pricing');

function figuresFor(order) {
  const { rows, ...invoiceTotals } = invoice.computeInvoiceFigures(order);
  const { taxable, lines, ...checkoutTotals } = pricing.computeTotals(order.items, order.coupon);

  return {
    invoiceTotals,
    invoiceGst: rows.map(({ gstPercent, lineTax }) => [gstPercent, lineTax]),
    checkoutTotals,
    checkoutGst: lines.map(({ gstPercent, tax }) => [gstPercent, tax])
  };
}

test('invoice matches checkout for mixed HSN slabs and capped SAVE10', () => {
  const order = {
    coupon: 'SAVE10',
    items: [
      { name: 'Rice', price: 620, qty: 2, hsn: '1006' },
      { name: 'Ghee', price: 1000, qty: 1, hsn: '0405' }
    ]
  };

  const { invoiceTotals, invoiceGst, checkoutTotals, checkoutGst } = figuresFor(order);
  assert.equal(checkoutTotals.discount, 150);
  assert.deepEqual(checkoutGst, [[5, 57.85], [12, 111.96]]);
  assert.deepEqual({ totals: invoiceTotals, lines: invoiceGst }, {
    totals: checkoutTotals,
    lines: checkoutGst
  });
});

test('CURRENT BEHAVIOUR: #1001 invoices items at their 5% and 12% HSN slabs', () => {
  // Omit gstRate to model saved lines that carry HSN alone.
  const order = {
    coupon: '',
    items: [
      { name: 'Rice', price: 100, qty: 2, hsn: '1006' },
      { name: 'Ghee', price: 300, qty: 1, hsn: '0405' }
    ]
  };

  assert.deepEqual(figuresFor(order), {
    invoiceTotals: { subtotal: 500, discount: 0, tax: 46, cgst: 23, sgst: 23, total: 546 },
    invoiceGst: [[5, 10], [12, 36]],
    checkoutTotals: { subtotal: 500, discount: 0, tax: 46, cgst: 23, sgst: 23, total: 546 },
    checkoutGst: [[5, 10], [12, 36]]
  });
});

test('CURRENT BEHAVIOUR: #1002 applies SAVE10 before GST on the invoice', () => {
  const order = {
    coupon: 'SAVE10',
    items: [{ name: 'Tea', price: 300, qty: 2, hsn: '0902' }]
  };

  assert.deepEqual(figuresFor(order), {
    invoiceTotals: { subtotal: 600, discount: 60, tax: 97.2, cgst: 48.6, sgst: 48.6, total: 637.2 },
    invoiceGst: [[18, 97.2]],
    checkoutTotals: { subtotal: 600, discount: 60, tax: 97.2, cgst: 48.6, sgst: 48.6, total: 637.2 },
    checkoutGst: [[18, 97.2]]
  });
});

test('CURRENT BEHAVIOUR: #1004 caps SAVE10 at 150 on the invoice', () => {
  const order = {
    coupon: 'SAVE10',
    items: [{ name: 'Tea', price: 560, qty: 4, hsn: '0902' }]
  };

  assert.deepEqual(figuresFor(order), {
    invoiceTotals: { subtotal: 2240, discount: 150, tax: 376.2, cgst: 188.1, sgst: 188.1, total: 2466.2 },
    invoiceGst: [[18, 376.2]],
    checkoutTotals: { subtotal: 2240, discount: 150, tax: 376.2, cgst: 188.1, sgst: 188.1, total: 2466.2 },
    checkoutGst: [[18, 376.2]]
  });
});

test('CURRENT BEHAVIOUR: #1008 matches checkout for 18% items without a coupon', () => {
  const order = {
    coupon: '',
    items: [
      { name: 'Tea', price: 100, qty: 2, hsn: '0902' },
      { name: 'Coffee', price: 300, qty: 1, hsn: '0901', gstRate: 18 }
    ]
  };

  assert.deepEqual(figuresFor(order), {
    invoiceTotals: { subtotal: 500, discount: 0, tax: 90, cgst: 45, sgst: 45, total: 590 },
    invoiceGst: [[18, 36], [18, 54]],
    checkoutTotals: { subtotal: 500, discount: 0, tax: 90, cgst: 45, sgst: 45, total: 590 },
    checkoutGst: [[18, 36], [18, 54]]
  });
});

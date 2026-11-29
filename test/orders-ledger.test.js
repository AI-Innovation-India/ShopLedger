const test = require('node:test');
const assert = require('node:assert/strict');
const dates = require('../lib/dates');
const ledger = require('../lib/ledger');
const orders = require('../lib/orders');

const history = {
  orders: [
    { id: 1, date: '15/03/2022' },
    { id: 2, date: '30/01/2022' },
    { id: 3, date: '28/12/2021' }
  ]
};

function customerDb() {
  return {
    customers: [{ id: 1, name: 'Meera', totalBilled: 2432.01, totalSettled: 1200, balance: 1232.01 }],
    settlements: [],
    nextSettlementId: 1
  };
}

test('history uses chronological dates and a string payment reduces Meera’s balance', () => {
  const payment = ledger.recordSettlement(customerDb(), 1, '500');
  const filters = { from: '2022-01-30', to: '2022-03-15' };

  assert.deepEqual({
    history: orders.list(history).map(order => order.id),
    filtered: orders.list(history, filters).map(order => order.id),
    totalSettled: payment.customer.totalSettled,
    balance: payment.customer.balance
  }, {
    history: [1, 2, 3],
    filtered: [1, 2],
    totalSettled: 1700,
    balance: 732.01
  });

  const sameDay = { orders: [...history.orders, { id: 4, date: '15/03/2022' }] };
  assert.deepEqual(orders.list(sameDay).map(order => order.id), [4, 1, 2, 3]);
  assert.deepEqual(orders.list(history, { to: 'invalid' }).map(order => order.id), [1, 2, 3]);
});

test('CURRENT BEHAVIOUR: order history sorts newest dates first', () => {
  assert.deepEqual(orders.list(history).map(order => order.id), [1, 2, 3]);
});

test('CURRENT BEHAVIOUR: March filter excludes January and December', () => {
  const filters = { from: '2022-03-01', to: '2022-03-31' };
  assert.deepEqual(orders.list(history, filters).map(order => order.id), [1]);
});

test('CURRENT BEHAVIOUR: normalizeDateKey returns day-first date strings', () => {
  assert.equal(dates.normalizeDateKey(' 2022-03-15 '), '15/03/2022');
  assert.equal(dates.normalizeDateKey(' 30/01/2022 '), '30/01/2022');
  assert.equal(dates.normalizeDateKey(''), '');
});

test('CURRENT BEHAVIOUR: numeric settlement reduces the balance by 500', () => {
  const db = customerDb();
  const result = ledger.recordSettlement(db, 1, 500);
  assert.equal(result.ok, true);
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(result.customer.balance, 732.01);
  assert.equal(result.settlement.amount, 500);
  assert.deepEqual(db.settlements, [result.settlement]);
});

test('CURRENT BEHAVIOUR: string settlement adds 500 to totalSettled', () => {
  const db = customerDb();
  const result = ledger.recordSettlement(db, 1, '500');
  assert.equal(result.ok, true);
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(result.customer.balance, 732.01);
  assert.equal(result.settlement.amount, 500);
});

for (const amount of [0, -500]) {
  test(`CURRENT BEHAVIOUR: settlement rejects ${amount} without changing the ledger`, () => {
    const db = customerDb();
    const result = ledger.recordSettlement(db, 1, amount);
    assert.deepEqual(result, { ok: false, error: 'Settlement amount must be greater than zero' });
    assert.deepEqual(db, customerDb());
  });
}

test('CURRENT BEHAVIOUR: non-numeric settlement is rejected without changing the ledger', () => {
  const db = customerDb();
  const result = ledger.recordSettlement(db, 1, 'invalid');
  assert.deepEqual(result, { ok: false, error: 'Settlement amount must be greater than zero' });
  assert.deepEqual(db, customerDb());
});

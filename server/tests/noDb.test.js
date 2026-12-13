// Tests that need no database: they run anywhere (CI, offline sandboxes).
const { test } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const Expense = require('../src/models/Expense');
const app = require('../src/app');

test('health and categories endpoints', async () => {
  assert.equal((await request(app).get('/api/health')).body.status, 'ok');
  const cats = (await request(app).get('/api/categories')).body;
  assert.ok(cats.includes('Food'));
});

test('model validation rejects bad input without touching the DB', () => {
  const err = new Expense({ title: 'x', amount: -1, category: 'Nope' }).validateSync();
  assert.ok(err.errors.title && err.errors.amount && err.errors.category);
});

test('model validation accepts good input and trims', () => {
  const e = new Expense({ title: '  Lunch ', amount: 9.99, category: 'Food' });
  assert.equal(e.validateSync(), undefined);
  assert.equal(e.title, 'Lunch');
});

test('bad id is rejected before any query; bad JSON gives 400; unknown route 404', async () => {
  assert.equal((await request(app).delete('/api/expenses/abc')).status, 400);
  assert.equal((await request(app).put('/api/expenses/abc').send({})).status, 400);
  assert.equal((await request(app).post('/api/expenses').set('Content-Type', 'application/json').send('{bad')).status, 400);
  assert.equal((await request(app).get('/api/nope')).status, 404);
});

test('invalid date filter returns 400 before querying', async () => {
  assert.equal((await request(app).get('/api/expenses?from=garbage')).status, 400);
});

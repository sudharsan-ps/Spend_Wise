const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../src/app');
const Expense = require('../src/models/Expense');

let mongod;
before(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
});
after(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});
beforeEach(() => Expense.deleteMany({}));

const valid = { title: 'Lunch', amount: 12.5, category: 'Food', date: '2026-12-01' };

test('POST creates an expense', async () => {
  const res = await request(app).post('/api/expenses').send(valid);
  assert.equal(res.status, 201);
  assert.equal(res.body.title, 'Lunch');
  assert.equal(await Expense.countDocuments(), 1);
});

test('POST rejects invalid data with field details', async () => {
  const res = await request(app).post('/api/expenses').send({ title: 'a', amount: -5, category: 'Nope' });
  assert.equal(res.status, 400);
  assert.ok(res.body.details.title && res.body.details.amount && res.body.details.category);
  assert.equal(await Expense.countDocuments(), 0);
});

test('POST rejects malformed JSON', async () => {
  const res = await request(app).post('/api/expenses').set('Content-Type', 'application/json').send('{bad');
  assert.equal(res.status, 400);
});

test('GET lists newest first and filters by category / date range / search', async () => {
  await Expense.create([
    { ...valid, date: '2026-11-01' },
    { title: 'Bus pass', amount: 40, category: 'Transport', date: '2026-12-05' },
    { title: 'Dinner', amount: 30, category: 'Food', date: '2026-12-10' },
  ]);
  let res = await request(app).get('/api/expenses');
  assert.deepEqual(res.body.map((e) => e.title), ['Dinner', 'Bus pass', 'Lunch']);
  res = await request(app).get('/api/expenses?category=Food&from=2026-12-01&to=2026-12-10');
  assert.deepEqual(res.body.map((e) => e.title), ['Dinner']);
  res = await request(app).get('/api/expenses?q=bus');
  assert.equal(res.body.length, 1);
  res = await request(app).get('/api/expenses?from=garbage');
  assert.equal(res.status, 400);
});

test('PUT updates and validates; 404 and bad id handled', async () => {
  const { _id } = await Expense.create(valid);
  let res = await request(app).put(`/api/expenses/${_id}`).send({ amount: 20 });
  assert.equal(res.status, 200);
  assert.equal(res.body.amount, 20);
  res = await request(app).put(`/api/expenses/${_id}`).send({ amount: 0 });
  assert.equal(res.status, 400);
  res = await request(app).put(`/api/expenses/${new mongoose.Types.ObjectId()}`).send({ amount: 5 });
  assert.equal(res.status, 404);
  res = await request(app).put('/api/expenses/not-an-id').send({ amount: 5 });
  assert.equal(res.status, 400);
});

test('DELETE removes the expense', async () => {
  const { _id } = await Expense.create(valid);
  let res = await request(app).delete(`/api/expenses/${_id}`);
  assert.equal(res.status, 204);
  assert.equal(await Expense.countDocuments(), 0);
  res = await request(app).delete(`/api/expenses/${_id}`);
  assert.equal(res.status, 404);
});

test('GET /summary aggregates totals', async () => {
  await Expense.create([
    { ...valid, amount: 10.1 },
    { ...valid, amount: 20.2 },
    { title: 'Bus', amount: 5, category: 'Transport', date: '2026-11-15' },
  ]);
  const res = await request(app).get('/api/expenses/summary');
  assert.equal(res.body.total, 35.3);
  assert.equal(res.body.count, 3);
  assert.equal(res.body.byCategory[0].category, 'Food');
  assert.deepEqual(res.body.byMonth.map((m) => m.month), ['2026-11', '2026-12']);
});

test('unknown route returns JSON 404', async () => {
  const res = await request(app).get('/api/nope');
  assert.equal(res.status, 404);
  assert.ok(res.body.error);
});

const mongoose = require('mongoose');
const Expense = require('../models/Expense');
const { ApiError } = require('../middleware/errorHandler');

const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

const pick = (body) => {
  const out = {};
  for (const k of ['title', 'amount', 'category', 'date', 'note']) if (body[k] !== undefined) out[k] = body[k];
  return out;
};

const requireId = (id) => {
  if (!mongoose.isValidObjectId(id)) throw new ApiError(400, 'Invalid expense id');
};

// Builds a Mongo filter from ?category=&from=&to=&q=
const buildFilter = ({ category, from, to, q }) => {
  const filter = {};
  if (category) filter.category = category;
  if (from || to) {
    filter.date = {};
    if (from) {
      const d = new Date(from);
      if (isNaN(d)) throw new ApiError(400, 'Invalid "from" date');
      filter.date.$gte = d;
    }
    if (to) {
      const d = new Date(to);
      if (isNaN(d)) throw new ApiError(400, 'Invalid "to" date');
      d.setUTCHours(23, 59, 59, 999);
      filter.date.$lte = d;
    }
  }
  if (q) filter.title = { $regex: String(q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
  return filter;
};

exports.list = asyncHandler(async (req, res) => {
  const filter = buildFilter(req.query);
  const expenses = await Expense.find(filter).sort({ date: -1, createdAt: -1 });
  res.json(expenses);
});

exports.create = asyncHandler(async (req, res) => {
  const expense = await Expense.create(pick(req.body));
  res.status(201).json(expense);
});

exports.update = asyncHandler(async (req, res) => {
  requireId(req.params.id);
  const expense = await Expense.findByIdAndUpdate(req.params.id, pick(req.body), { new: true, runValidators: true });
  if (!expense) throw new ApiError(404, 'Expense not found');
  res.json(expense);
});

exports.remove = asyncHandler(async (req, res) => {
  requireId(req.params.id);
  const expense = await Expense.findByIdAndDelete(req.params.id);
  if (!expense) throw new ApiError(404, 'Expense not found');
  res.status(204).end();
});

// Totals per category + monthly totals + overall, honouring the same filters.
exports.summary = asyncHandler(async (req, res) => {
  const match = buildFilter(req.query);
  const [byCategory, byMonth, overall] = await Promise.all([
    Expense.aggregate([{ $match: match }, { $group: { _id: '$category', total: { $sum: '$amount' }, count: { $sum: 1 } } }, { $sort: { total: -1 } }]),
    Expense.aggregate([{ $match: match }, { $group: { _id: { $dateToString: { format: '%Y-%m', date: '$date' } }, total: { $sum: '$amount' } } }, { $sort: { _id: 1 } }]),
    Expense.aggregate([{ $match: match }, { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } }]),
  ]);
  const round = (n) => Math.round(n * 100) / 100;
  res.json({
    total: round(overall[0]?.total || 0),
    count: overall[0]?.count || 0,
    byCategory: byCategory.map((c) => ({ category: c._id, total: round(c.total), count: c.count })),
    byMonth: byMonth.map((m) => ({ month: m._id, total: round(m.total) })),
  });
});

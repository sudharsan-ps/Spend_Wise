const mongoose = require('mongoose');

const CATEGORIES = ['Food', 'Transport', 'Housing', 'Utilities', 'Health', 'Entertainment', 'Shopping', 'Other'];

const expenseSchema = new mongoose.Schema(
  {
    title: { type: String, required: [true, 'Title is required'], trim: true, minlength: [2, 'Title must be at least 2 characters'], maxlength: [80, 'Title must be at most 80 characters'] },
    amount: { type: Number, required: [true, 'Amount is required'], min: [0.01, 'Amount must be greater than 0'], max: [10000000, 'Amount is too large'] },
    category: { type: String, enum: { values: CATEGORIES, message: 'Invalid category' }, default: 'Other' },
    date: { type: Date, required: [true, 'Date is required'], default: Date.now },
    note: { type: String, trim: true, maxlength: [200, 'Note must be at most 200 characters'], default: '' },
  },
  { timestamps: true }
);

expenseSchema.index({ date: -1 });
expenseSchema.index({ category: 1, date: -1 });

module.exports = mongoose.model('Expense', expenseSchema);
module.exports.CATEGORIES = CATEGORIES;

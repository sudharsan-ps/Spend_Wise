const express = require('express');
const cors = require('cors');
const expenses = require('./routes/expenses');
const { notFound, errorHandler } = require('./middleware/errorHandler');
const { CATEGORIES } = require('./models/Expense');

const app = express();
app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173' }));
app.use(express.json({ limit: '10kb' }));

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
app.get('/api/categories', (req, res) => res.json(CATEGORIES));
app.use('/api/expenses', expenses);

app.use(notFound);
app.use(errorHandler);

module.exports = app;

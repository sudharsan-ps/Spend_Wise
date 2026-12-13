const router = require('express').Router();
const c = require('../controllers/expenseController');

router.get('/summary', c.summary); // must precede /:id
router.route('/').get(c.list).post(c.create);
router.route('/:id').put(c.update).delete(c.remove);

module.exports = router;

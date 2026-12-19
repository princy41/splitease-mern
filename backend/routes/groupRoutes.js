const express = require('express');
const router = express.Router();
const {
  getGroups,
  createGroup,
  getGroupDetails,
  addExpense,
  updateExpense,
  deleteExpense,
  deleteGroup,
} = require('../controllers/groupController');

router.route('/').get(getGroups).post(createGroup);
router.route('/:id').get(getGroupDetails).delete(deleteGroup);
router.route('/:id/expenses').post(addExpense);
router.route('/:id/expenses/:expenseId').put(updateExpense).delete(deleteExpense);

module.exports = router;
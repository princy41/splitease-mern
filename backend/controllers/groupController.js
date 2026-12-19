const Group = require('../models/Group');
const Expense = require('../models/Expense');
const simplifyDebts = require('../utils/debtSimplifier');

// @desc Get all groups
exports.getGroups = async (req, res, next) => {
  try {
    const groups = await Group.find().sort({ createdAt: -1 });
    res.json(groups);
  } catch (err) {
    next(err);
  }
};

// @desc Create a new group
exports.createGroup = async (req, res, next) => {
  try {
    const { name, members } = req.body;
    const cleanMembers = [...new Set(members.map((m) => m.trim()).filter(Boolean))];
    const group = await Group.create({ name, members: cleanMembers });
    res.status(201).json(group);
  } catch (err) {
    next(err);
  }
};

// @desc Get single group with expenses & settlement summary
exports.getGroupDetails = async (req, res, next) => {
  try {
    const group = await Group.findById(req.params.id);
    if (!group) {
      res.status(404);
      throw new Error('Group not found');
    }

    const expenses = await Expense.find({ groupId: group._id }).sort({ createdAt: -1 });
    const { balances, transactions } = simplifyDebts(group.members, expenses);

    res.json({
      group,
      expenses,
      balances,
      settlements: transactions,
      totalSpent: expenses.reduce((sum, e) => sum + e.amount, 0),
    });
  } catch (err) {
    next(err);
  }
};

// @desc Add expense to a group
exports.addExpense = async (req, res, next) => {
  try {
    const { description, amount, paidBy, splitBetween } = req.body;
    const group = await Group.findById(req.params.id);
    if (!group) {
      res.status(404);
      throw new Error('Group not found');
    }

    if (!group.members.includes(paidBy)) {
      res.status(400);
      throw new Error('Payer must be a member of the group');
    }

    const expense = await Expense.create({
      groupId: group._id,
      description,
      amount: Number(amount),
      paidBy,
      splitBetween,
    });

    res.status(201).json(expense);
  } catch (err) {
    next(err);
  }
};

// @desc Delete an expense
exports.deleteExpense = async (req, res, next) => {
  try {
    const expense = await Expense.findByIdAndDelete(req.params.expenseId);
    if (!expense) {
      res.status(404);
      throw new Error('Expense not found');
    }
    res.json({ message: 'Expense deleted successfully' });
  } catch (err) {
    next(err);
  }
};

// @desc Update an expense
exports.updateExpense = async (req, res, next) => {
  try {
    const { description, amount, paidBy, splitBetween } = req.body;

    // Validate group exists
    const group = await Group.findById(req.params.id);
    if (!group) {
      res.status(404);
      throw new Error('Group not found');
    }

    // Validate description is provided
    if (!description || typeof description !== 'string') {
      res.status(400);
      throw new Error('Description is required');
    }

    // Validate amount > 0
    if (amount === undefined || Number(amount) <= 0) {
      res.status(400);
      throw new Error('Amount must be greater than 0');
    }

    // Validate paidBy is a group member
    if (!paidBy || !group.members.includes(paidBy)) {
      res.status(400);
      throw new Error('Payer must be a member of the group');
    }

    // Validate splitBetween has at least one member
    if (!Array.isArray(splitBetween) || splitBetween.length < 1) {
      res.status(400);
      throw new Error('Select at least one member to split with');
    }

    // Validate the expense exists within the group
    const expense = await Expense.findOne({
      _id: req.params.expenseId,
      groupId: group._id,
    });
    if (!expense) {
      res.status(404);
      throw new Error('Expense not found');
    }

    // Update the expense (runValidators validates the update against the schema)
    const updated = await Expense.findOneAndUpdate(
      { _id: expense._id, groupId: group._id },
      { $set: { description, amount: Number(amount), paidBy, splitBetween } },
      { new: true, runValidators: true }
    );

    if (!updated) {
      res.status(404);
      throw new Error('Expense not found');
    }

    res.json(updated);
  } catch (err) {
    next(err);
  }
};

// @desc Delete a group and its expenses
exports.deleteGroup = async (req, res, next) => {
  try {
    const group = await Group.findByIdAndDelete(req.params.id);
    if (!group) {
      res.status(404);
      throw new Error('Group not found');
    }
    await Expense.deleteMany({ groupId: req.params.id });
    res.json({ message: 'Group and its expenses deleted' });
  } catch (err) {
    next(err);
  }
};
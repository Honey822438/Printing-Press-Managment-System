const Cashbook = require('../models/Cashbook');

const getCashbook = async (req, res) => {
  const entries = await Cashbook.find().sort({ date: -1 }).populate('clientId', 'name');
  const totalIncome = entries.filter(e => e.type === 'income').reduce((sum, e) => sum + e.amount, 0);
  const totalExpense = entries.filter(e => e.type === 'expense').reduce((sum, e) => sum + e.amount, 0);
  const balance = totalIncome - totalExpense;
  res.json({ entries, totalIncome, totalExpense, balance });
};

const createCashbookEntry = async (req, res) => {
  const entry = new Cashbook(req.body);
  const createdEntry = await entry.save();
  res.status(201).json(createdEntry);
};

const updateCashbookEntry = async (req, res) => {
  const entry = await Cashbook.findById(req.params.id);
  if (entry) {
    Object.assign(entry, req.body);
    const updatedEntry = await entry.save();
    res.json(updatedEntry);
  } else {
    res.status(404).json({ message: 'Entry not found' });
  }
};

const deleteCashbookEntry = async (req, res) => {
  const entry = await Cashbook.findById(req.params.id);
  if (entry) {
    await Cashbook.findByIdAndDelete(req.params.id);
    res.json({ message: 'Entry removed' });
  } else {
    res.status(404).json({ message: 'Entry not found' });
  }
};

module.exports = {
  getCashbook,
  createCashbookEntry,
  updateCashbookEntry,
  deleteCashbookEntry,
};

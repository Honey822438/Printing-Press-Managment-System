const Advance = require('../models/Advance');

const getAdvances = async (req, res) => {
  const { employeeId } = req.query;
  let query = {};
  if (employeeId) query.employeeId = employeeId;
  const advances = await Advance.find(query).populate('employeeId', 'name');
  res.json(advances);
};

const createAdvance = async (req, res) => {
  const advance = new Advance(req.body);
  const createdAdvance = await advance.save();
  res.status(201).json(createdAdvance);
};

const updateAdvance = async (req, res) => {
  const advance = await Advance.findById(req.params.id);
  if (advance) {
    Object.assign(advance, req.body);
    const updatedAdvance = await advance.save();
    res.json(updatedAdvance);
  } else {
    res.status(404).json({ message: 'Advance not found' });
  }
};

const deleteAdvance = async (req, res) => {
  const advance = await Advance.findById(req.params.id);
  if (advance) {
    await Advance.findByIdAndDelete(req.params.id);
    res.json({ message: 'Advance removed' });
  } else {
    res.status(404).json({ message: 'Advance not found' });
  }
};

module.exports = {
  getAdvances,
  createAdvance,
  updateAdvance,
  deleteAdvance,
};

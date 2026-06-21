const mongoose = require('mongoose');

const salarySchema = new mongoose.Schema({
  employeeId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Employee',
    required: true,
  },
  month: {
    type: String,
    required: true,
  },
  year: {
    type: Number,
    required: true,
  },
  basicSalary: {
    type: Number,
    required: true,
  },
  overtimeAmount: {
    type: Number,
    required: true,
  },
  teaAllowance: {
    type: Number,
    required: true,
  },
  advanceDeduction: {
    type: Number,
    required: true,
  },
  finalSalary: {
    type: Number,
    required: true,
  },
}, {
  timestamps: true,
});

module.exports = mongoose.model('Salary', salarySchema);

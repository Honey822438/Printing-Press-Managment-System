const mongoose = require('mongoose');

const cashbookSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['income', 'expense'],
    required: true,
  },
  amount: {
    type: Number,
    required: true,
  },
  date: {
    type: Date,
    required: true,
  },
  description: {
    type: String,
    required: true,
  },
  isOrder: {
    type: Boolean,
    default: false,
  },
  clientId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Client',
  },
  paymentType: {
    type: String,
    enum: ['current', 'advance'],
    default: 'current',
  },
}, {
  timestamps: true,
});

module.exports = mongoose.model('Cashbook', cashbookSchema);

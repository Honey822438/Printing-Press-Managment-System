const mongoose = require('mongoose');

const clientSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
  },
  contact: {
    type: String,
    required: true,
  },
  details: {
    type: String,
  },
}, {
  timestamps: true,
});

module.exports = mongoose.model('Client', clientSchema);

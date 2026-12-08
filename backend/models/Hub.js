const mongoose = require('mongoose');

const hubSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Hub name is required'],
      trim: true,
    },
    code: {
      type: String,
      required: [true, 'Hub code is required'],
      unique: true,
      uppercase: true,
      trim: true,
      match: [/^[A-Z]{3,6}$/, 'Hub code must be 3 to 6 uppercase letters'],
    },
    city: {
      type: String,
      required: [true, 'City is required'],
      trim: true,
    },
    isOperational: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Hub', hubSchema);

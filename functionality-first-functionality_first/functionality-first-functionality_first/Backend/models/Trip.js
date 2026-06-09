const mongoose = require('mongoose');

const PackageSchema = new mongoose.Schema({
  id: String,
  name: String,
  price: String,
  currency: String,
  inventory: String,
  deposit: String,
  earlyBird: String,
});

const DaySchema = new mongoose.Schema({
  id: String,
  title: String,
  description: String,
});

const TripSchema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  status: { type: String, default: 'upcoming' },
  tags: { type: [String], default: [] },
  basics: {
    title: { type: String, required: true },
    destination: { type: String, required: true },
    start: String,
    end: String,
    description: String,
    cover: String,
  },
  packages: [PackageSchema],
  days: [DaySchema],
  checkout: {
    onlinePayments: Boolean,
    requireDeposit: Boolean,
    depositPct: String,
    terms: String,
    cancellation: String,
    requireAgreement: Boolean,
  },
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('Trip', TripSchema);

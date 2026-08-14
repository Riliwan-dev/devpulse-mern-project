const mongoose = require('mongoose');

const SprintSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Sprint name is required'],
      trim: true
    },
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: true
    },
    goal: {
      type: String,
      trim: true,
      default: ''
    },
    startDate: {
      type: Date,
      required: [true, 'Start date is required']
    },
    endDate: {
      type: Date,
      required: [true, 'End date is required']
    },
    status: {
      type: String,
      enum: ['planned', 'active', 'completed'],
      default: 'planned'
    },
    committedPoints: {
      type: Number,
      default: 0
    },
    completedPoints: {
      type: Number,
      default: 0
    },
    retrospective: {
      wentWell: { type: String, default: '' },
      toImprove: { type: String, default: '' },
      actionItems: { type: String, default: '' }
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    }
  },
  { timestamps: true }
);

SprintSchema.virtual('durationDays').get(function () {
  if (!this.startDate || !this.endDate) return 0;
  return Math.ceil((this.endDate - this.startDate) / (1000 * 60 * 60 * 24));
});

SprintSchema.set('toJSON', { virtuals: true });
SprintSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Sprint', SprintSchema);

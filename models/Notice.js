const mongoose = require('mongoose');

const NoticeSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true
  },
  content: {
    type: String,
    required: true
  },
  postedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  category: {
    type: String,
    enum: ['exams', 'timetable', 'events', 'general'],
    default: 'general',
    index: true
  },
  priority: {
    type: String,
    enum: ['normal', 'high', 'urgent'],
    default: 'normal',
    index: true
  },
  link: {
    type: String,
    default: null
  },
  views: {
    type: Number,
    default: 0
  },
  viewedBy: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  datePosted: {
    type: Date,
    default: Date.now,
    index: true
  },
  scheduledDate: {
    type: Date,
    default: null
  },
  isPublished: {
    type: Boolean,
    default: true
  },
  expiryDate: {
    type: Date,
    required: true
  }
});

// Compound indexes
NoticeSchema.index({ category: 1, datePosted: -1 });
NoticeSchema.index({ priority: 1, datePosted: -1 });

// TTL index for automatic deletion
NoticeSchema.index({ expiryDate: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model('Notice', NoticeSchema);

import mongoose from 'mongoose';

const videoSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    originalName: {
      type: String,
      required: true,
    },
    filename: {
      type: String,
      required: true,
      unique: true,
    },
    processedFilename: {
      type: String,
      default: null,
    },
    mimeType: {
      type: String,
      required: true,
    },
    size: {
      type: Number,
      required: true,
    },
    durationSeconds: {
      type: Number,
      default: 0,
    },
    status: {
      type: String,
      enum: ['uploaded', 'validating', 'stored', 'analyzing', 'optimizing', 'completed', 'failed'],
      default: 'uploaded',
    },
    progress: {
      type: Number,
      default: 0,
    },
    sensitivity: {
      type: String,
      enum: ['pending', 'safe', 'flagged'],
      default: 'pending',
    },
    sensitivityReason: {
      type: String,
      default: 'Pending analysis',
    },
    uploader: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    tenantId: {
      type: String,
      required: true,
      index: true,
    },
    streamReady: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  },
);

export const Video = mongoose.model('Video', videoSchema);

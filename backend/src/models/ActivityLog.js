import mongoose from 'mongoose';

const activityLogSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  action: { type: String, required: true },
  entityType: { type: String, required: true },
  entityId: { type: String },
  timestamp: { type: Date, default: Date.now }
});

activityLogSchema.index({ timestamp: -1 });
activityLogSchema.index({ userId: 1 });

export default mongoose.model('ActivityLog', activityLogSchema);

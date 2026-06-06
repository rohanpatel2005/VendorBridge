import mongoose from 'mongoose';

const quotationSchema = new mongoose.Schema({
  rfq: { type: mongoose.Schema.Types.ObjectId, ref: 'RFQ', required: true },
  vendor: { type: mongoose.Schema.Types.ObjectId, ref: 'Vendor', required: true },
  pricePerUnit: { type: Number, required: true, min: 0 },
  quantity: { type: Number, required: true, min: 1 },
  deliveryDays: { type: Number, required: true, min: 0 },
  taxAmount: { type: Number, default: 0 },
  totalAmount: { type: Number, required: true },
  notes: { type: String },
  attachments: [{ type: String }],
  status: { type: String, enum: ['draft', 'submitted', 'recommended', 'approved', 'rejected'], default: 'draft' },
  submittedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  submittedAt: { type: Date }
}, { timestamps: true });

quotationSchema.index({ rfq: 1 });
quotationSchema.index({ vendor: 1 });

export default mongoose.model('Quotation', quotationSchema);

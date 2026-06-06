import mongoose from 'mongoose';

const productItemSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
  },
  quantity: {
    type: Number,
    required: true,
    min: [1, 'Quantity must be at least 1'],
  },
  unit: {
    type: String,
    default: 'pcs',
    trim: true,
  },
});

const rfqSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'RFQ title is required'],
      trim: true,
    },
    description: {
      type: String,
      trim: true,
    },
    productItems: [productItemSchema],
    quantity: {
      type: Number,
      required: true,
      min: [1, 'Total quantity must be at least 1'],
    },
    attachments: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Attachment',
      },
    ],
    deadline: {
      type: Date,
      required: [true, 'RFQ deadline is required'],
    },
    assignedVendors: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Vendor',
      },
    ],
    recommendedQuotation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Quotation',
    },
    status: {
      type: String,
      enum: [
        'Draft',
        'Published',
        'Quotation Received',
        'Under Comparison',
        'Pending Approval',
        'Approved',
        'Rejected',
        'PO Generated',
        'Invoice Generated'
      ],
      default: 'Draft',
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes for performance
rfqSchema.index({ status: 1 });
rfqSchema.index({ createdAt: -1 });

const RFQ = mongoose.model('RFQ', rfqSchema);
export default RFQ;

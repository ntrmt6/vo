import mongoose, { Schema, Document, Model } from 'mongoose';

export interface ITransaction {
  amount: number;
  note?: string;
  type: 'credit' | 'payment';
  createdAt: Date;
}

export interface ICustomer extends Document {
  name: string;
  totalDue: number;
  history: ITransaction[];
  createdAt: Date;
  updatedAt: Date;
}

const TransactionSchema = new Schema<ITransaction>({
  amount: { type: Number, required: true },
  note: { type: String },
  type: { type: String, enum: ['credit', 'payment'], required: true },
  createdAt: { type: Date, default: Date.now },
});

const CustomerSchema = new Schema<ICustomer>(
  {
    name: {
      type: String,
      required: [true, 'Customer name is required'],
      trim: true,
      index: true,
    },
    totalDue: {
      type: Number,
      default: 0,
      min: 0,
    },
    history: [TransactionSchema],
  },
  {
    timestamps: true,
  }
);

CustomerSchema.index({ name: 'text' });

const Customer: Model<ICustomer> =
  mongoose.models.Customer || mongoose.model<ICustomer>('Customer', CustomerSchema);

export default Customer;

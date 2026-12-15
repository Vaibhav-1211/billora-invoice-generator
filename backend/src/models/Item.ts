import mongoose, { Document, Schema } from 'mongoose';

export interface IVariant {
  label: string;
  value: string;
}

export interface IItem extends Document {
  name: string;
  description: string;
  variants: IVariant[];
  basePrice: number;
  createdAt: Date;
}

const VariantSchema = new Schema<IVariant>({
  label: { type: String },
  value: { type: String },
});

const ItemSchema = new Schema<IItem>({
  name: { type: String, required: true, trim: true },
  description: { type: String, trim: true },
  variants: { type: [VariantSchema], default: [] },
  basePrice: { type: Number, required: true, min: 0 },
  createdAt: { type: Date, default: Date.now },
});

const Item = mongoose.model<IItem>('Item', ItemSchema);
export default Item;

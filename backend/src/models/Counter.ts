import mongoose, { Document, Schema } from 'mongoose';

export interface ICounter extends Document<string> {
  _id: string;
  seq: number;
}

const CounterSchema = new Schema<ICounter>({
  _id: { type: String, required: true },
  seq: { type: Number, required: true, default: 0 },
});

const Counter = mongoose.model<ICounter>('Counter', CounterSchema);
export default Counter;

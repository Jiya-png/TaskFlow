import { Schema, model } from 'mongoose';
const schema = new Schema(
  {
    owner: { type: Schema.Types.ObjectId, ref: 'User', required: true, immutable: true },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    description: { type: String, default: '', maxlength: 500 },
  },
  { timestamps: true },
);
schema.index({ owner: 1, name: 1 }, { unique: true, collation: { locale: 'en', strength: 2 } });
schema.index({ owner: 1, createdAt: -1 });
export const Project = model('Project', schema);

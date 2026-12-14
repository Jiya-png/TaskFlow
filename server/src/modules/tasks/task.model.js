import { Schema, model } from 'mongoose';
import { z } from 'zod';
const schema = new Schema(
  {
    owner: { type: Schema.Types.ObjectId, ref: 'User', required: true, immutable: true },
    project: { type: Schema.Types.ObjectId, ref: 'Project', default: null },
    title: { type: String, trim: true, required: true, maxlength: 120 },
    description: { type: String, default: '', maxlength: 2000 },
    status: {
      type: String,
      required: true,
      enum: ['todo', 'in_progress', 'done'],
      default: 'todo',
    },
    priority: { type: String, required: true, enum: ['low', 'medium', 'high'], default: 'medium' },
    priorityRank: { type: Number, required: true, enum: [1, 2, 3] },
    dueDate: {
      type: String,
      default: null,
      validate: (v) => v === null || z.iso.date().safeParse(v).success,
    },
    hasDueDate: { type: Boolean, required: true },
    completedAt: { type: Date, default: null },
  },
  { timestamps: true },
);
schema.index({ owner: 1, createdAt: -1, _id: -1 });
schema.index({ owner: 1, status: 1, dueDate: 1 });
schema.index({ owner: 1, project: 1, createdAt: -1 });
schema.index({ owner: 1, priorityRank: -1, _id: -1 });
schema.index({ owner: 1, hasDueDate: -1, dueDate: 1, _id: 1 });
export const Task = model('Task', schema);

import { Schema, model } from 'mongoose';
import { z } from 'zod';
const schema = new Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      unique: true,
      validate: (v) => z.email().safeParse(v).success,
    },
    passwordHash: { type: String, required: true, select: false },
    timezone: {
      type: String,
      required: true,
      default: 'UTC',
      validate: (value) => {
        try {
          new Intl.DateTimeFormat('en', { timeZone: value });
          return !/^[+-]/.test(value);
        } catch {
          return false;
        }
      },
    },
    passwordChangedAt: { type: Date, default: null },
  },
  { timestamps: true },
);
export const User = model('User', schema);

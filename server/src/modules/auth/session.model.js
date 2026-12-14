import { Schema, model } from 'mongoose';
const schema = new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  tokenHash: { type: String, required: true, unique: true, match: /^[a-f0-9]{64}$/ },
  createdAt: { type: Date, required: true, default: Date.now, immutable: true },
  lastSeenAt: { type: Date, required: true, default: Date.now },
  absoluteExpiresAt: {
    type: Date,
    required: true,
    default: function () {
      return new Date(this.createdAt.getTime() + 30 * 86400000);
    },
  },
  expiresAt: {
    type: Date,
    required: true,
    expires: 0,
    default: function () {
      return new Date(this.createdAt.getTime() + 7 * 86400000);
    },
    validate: function (date) {
      return date <= this.absoluteExpiresAt;
    },
  },
  userAgent: { type: String, maxlength: 200, set: (v) => v?.slice(0, 200) },
});
export const Session = model('Session', schema);

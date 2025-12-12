import mongoose from 'mongoose';

const conversationSchema = new mongoose.Schema(
  {
    kind: { type: String, enum: ['dm', 'event_support'], required: true },

    // For DM
    participants: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],

    // For event support
    event: { type: mongoose.Schema.Types.ObjectId, ref: 'Event' }, // only if kind=event_support
    requester: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, // end user who asked

    lastMessageAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

// DM queries
conversationSchema.index({ kind: 1, participants: 1 });

// Event support queries (one thread per event+requester)
conversationSchema.index({ kind: 1, event: 1, requester: 1 }, { unique: true, sparse: true });

export default mongoose.model('Conversation', conversationSchema);

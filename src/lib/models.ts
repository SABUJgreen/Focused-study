import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IRoom extends Document {
  roomId: string;
  participants: string[];
  timerRunning: boolean;
  timerDuration: number; // in seconds, default 25 mins
  timerStartTimestamp: Date | null;
  createdAt: Date;
}

const RoomSchema: Schema = new Schema({
  roomId: {
    type: String,
    required: true,
    unique: true,
  },
  participants: {
    type: [String],
    default: [],
  },
  timerRunning: {
    type: Boolean,
    default: false,
  },
  timerDuration: {
    type: Number,
    default: 25 * 60, // Default 25 minutes
  },
  timerStartTimestamp: {
    type: Date,
    default: null,
  },
  createdAt: {
    type: Date,
    default: Date.now,
    expires: 86400, // Automatically delete rooms after 24 hours
  },
});

export const Room: Model<IRoom> = mongoose.models.Room || mongoose.model<IRoom>('Room', RoomSchema);

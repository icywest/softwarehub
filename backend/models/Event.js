// models/Event.js
import mongoose from 'mongoose';

const LOCATION_OPTIONS = [
  'PellasRoom',
  'NewAuditorium',
  'PoolArea',
  'SB116',
  'LibraryRoom',
  'REC',
  'Other',
];

const eventSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    description: { type: String, default: '' },

    // Nuevo diseño: un solo día + hora
    event_date: { type: Date, required: true },
    event_time: { type: String, required: true }, // "HH:mm"

    location: {
      type: String,
      enum: LOCATION_OPTIONS,
      required: true,
    },
    custom_location: { type: String, default: null },

    // Dueño del evento
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },

    // Asistentes confirmados (reemplaza a participants)
    attendees: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],

    images: [{ type: String }],
    files: [{ type: String }],
  },
  { timestamps: true }
);

const Event = mongoose.model('Event', eventSchema);
export default Event;

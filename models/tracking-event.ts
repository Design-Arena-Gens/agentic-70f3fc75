import { Schema, model, models } from 'mongoose';

const TrackingEventSchema = new Schema(
  {
    shipmentId: { type: String, required: true, index: true },
    status: { type: String, required: true },
    location: { type: String },
    coordinates: {
      lat: Number,
      lng: Number
    },
    metadata: Schema.Types.Mixed,
    happenedAt: { type: Date, default: Date.now }
  },
  {
    timestamps: true,
    collection: 'tracking_events'
  }
);

export const TrackingEvent =
  models.TrackingEvent ?? model('TrackingEvent', TrackingEventSchema);

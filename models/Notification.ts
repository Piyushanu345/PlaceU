import { Schema, model, models, type Model, type Types } from "mongoose";

export interface NotificationShape {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  title: string;
  message: string;
  href?: string;
  read: boolean;
  createdAt?: Date;
}

const NotificationSchema = new Schema<NotificationShape>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, required: true },
    message: { type: String, default: "" },
    href: String,
    read: { type: Boolean, default: false },
  },
  { timestamps: true },
);

export const Notification: Model<NotificationShape> =
  (models.Notification as Model<NotificationShape>) || model<NotificationShape>("Notification", NotificationSchema);

import mongoose, { Schema } from "mongoose";

const FieldSchema = new Schema(
  {
    key: { type: String, required: true },
    value: { type: String, default: "" },
    enabled: { type: Boolean, default: true },
  },
  { _id: false },
);

const ExampleSchema = new Schema(
  {
    name: { type: String, required: true },
    status: { type: Number, required: true },
    body: { type: String, default: "" },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false },
);

const RequestSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    collectionId: {
      type: Schema.Types.ObjectId,
      ref: "Collection",
      required: true,
      index: true,
    },
    folderId: { type: String, default: null },
    method: {
      type: String,
      enum: ["GET", "POST", "PUT", "PATCH", "DELETE"],
      required: true,
    },
    path: { type: String, required: true },
    params: { type: [FieldSchema], default: [] },
    headers: { type: [FieldSchema], default: [] },
    body: { type: String, default: "" },
    examples: { type: [ExampleSchema], default: [] },
  },
  { timestamps: true },
);

RequestSchema.index({ collectionId: 1, folderId: 1, name: 1 });

export default mongoose.models.Request ?? mongoose.model("Request", RequestSchema);

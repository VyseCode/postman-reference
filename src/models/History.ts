import mongoose, { Schema } from "mongoose";

const HistorySchema = new Schema(
  {
    requestId: { type: Schema.Types.ObjectId, ref: "Request", default: null },
    requestName: { type: String, required: true },
    method: { type: String, required: true },
    path: { type: String, required: true },
    status: { type: Number, required: true },
    latencyMs: { type: Number, required: true },
    responseBody: { type: String, default: "" },
    environmentName: { type: String, default: "Local Demo" },
  },
  { timestamps: true },
);

HistorySchema.index({ createdAt: -1 });

export default mongoose.models.History ?? mongoose.model("History", HistorySchema);

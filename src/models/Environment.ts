import mongoose, { Schema } from "mongoose";

const EnvironmentSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    preset: { type: String, enum: ["local-demo"], default: "local-demo" },
    variables: {
      baseUrl: { type: String, default: "http://postman.local/api" },
      workspace: { type: String, default: "Workspace Demo" },
    },
    active: { type: Boolean, default: false, index: true },
  },
  { timestamps: true },
);

export default mongoose.models.Environment ??
  mongoose.model("Environment", EnvironmentSchema);

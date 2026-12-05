import mongoose, { Schema, type Model } from "mongoose";

type CollectionShape = {
  name: string;
  description: string;
  color: string;
  folders: { id: string; name: string }[];
};

const FolderSchema = new Schema<CollectionShape["folders"][number]>(
  {
    id: { type: String, required: true },
    name: { type: String, required: true },
  },
  { _id: false },
);

const CollectionSchema = new Schema<CollectionShape>(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    color: { type: String, default: "#f26b3a" },
    folders: { type: [FolderSchema], default: [] },
  },
  { timestamps: true },
);

const CollectionModel =
  (mongoose.models.Collection as Model<CollectionShape> | undefined) ??
  mongoose.model<CollectionShape>("Collection", CollectionSchema);

export default CollectionModel;

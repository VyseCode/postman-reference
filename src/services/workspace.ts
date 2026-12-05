import { randomUUID } from "node:crypto";
import mongoose from "mongoose";
import { ApiError } from "@/lib/http";
import { connectDb } from "@/lib/db";
import Collection from "@/models/Collection";
import Environment from "@/models/Environment";
import RequestModel from "@/models/Request";

function objectId(id: string) {
  if (!mongoose.Types.ObjectId.isValid(id)) throw new ApiError("Workspace item not found.", 404);
  return new mongoose.Types.ObjectId(id);
}

export async function listWorkspace() {
  await connectDb();
  const [collections, requests, environments] = await Promise.all([
    Collection.find().sort({ createdAt: 1 }).lean(),
    RequestModel.find().sort({ createdAt: 1 }).lean(),
    Environment.find().sort({ active: -1, createdAt: 1 }).lean(),
  ]);
  return {
    collections: collections.map((item) => ({ ...item, _id: String(item._id) })),
    requests: requests.map((item) => ({ ...item, _id: String(item._id) })),
    environments: environments.map((item) => ({ ...item, _id: String(item._id) })),
  };
}

export async function createCollection(input: { name: string; description: string }) {
  await connectDb();
  const collection = await Collection.create(input);
  return collection.toObject();
}

export async function updateCollection(
  id: string,
  input: { name?: string; description?: string },
) {
  await connectDb();
  const collection = await Collection.findByIdAndUpdate(objectId(id), input, {
    new: true,
    runValidators: true,
  });
  if (!collection) throw new ApiError("Collection not found.", 404);
  return collection.toObject();
}

export async function deleteCollection(id: string) {
  await connectDb();
  const _id = objectId(id);
  const collection = await Collection.findById(_id);
  if (!collection) throw new ApiError("Collection not found.", 404);
  const deletedRequests = await RequestModel.deleteMany({ collectionId: _id });
  await collection.deleteOne();
  return { deleted: true, requestCount: deletedRequests.deletedCount };
}

export async function addFolder(collectionId: string, name: string) {
  await connectDb();
  const collection = await Collection.findById(objectId(collectionId));
  if (!collection) throw new ApiError("Collection not found.", 404);
  if (collection.folders.some((folder) => folder.name.toLowerCase() === name.toLowerCase())) {
    throw new ApiError("A folder with that name already exists.");
  }
  collection.folders.push({ id: randomUUID(), name });
  await collection.save();
  return collection.toObject();
}

export async function renameFolder(collectionId: string, folderId: string, name: string) {
  await connectDb();
  const collection = await Collection.findById(objectId(collectionId));
  if (!collection) throw new ApiError("Collection not found.", 404);
  const folder = collection.folders.find((item) => item.id === folderId);
  if (!folder) throw new ApiError("Folder not found.", 404);
  if (
    collection.folders.some(
      (item) => item.id !== folderId && item.name.toLowerCase() === name.toLowerCase(),
    )
  ) {
    throw new ApiError("A folder with that name already exists.");
  }
  folder.name = name;
  await collection.save();
  return collection.toObject();
}

export async function removeFolder(collectionId: string, folderId: string) {
  await connectDb();
  const collection = await Collection.findById(objectId(collectionId));
  if (!collection) throw new ApiError("Collection not found.", 404);
  const previousCount = collection.folders.length;
  collection.folders = collection.folders.filter((folder) => folder.id !== folderId);
  if (collection.folders.length === previousCount) throw new ApiError("Folder not found.", 404);
  await RequestModel.updateMany(
    { collectionId: collection._id, folderId },
    { $set: { folderId: null } },
  );
  await collection.save();
  return collection.toObject();
}

export async function createRequest(input: {
  name: string;
  collectionId: string;
  folderId?: string | null;
  method: string;
  path: string;
  params: { key: string; value: string }[];
  headers: { key: string; value: string }[];
  body: string;
}) {
  await connectDb();
  const collection = await Collection.findById(objectId(input.collectionId));
  if (!collection) throw new ApiError("Choose an existing collection first.", 404);
  if (
    input.folderId &&
    !collection.folders.some((folder) => folder.id === input.folderId)
  ) {
    throw new ApiError("Choose a folder in the selected collection.");
  }
  const request = await RequestModel.create(input);
  return request.toObject();
}

export async function updateRequest(
  id: string,
  input: Record<string, unknown>,
) {
  await connectDb();
  if (input.folderId && typeof input.folderId === "string") {
    const request = await RequestModel.findById(objectId(id));
    if (!request) throw new ApiError("Request not found.", 404);
    const collection = await Collection.findById(request.collectionId);
    if (!collection?.folders.some((folder) => folder.id === input.folderId)) {
      throw new ApiError("Choose a folder in this request's collection.");
    }
  }
  const request = await RequestModel.findByIdAndUpdate(objectId(id), input, {
    new: true,
    runValidators: true,
  });
  if (!request) throw new ApiError("Request not found.", 404);
  return request.toObject();
}

export async function deleteRequest(id: string) {
  await connectDb();
  const request = await RequestModel.findByIdAndDelete(objectId(id));
  if (!request) throw new ApiError("Request not found.", 404);
  return { deleted: true };
}

export async function createEnvironment(name: string) {
  await connectDb();
  await Environment.updateMany({}, { $set: { active: false } });
  const environment = await Environment.create({
    name,
    preset: "local-demo",
    variables: {
      baseUrl: "http://127.0.0.1:4030/api/mock",
      workspace: "Workspace Demo",
    },
    active: true,
  });
  return environment.toObject();
}

export async function selectEnvironment(id: string) {
  await connectDb();
  const _id = objectId(id);
  const environment = await Environment.findById(_id);
  if (!environment) throw new ApiError("Environment not found.", 404);
  await Environment.updateMany({}, { $set: { active: false } });
  environment.active = true;
  await environment.save();
  return environment.toObject();
}

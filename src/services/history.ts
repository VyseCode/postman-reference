import mongoose from "mongoose";
import { ApiError } from "@/lib/http";
import { connectDb } from "@/lib/db";
import Collection from "@/models/Collection";
import History from "@/models/History";
import RequestModel from "@/models/Request";
import { executeMock, type MockInput } from "@/services/mock";

type SendInput = MockInput & {
  requestId?: string;
  name: string;
  environmentName: string;
};

function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function executeAndRecord(input: SendInput) {
  await connectDb();
  const result = executeMock(input);
  const history = await History.create({
    requestId:
      input.requestId && mongoose.Types.ObjectId.isValid(input.requestId)
        ? new mongoose.Types.ObjectId(input.requestId)
        : null,
    requestName: input.name,
    method: input.method,
    path: input.path,
    status: result.status,
    latencyMs: result.latencyMs,
    responseBody: JSON.stringify(result.body, null, 2),
    environmentName: input.environmentName,
  });
  return {
    ...result,
    requestName: input.name,
    path: input.path,
    method: input.method,
    historyId: String(history._id),
  };
}

export async function listHistory(query: string) {
  await connectDb();
  const filter = query.trim()
    ? {
        $or: [
          { requestName: { $regex: escapeRegex(query.trim()), $options: "i" } },
          { path: { $regex: escapeRegex(query.trim()), $options: "i" } },
          { method: { $regex: escapeRegex(query.trim()), $options: "i" } },
        ],
      }
    : {};
  const entries = await History.find(filter).sort({ createdAt: -1 }).limit(100).lean();
  return entries.map((entry) => ({ ...entry, _id: String(entry._id) }));
}

export async function previewCollectionRun(collectionId: string) {
  await connectDb();
  if (!mongoose.Types.ObjectId.isValid(collectionId)) {
    throw new ApiError("Collection not found.", 404);
  }
  const collection = await Collection.findById(collectionId).lean();
  if (!collection) throw new ApiError("Collection not found.", 404);
  const requests = await RequestModel.find({ collectionId })
    .sort({ createdAt: 1 })
    .limit(25)
    .lean();
  const results = [];
  for (const request of requests) {
    results.push(
      await executeAndRecord({
        requestId: String(request._id),
        name: request.name,
        method: request.method,
        path: request.path,
        params: request.params,
        body: request.body,
        environmentName: "Local Demo",
      }),
    );
  }
  return {
    collectionName: collection.name,
    total: results.length,
    passed: results.filter((result) => result.status < 400).length,
    failed: results.filter((result) => result.status >= 400).length,
    results,
  };
}

export async function saveExample(
  requestId: string,
  example: { name: string; status: number; body: string },
) {
  await connectDb();
  if (!mongoose.Types.ObjectId.isValid(requestId)) throw new ApiError("Request not found.", 404);
  const request = await RequestModel.findById(requestId);
  if (!request) throw new ApiError("Request not found.", 404);
  request.examples.push({ ...example, createdAt: new Date() });
  await request.save();
  return request.toObject();
}

export async function docsPayload(collectionId?: string | null) {
  await connectDb();
  const collections = collectionId
    ? await Collection.find({ _id: collectionId }).lean()
    : await Collection.find().sort({ createdAt: 1 }).lean();
  const requests = collectionId
    ? await RequestModel.find({ collectionId }).sort({ createdAt: 1 }).lean()
    : await RequestModel.find().sort({ createdAt: 1 }).lean();
  return {
    title: "Workspace API",
    description: "Local reference documentation. Every listed route is served from synthetic fixtures.",
    mockBase: "/api/mock",
    collections: collections.map((collection) => ({
      id: String(collection._id),
      name: collection.name,
      description: collection.description,
      requests: requests
        .filter((request) => String(request.collectionId) === String(collection._id))
        .map((request) => ({
          id: String(request._id),
          name: request.name,
          method: request.method,
          path: request.path,
          examples: request.examples,
        })),
    })),
    routes: [
      { method: "GET", path: "/api/mock/users", description: "List synthetic users" },
      { method: "GET", path: "/api/mock/users/usr_001", description: "Get a synthetic user" },
      { method: "POST", path: "/api/mock/users", description: "Preview a user creation response" },
      { method: "GET", path: "/api/mock/posts", description: "List synthetic posts" },
      { method: "GET", path: "/api/mock/health", description: "Read synthetic service health" },
      { method: "GET", path: "/api/mock/metrics", description: "Read synthetic metrics" },
    ],
  };
}

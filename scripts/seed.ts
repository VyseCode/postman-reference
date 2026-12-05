import mongoose from "mongoose";
import { seedCollections, seedEnvironments, seedRequests } from "@/data/fixtures";
import { connectDb } from "@/lib/db";
import Collection from "@/models/Collection";
import Environment from "@/models/Environment";
import History from "@/models/History";
import RequestModel from "@/models/Request";

async function seed() {
  await connectDb();
  for (const fixture of seedCollections) {
    const { _id, ...data } = fixture;
    await Collection.updateOne(
      { _id: new mongoose.Types.ObjectId(_id) },
      { $set: data },
      { upsert: true, runValidators: true },
    );
  }
  for (const fixture of seedRequests) {
    const { _id, ...data } = fixture;
    await RequestModel.updateOne(
      { _id: new mongoose.Types.ObjectId(_id) },
      { $set: data },
      { upsert: true, runValidators: true },
    );
  }
  for (const fixture of seedEnvironments) {
    const { _id, ...data } = fixture;
    await Environment.updateOne(
      { _id: new mongoose.Types.ObjectId(_id) },
      { $set: data },
      { upsert: true, runValidators: true },
    );
  }
  const [collections, requests, environments, history] = await Promise.all([
    Collection.countDocuments(),
    RequestModel.countDocuments(),
    Environment.countDocuments(),
    History.countDocuments(),
  ]);
  console.log(
    `Seed complete — ${collections} collections, ${requests} requests, ${environments} environments, ${history} history entries.`,
  );
}

seed()
  .catch((error) => {
    console.error("Seed failed", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });

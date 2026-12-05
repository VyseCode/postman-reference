import { api, readJson } from "@/lib/http";
import {
  environmentCreateSchema,
  environmentSelectSchema,
} from "@/lib/schemas";
import {
  createEnvironment,
  listWorkspace,
  selectEnvironment,
} from "@/services/workspace";

export async function GET() {
  return api(async () => (await listWorkspace()).environments);
}

export async function POST(request: Request) {
  return api(async () => {
    const input = environmentCreateSchema.parse(await readJson(request));
    return createEnvironment(input.name);
  }, 201);
}

export async function PATCH(request: Request) {
  return api(async () => {
    const input = environmentSelectSchema.parse(await readJson(request));
    return selectEnvironment(input.id);
  });
}

import { api, readJson } from "@/lib/http";
import { exampleSchema } from "@/lib/schemas";
import { saveExample } from "@/services/history";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: RouteContext) {
  return api(async () => {
    const { id } = await context.params;
    return saveExample(id, exampleSchema.parse(await readJson(request)));
  }, 201);
}

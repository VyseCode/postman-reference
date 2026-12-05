import { api, readJson } from "@/lib/http";
import { sendSchema } from "@/lib/schemas";
import { executeAndRecord } from "@/services/history";

export async function POST(request: Request) {
  return api(async () =>
    executeAndRecord(sendSchema.parse(await readJson(request))),
  );
}

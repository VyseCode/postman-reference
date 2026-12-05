import { api } from "@/lib/http";
import { listHistory } from "@/services/history";

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams.get("q") ?? "";
  return api(async () => listHistory(query));
}

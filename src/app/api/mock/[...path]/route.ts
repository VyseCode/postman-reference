import { NextResponse } from "next/server";
import { executeMock, type DemoMethod } from "@/services/mock";

type RouteContext = { params: Promise<{ path: string[] }> };

async function handle(request: Request, context: RouteContext) {
  const { path } = await context.params;
  const url = new URL(request.url);
  const body =
    request.method === "GET" || request.method === "HEAD"
      ? ""
      : await request.text();
  const result = executeMock({
    method: request.method as DemoMethod,
    path: `/${path.join("/")}${url.search}`,
    body,
  });
  return NextResponse.json(result.body, {
    status: result.status,
    headers: {
      ...result.headers,
      "x-demo-latency-ms": String(result.latencyMs),
    },
  });
}

export const GET = handle;
export const POST = handle;
export const PUT = handle;
export const PATCH = handle;
export const DELETE = handle;

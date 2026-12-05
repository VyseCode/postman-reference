export type DemoMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
export type RequestField = { key: string; value: string; enabled?: boolean };

export type MockInput = {
  method: DemoMethod;
  path: string;
  params?: RequestField[];
  body?: string;
};

export type MockResult = {
  status: number;
  statusText: string;
  latencyMs: number;
  headers: Record<string, string>;
  body: unknown;
};

const demoUsers = [
  { id: "usr_001", name: "Alex Morgan", email: "alex.morgan@example.test", role: "admin" },
  { id: "usr_002", name: "Jamie Chen", email: "jamie.chen@example.test", role: "editor" },
  { id: "usr_003", name: "Riley Patel", email: "riley.patel@example.test", role: "viewer" },
];

const demoPosts = [
  { id: "post_101", title: "Getting started with the workspace", userId: "usr_001" },
  { id: "post_102", title: "Designing a thoughtful API", userId: "usr_002" },
  { id: "post_103", title: "Working with collections", userId: "usr_003" },
];

export const safeMockRouteDocs = [
  { method: "GET", path: "/users", summary: "List synthetic users" },
  { method: "GET", path: "/users/:id", summary: "Return one synthetic user" },
  { method: "POST", path: "/users", summary: "Preview a user creation response (no write)" },
  { method: "GET", path: "/posts", summary: "List synthetic posts" },
  { method: "GET", path: "/health", summary: "Return deterministic service status" },
  { method: "GET", path: "/metrics", summary: "Return synthetic workspace metrics" },
];

function response(
  status: number,
  statusText: string,
  body: unknown,
  latencyMs = 38,
): MockResult {
  return {
    status,
    statusText,
    latencyMs,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "x-demo-source": "postman-reference-fixture",
    },
    body,
  };
}

function notFound(path: string): MockResult {
  return response(404, "Not Found", {
    error: "No local mock route matches this path.",
    requestedPath: path,
    availableRoutes: safeMockRouteDocs.map(({ method, path: routePath }) => `${method} ${routePath}`),
  });
}

export function executeMock(input: MockInput): MockResult {
  const rawPath = input.path.trim();
  if (
    !rawPath.startsWith("/") ||
    rawPath.startsWith("//") ||
    rawPath.includes("..") ||
    /^[a-z][a-z\d+.-]*:/i.test(rawPath) ||
    /[\u0000-\u001f]/.test(rawPath)
  ) {
    return response(400, "Bad Request", {
      error: "Use a relative path from the built-in local mock route list.",
    });
  }

  let url: URL;
  try {
    url = new URL(rawPath, "http://postman.local");
  } catch {
    return response(400, "Bad Request", { error: "The mock path is invalid." });
  }

  const pathname = url.pathname.replace(/\/+$/, "") || "/";
  const params = new URLSearchParams(url.search);
  for (const field of input.params ?? []) {
    if (field.enabled !== false && field.key.trim()) params.set(field.key.trim(), field.value);
  }

  if (pathname === "/users" && input.method === "GET") {
    const requestedLimit = Number(params.get("limit") ?? demoUsers.length);
    const limit = Number.isFinite(requestedLimit)
      ? Math.min(Math.max(Math.trunc(requestedLimit), 1), demoUsers.length)
      : demoUsers.length;
    return response(200, "OK", {
      data: demoUsers.slice(0, limit),
      meta: { total: demoUsers.length, returned: limit },
    });
  }

  if (pathname === "/users" && input.method === "POST") {
    let payload: unknown;
    try {
      payload = JSON.parse(input.body?.trim() || "{}");
    } catch {
      return response(400, "Bad Request", { error: "Request body must be valid JSON." });
    }
    if (
      typeof payload !== "object" ||
      payload === null ||
      !("name" in payload) ||
      typeof payload.name !== "string" ||
      payload.name.trim().length === 0
    ) {
      return response(422, "Unprocessable Content", {
        error: "A non-empty name is required for this preview.",
      });
    }
    const body = payload as { name: string; role?: string };
    return response(
      201,
      "Created",
      {
        data: {
          id: "usr_demo_new",
          name: body.name.trim(),
          email: "new.user@example.test",
          role: typeof body.role === "string" ? body.role : "viewer",
          createdAt: "2026-01-15T12:00:00.000Z",
        },
        note: "Preview only — no data was written.",
      },
      47,
    );
  }

  const userMatch = pathname.match(/^\/users\/([a-zA-Z0-9_-]+)$/);
  if (userMatch && input.method === "GET") {
    const user = demoUsers.find((item) => item.id === userMatch[1] || item.id.endsWith(userMatch[1]));
    return user
      ? response(200, "OK", { data: user })
      : response(404, "Not Found", { error: "No synthetic user has that id." });
  }

  if (pathname === "/posts" && input.method === "GET") {
    const requestedLimit = Number(params.get("limit") ?? demoPosts.length);
    const limit = Number.isFinite(requestedLimit)
      ? Math.min(Math.max(Math.trunc(requestedLimit), 1), demoPosts.length)
      : demoPosts.length;
    return response(200, "OK", {
      data: demoPosts.slice(0, limit),
      meta: { total: demoPosts.length, returned: limit },
    });
  }

  if (pathname === "/health" && input.method === "GET") {
    return response(200, "OK", {
      status: "healthy",
      service: "workspace-demo",
      checkedAt: "2026-01-15T12:00:00.000Z",
    });
  }

  if (pathname === "/metrics" && input.method === "GET") {
    return response(200, "OK", {
      requestsToday: 1284,
      medianLatencyMs: 38,
      errorRate: 0.002,
      source: "synthetic",
    });
  }

  const knownPath = safeMockRouteDocs.some((route) => {
    if (route.path.includes(":id")) return pathname.startsWith("/users/");
    return route.path === pathname;
  });
  if (knownPath) {
    return response(405, "Method Not Allowed", {
      error: "This method is not enabled for the local demo route.",
      allowedMethods: safeMockRouteDocs
        .filter((route) => route.path === pathname || route.path === "/users/:id")
        .map((route) => route.method),
    });
  }
  return notFound(pathname);
}

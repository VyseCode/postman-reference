import assert from "node:assert/strict";
import { chromium } from "playwright";

const baseUrl = process.env.SMOKE_BASE_URL ?? "http://127.0.0.1:4030";
let temporaryCollectionId = "";
let browser: Awaited<ReturnType<typeof chromium.launch>> | undefined;

async function call<T = unknown>(
  path: string,
  method = "GET",
  body?: unknown,
): Promise<{ status: number; data: T }> {
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = (await response.json()) as T;
  return { status: response.status, data };
}

async function run() {
  const home = await fetch(baseUrl);
  assert.equal(home.status, 200, "workspace page should return HTTP 200");
  assert.match(await home.text(), /Postman Reference|postman/i, "workspace HTML should render");

  const collections = await call<{ _id: string; name: string }[]>("/api/collections");
  assert.equal(collections.status, 200);
  assert.ok(collections.data.length >= 1, "seeded collection should be available");

  const mockUsers = await fetch(`${baseUrl}/api/mock/users?limit=2`);
  assert.equal(mockUsers.status, 200);
  assert.equal((await mockUsers.json()).data.length, 2, "mock route should return two fixture users");

  const unsafeSend = await call<{ error?: string }>("/api/send", "POST", {
    method: "GET",
    path: "https://example.com/",
    name: "blocked external URL",
  });
  assert.equal(unsafeSend.status, 400, "absolute URLs must be rejected before mock execution");

  const createdCollection = await call<{ _id: string }>("/api/collections", "POST", {
    name: "Smoke Test Collection",
    description: "Temporary local smoke-test data.",
  });
  assert.equal(createdCollection.status, 201);
  temporaryCollectionId = createdCollection.data._id;

  const createdFolder = await call<{ folders: { id: string; name: string }[] }>(
    `/api/collections/${temporaryCollectionId}/folders`,
    "POST",
    { name: "Smoke Folder" },
  );
  assert.equal(createdFolder.status, 201);
  const folderId = createdFolder.data.folders[0].id;

  const renamedFolder = await call<{ folders: { id: string; name: string }[] }>(
    `/api/collections/${temporaryCollectionId}/folders`,
    "PATCH",
    { folderId, name: "Renamed Smoke Folder" },
  );
  assert.equal(renamedFolder.data.folders[0].name, "Renamed Smoke Folder");

  const createdRequest = await call<{ _id: string }>("/api/requests", "POST", {
    name: "Smoke user list",
    collectionId: temporaryCollectionId,
    folderId,
    method: "GET",
    path: "/users",
    params: [{ key: "limit", value: "2", enabled: true }],
    headers: [{ key: "Accept", value: "application/json", enabled: true }],
    body: "",
  });
  assert.equal(createdRequest.status, 201);
  const requestId = createdRequest.data._id;

  const updatedRequest = await call<{ name: string; folderId: string }>(
    `/api/requests/${requestId}`,
    "PATCH",
    { name: "Smoke user list — updated", folderId },
  );
  assert.equal(updatedRequest.data.name, "Smoke user list — updated");

  const sent = await call<{ status: number; body: { data: unknown[] } }>("/api/send", "POST", {
    requestId,
    name: updatedRequest.data.name,
    method: "GET",
    path: "/users",
    params: [{ key: "limit", value: "2", enabled: true }],
    headers: [],
    body: "",
    environmentName: "Local Demo",
  });
  assert.equal(sent.status, 200);
  assert.equal(sent.data.status, 200);
  assert.equal(sent.data.body.data.length, 2);

  const example = await call<{ examples: { name: string }[] }>(
    `/api/requests/${requestId}/examples`,
    "POST",
    { name: "Smoke response example", status: sent.data.status, body: JSON.stringify(sent.data.body) },
  );
  assert.equal(example.status, 201);
  assert.equal(example.data.examples.at(-1)?.name, "Smoke response example");

  const runPreview = await call<{ total: number; passed: number }>(
    "/api/run",
    "POST",
    { collectionId: temporaryCollectionId },
  );
  assert.equal(runPreview.data.total, 1);
  assert.equal(runPreview.data.passed, 1);

  const docs = await call<{ routes: { path: string }[] }>("/api/docs");
  assert.ok(docs.data.routes.some((route) => route.path === "/api/mock/health"));
  const history = await call<{ requestName: string }[]>(
    `/api/history?q=${encodeURIComponent("Smoke user list")}`,
  );
  assert.ok(history.data.some((entry) => entry.requestName.includes("Smoke user list")));

  const refreshedRequests = await call<{ _id: string; name: string }[]>("/api/requests");
  assert.ok(refreshedRequests.data.some((request) => request._id === requestId));
  const persistedCollections = await call<{ _id: string }[]>("/api/collections");
  assert.ok(persistedCollections.data.some((collection) => collection._id === temporaryCollectionId));

  const folderDelete = await fetch(
    `${baseUrl}/api/collections/${temporaryCollectionId}/folders?folderId=${encodeURIComponent(folderId)}`,
    { method: "DELETE" },
  );
  assert.equal(folderDelete.status, 200);
  const movedRequests = await call<{ _id: string; folderId: string | null }[]>("/api/requests");
  assert.equal(
    movedRequests.data.find((request) => request._id === requestId)?.folderId,
    null,
    "removing a folder should move its saved requests to the collection root",
  );

  browser = await chromium.launch({
    headless: true,
    executablePath: process.env.CHROME_BIN ?? "/usr/bin/google-chrome",
    args: ["--no-sandbox", "--disable-dev-shm-usage"],
  });
  const page = await browser.newPage({ viewport: { width: 1440, height: 980 } });
  const pageErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  await page.goto(baseUrl, { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Send" }).click();
  await page.locator(".status-pill").waitFor({ state: "visible" });
  assert.match((await page.locator(".status-pill").innerText()), /^200 OK$/);
  await page.getByRole("button", { name: "History" }).click();
  await page.getByRole("heading", { name: "Request history" }).waitFor();
  await page.getByText("List users", { exact: false }).first().waitFor();
  await page.reload({ waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Documentation & mock routes" }).click();
  await page.getByRole("heading", { name: "Built-in mock routes" }).waitFor();
  assert.deepEqual(pageErrors, [], "browser should not emit uncaught page errors");
  if (temporaryCollectionId) {
    const cleanup = await call(`/api/collections/${temporaryCollectionId}`, "DELETE");
    assert.equal(cleanup.status, 200);
    temporaryCollectionId = "";
  }
  await page.reload({ waitUntil: "networkidle" });
  await page.getByRole("button", { name: /List users/ }).first().click();
  const requestNameInput = page.locator('input[aria-label="Request name"]');
  await requestNameInput.waitFor();
  assert.equal(await requestNameInput.inputValue(), "List users");
  await page.getByRole("button", { name: "Collections" }).click();
  await page.getByRole("heading", { name: "Collections" }).waitFor();
  await page.screenshot({
    path: process.env.SMOKE_SCREENSHOT ?? "/tmp/postman-reference-smoke.png",
    fullPage: true,
  });
  await browser.close();
  browser = undefined;

  console.log("Smoke passed: CRUD, safe mock responses, examples, collection-run preview, docs, history, Mongo persistence, and browser UI.");
}

run()
  .catch((error) => {
    console.error("Smoke failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await browser?.close();
    if (temporaryCollectionId) {
      await fetch(`${baseUrl}/api/collections/${temporaryCollectionId}`, { method: "DELETE" }).catch(
        () => undefined,
      );
    }
  });

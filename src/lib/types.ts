export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
export type Field = { key: string; value: string; enabled?: boolean };

export type Folder = { id: string; name: string };

export type CollectionRecord = {
  _id: string;
  name: string;
  description: string;
  color: string;
  folders: Folder[];
};

export type RequestRecord = {
  _id: string;
  name: string;
  collectionId: string;
  folderId: string | null;
  method: HttpMethod;
  path: string;
  params: Field[];
  headers: Field[];
  body: string;
  examples?: { name: string; status: number; body: string; createdAt?: string }[];
  isNew?: boolean;
};

export type EnvironmentRecord = {
  _id: string;
  name: string;
  active: boolean;
  preset: "local-demo";
  variables: { baseUrl: string; workspace: string };
};

export type ResponseRecord = {
  status: number;
  statusText: string;
  latencyMs: number;
  headers: Record<string, string>;
  body: unknown;
};

export type HistoryRecord = {
  _id: string;
  requestName: string;
  method: HttpMethod;
  path: string;
  status: number;
  latencyMs: number;
  responseBody: string;
  environmentName: string;
  createdAt: string;
};

export type DocsRecord = {
  title: string;
  description: string;
  mockBase: string;
  collections: {
    id: string;
    name: string;
    description: string;
    requests: { id: string; name: string; method: HttpMethod; path: string }[];
  }[];
  routes: { method: HttpMethod; path: string; description: string }[];
};

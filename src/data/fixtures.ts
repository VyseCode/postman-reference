export const seedCollections = [
  {
    _id: "65f000000000000000000001",
    name: "Workspace API",
    description: "A small, safe API for exploring the request workflow.",
    color: "#f26b3a",
    folders: [
      { id: "folder-users", name: "Users" },
      { id: "folder-posts", name: "Posts" },
    ],
  },
  {
    _id: "65f000000000000000000002",
    name: "Health & status",
    description: "Deterministic service-health examples.",
    color: "#7689f8",
    folders: [],
  },
];

export const seedRequests = [
  {
    _id: "65f000000000000000000011",
    name: "List users",
    collectionId: "65f000000000000000000001",
    folderId: "folder-users",
    method: "GET",
    path: "/users",
    params: [{ key: "limit", value: "3" }],
    headers: [{ key: "Accept", value: "application/json" }],
    body: "",
  },
  {
    _id: "65f000000000000000000012",
    name: "Get a user",
    collectionId: "65f000000000000000000001",
    folderId: "folder-users",
    method: "GET",
    path: "/users/1",
    params: [],
    headers: [{ key: "Accept", value: "application/json" }],
    body: "",
  },
  {
    _id: "65f000000000000000000013",
    name: "Create a user",
    collectionId: "65f000000000000000000001",
    folderId: "folder-users",
    method: "POST",
    path: "/users",
    params: [],
    headers: [{ key: "Content-Type", value: "application/json" }],
    body: '{\n  "name": "Taylor Reed",\n  "role": "designer"\n}',
  },
  {
    _id: "65f000000000000000000014",
    name: "List posts",
    collectionId: "65f000000000000000000001",
    folderId: "folder-posts",
    method: "GET",
    path: "/posts",
    params: [{ key: "limit", value: "2" }],
    headers: [{ key: "Accept", value: "application/json" }],
    body: "",
  },
  {
    _id: "65f000000000000000000015",
    name: "Service health",
    collectionId: "65f000000000000000000002",
    folderId: null,
    method: "GET",
    path: "/health",
    params: [],
    headers: [{ key: "Accept", value: "application/json" }],
    body: "",
  },
];

export const seedEnvironments = [
  {
    _id: "65f000000000000000000021",
    name: "Local Demo",
    preset: "local-demo",
    variables: {
      baseUrl: "http://127.0.0.1:4030/api/mock",
      workspace: "Workspace Demo",
    },
    active: true,
  },
  {
    _id: "65f000000000000000000022",
    name: "Local Demo — QA",
    preset: "local-demo",
    variables: {
      baseUrl: "http://127.0.0.1:4030/api/mock",
      workspace: "Workspace QA",
    },
    active: false,
  },
];

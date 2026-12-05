"use client";

import {
  BookOpen,
  Boxes,
  Check,
  ChevronDown,
  ChevronRight,
  CircleAlert,
  Clock3,
  Copy,
  FileText,
  FolderPlus,
  Layers3,
  LoaderCircle,
  MoreHorizontal,
  Play,
  Plus,
  Search,
  Send,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import Link from "next/link";
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type {
  CollectionRecord,
  DocsRecord,
  EnvironmentRecord,
  Field,
  HistoryRecord,
  HttpMethod,
  RequestRecord,
  ResponseRecord,
} from "@/lib/types";

type NavView = "collections" | "history" | "docs";
type RequestEditorTab = "Params" | "Headers" | "Body" | "Examples";

async function apiRequest<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload.error ?? `Request failed (${response.status}).`);
  }
  return payload as T;
}

function jsonBody(value: unknown) {
  return typeof value === "string" ? value : JSON.stringify(value, null, 2);
}

function methodClass(method: string) {
  return `method method-${method.toLowerCase()}`;
}

function IconButton({
  label,
  onClick,
  children,
  className = "",
}: {
  label: string;
  onClick: () => void;
  children: ReactNode;
  className?: string;
}) {
  return (
    <button
      className={`icon-button ${className}`}
      type="button"
      title={label}
      aria-label={label}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

function FieldEditor({
  title,
  fields,
  onChange,
  placeholder,
}: {
  title: string;
  fields: Field[];
  onChange: (fields: Field[]) => void;
  placeholder: string;
}) {
  return (
    <div className="field-editor">
      <div className="field-head">
        <span className="field-check">
          <input type="checkbox" checked readOnly aria-label={`Enable ${title}`} />
        </span>
        <span>{title}</span>
        <span>Value</span>
        <span />
      </div>
      {fields.map((field, index) => (
        <div className="field-row" key={`${title}-${index}`}>
          <span className="field-check">
            <input
              type="checkbox"
              checked={field.enabled !== false}
              aria-label={`Enable ${field.key || title}`}
              onChange={(event) => {
                const next = [...fields];
                next[index] = { ...next[index], enabled: event.target.checked };
                onChange(next);
              }}
            />
          </span>
          <input
            aria-label={`${title} key ${index + 1}`}
            value={field.key}
            placeholder={placeholder}
            onChange={(event) => {
              const next = [...fields];
              next[index] = { ...next[index], key: event.target.value };
              onChange(next);
            }}
          />
          <input
            aria-label={`${title} value ${index + 1}`}
            value={field.value}
            placeholder="Value"
            onChange={(event) => {
              const next = [...fields];
              next[index] = { ...next[index], value: event.target.value };
              onChange(next);
            }}
          />
          <IconButton
            label={`Remove ${title.toLowerCase()}`}
            onClick={() => onChange(fields.filter((_, fieldIndex) => fieldIndex !== index))}
          >
            <X size={14} />
          </IconButton>
        </div>
      ))}
      <button
        className="add-row-button"
        type="button"
        onClick={() => onChange([...fields, { key: "", value: "" }])}
      >
        <Plus size={14} /> Add {title.toLowerCase()}
      </button>
    </div>
  );
}

export default function Workspace() {
  const [collections, setCollections] = useState<CollectionRecord[]>([]);
  const [requests, setRequests] = useState<RequestRecord[]>([]);
  const [environments, setEnvironments] = useState<EnvironmentRecord[]>([]);
  const [current, setCurrent] = useState<RequestRecord | null>(null);
  const [openTabs, setOpenTabs] = useState<RequestRecord[]>([]);
  const [selectedCollectionId, setSelectedCollectionId] = useState("");
  const [environmentId, setEnvironmentId] = useState("");
  const [navView, setNavView] = useState<NavView>("collections");
  const [requestTab, setRequestTab] = useState<RequestEditorTab>("Params");
  const [responseTab, setResponseTab] = useState<"Body" | "Headers">("Body");
  const [response, setResponse] = useState<ResponseRecord | null>(null);
  const [requestError, setRequestError] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [filter, setFilter] = useState("");
  const [openCollections, setOpenCollections] = useState<Record<string, boolean>>({});
  const [history, setHistory] = useState<HistoryRecord[]>([]);
  const [historyQuery, setHistoryQuery] = useState("");
  const [docs, setDocs] = useState<DocsRecord | null>(null);
  const [runPreview, setRunPreview] = useState<{
    collectionName: string;
    total: number;
    passed: number;
    failed: number;
    results: (ResponseRecord & { requestName: string; method: HttpMethod; path: string })[];
  } | null>(null);
  const [toast, setToast] = useState("");
  const [copied, setCopied] = useState(false);
  const [newRequestSequence, setNewRequestSequence] = useState(0);

  const loadWorkspace = useCallback(async () => {
    setLoading(true);
    try {
      const [nextCollections, nextRequests, nextEnvironments] = await Promise.all([
        apiRequest<CollectionRecord[]>("/api/collections"),
        apiRequest<RequestRecord[]>("/api/requests"),
        apiRequest<EnvironmentRecord[]>("/api/environments"),
      ]);
      setCollections(nextCollections);
      setRequests(nextRequests);
      setEnvironments(nextEnvironments);
      setSelectedCollectionId((selected) => selected || nextCollections[0]?._id || "");
      setEnvironmentId(
        (selected) =>
          selected ||
          nextEnvironments.find((environment) => environment.active)?._id ||
          nextEnvironments[0]?._id ||
          "",
      );
      setOpenCollections((previous) => {
        const next = { ...previous };
        for (const collection of nextCollections) {
          if (next[collection._id] === undefined) next[collection._id] = true;
        }
        return next;
      });
      setCurrent((previous) => {
        if (previous?.isNew) return previous;
        const refreshed = previous
          ? nextRequests.find((request) => request._id === previous._id)
          : undefined;
        return refreshed ?? nextRequests[0] ?? null;
      });
      setOpenTabs((previous) => {
        const refreshedTabs = previous.flatMap((tab) => {
          const refreshed = nextRequests.find((request) => request._id === tab._id);
          if (refreshed) return [refreshed];
          return tab.isNew ? [tab] : [];
        });
        return refreshedTabs.length ? refreshedTabs : nextRequests.slice(0, 1);
      });
    } catch (error) {
      setRequestError(error instanceof Error ? error.message : "Could not load the workspace.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void loadWorkspace(), 0);
    return () => window.clearTimeout(timer);
  }, [loadWorkspace]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 2600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (navView !== "history") return;
    const timer = window.setTimeout(() => {
      const query = encodeURIComponent(historyQuery);
      apiRequest<HistoryRecord[]>(`/api/history?q=${query}`)
        .then(setHistory)
        .catch((error) => setRequestError(error.message));
    }, 140);
    return () => window.clearTimeout(timer);
  }, [historyQuery, navView]);

  useEffect(() => {
    if (navView !== "docs" || docs) return;
    apiRequest<DocsRecord>("/api/docs")
      .then(setDocs)
      .catch((error) => setRequestError(error.message));
  }, [docs, navView]);

  const activeEnvironment = environments.find((environment) => environment._id === environmentId);
  const selectedCollection =
    collections.find((collection) => collection._id === selectedCollectionId) ??
    collections[0] ??
    null;

  const updateCurrent = (patch: Partial<RequestRecord>) => {
    if (!current) return;
    const next = { ...current, ...patch };
    setCurrent(next);
    setOpenTabs((tabs) => tabs.map((tab) => (tab._id === current._id ? next : tab)));
  };

  const activateRequest = (request: RequestRecord) => {
    setCurrent(request);
    setSelectedCollectionId(request.collectionId);
    setResponse(null);
    setRequestError("");
    setOpenTabs((tabs) =>
      tabs.some((tab) => tab._id === request._id) ? tabs : [...tabs, request],
    );
    setNavView("collections");
  };

  const addRequest = (collection = selectedCollection, folderId: string | null = null) => {
    if (!collection) {
      setToast("Create a collection before adding a request.");
      return;
    }
    const request: RequestRecord = {
      _id: `new-${newRequestSequence + 1}`,
      name: "New request",
      collectionId: collection._id,
      folderId,
      method: "GET",
      path: "/users",
      params: [],
      headers: [{ key: "Accept", value: "application/json" }],
      body: "",
      examples: [],
      isNew: true,
    };
    setNewRequestSequence(newRequestSequence + 1);
    setSelectedCollectionId(collection._id);
    setCurrent(request);
    setOpenTabs((tabs) => [...tabs.filter((tab) => !tab.isNew), request]);
    setResponse(null);
    setRequestError("");
    setRequestTab("Params");
    setNavView("collections");
  };

  const saveCurrent = async () => {
    if (!current) return;
    if (!current.name.trim()) {
      setRequestError("Give this request a name before saving.");
      return;
    }
    setBusy(true);
    setRequestError("");
    try {
      const saved = current.isNew
        ? await apiRequest<RequestRecord>("/api/requests", {
            method: "POST",
            body: JSON.stringify({
              name: current.name,
              collectionId: current.collectionId,
              folderId: current.folderId,
              method: current.method,
              path: current.path,
              params: current.params,
              headers: current.headers,
              body: current.body,
            }),
          })
        : await apiRequest<RequestRecord>(`/api/requests/${current._id}`, {
            method: "PATCH",
            body: JSON.stringify({
              name: current.name,
              folderId: current.folderId,
              method: current.method,
              path: current.path,
              params: current.params,
              headers: current.headers,
              body: current.body,
            }),
          });
      setCurrent(saved);
      setRequests((previous) =>
        current.isNew
          ? [...previous, saved]
          : previous.map((request) => (request._id === saved._id ? saved : request)),
      );
      setOpenTabs((tabs) =>
        current.isNew
          ? [...tabs.filter((tab) => tab._id !== current._id), saved]
          : tabs.map((tab) => (tab._id === saved._id ? saved : tab)),
      );
      setToast("Request saved");
    } catch (error) {
      setRequestError(error instanceof Error ? error.message : "Could not save this request.");
    } finally {
      setBusy(false);
    }
  };

  const sendCurrent = async () => {
    if (!current) return;
    setBusy(true);
    setRequestError("");
    setResponse(null);
    try {
      const result = await apiRequest<ResponseRecord & { requestName: string; path: string; method: HttpMethod }>(
        "/api/send",
        {
          method: "POST",
          body: JSON.stringify({
            requestId: current.isNew ? undefined : current._id,
            name: current.name,
            method: current.method,
            path: current.path,
            params: current.params,
            headers: current.headers,
            body: current.body,
            environmentName: activeEnvironment?.name ?? "Local Demo",
          }),
        },
      );
      setResponse(result);
      if (current.isNew) setToast("Preview response received — save the request to keep it.");
    } catch (error) {
      setRequestError(error instanceof Error ? error.message : "The local mock could not respond.");
    } finally {
      setBusy(false);
    }
  };

  const saveExample = async () => {
    if (!current || !response) return;
    let target = current;
    if (current.isNew) {
      setBusy(true);
      try {
        target = await apiRequest<RequestRecord>("/api/requests", {
          method: "POST",
          body: JSON.stringify({
            name: current.name,
            collectionId: current.collectionId,
            folderId: current.folderId,
            method: current.method,
            path: current.path,
            params: current.params,
            headers: current.headers,
            body: current.body,
          }),
        });
        setCurrent(target);
        setRequests((items) => [...items, target]);
        setOpenTabs((tabs) => [...tabs.filter((tab) => tab._id !== current._id), target]);
      } catch (error) {
        setRequestError(error instanceof Error ? error.message : "Save the request first.");
        setBusy(false);
        return;
      }
    }
    const name = window.prompt("Example name", `${response.status} ${response.statusText}`);
    if (!name?.trim()) return;
    setBusy(true);
    try {
      const saved = await apiRequest<RequestRecord>(`/api/requests/${target._id}/examples`, {
        method: "POST",
        body: JSON.stringify({
          name: name.trim(),
          status: response.status,
          body: jsonBody(response.body),
        }),
      });
      setCurrent(saved);
      setRequests((items) => items.map((item) => (item._id === saved._id ? saved : item)));
      setOpenTabs((tabs) => tabs.map((tab) => (tab._id === saved._id ? saved : tab)));
      setToast("Response example saved");
    } catch (error) {
      setRequestError(error instanceof Error ? error.message : "Could not save this example.");
    } finally {
      setBusy(false);
    }
  };

  const createCollection = async () => {
    const name = window.prompt("Collection name", "New collection");
    if (!name?.trim()) return;
    try {
      const collection = await apiRequest<CollectionRecord>("/api/collections", {
        method: "POST",
        body: JSON.stringify({ name: name.trim(), description: "" }),
      });
      setCollections((items) => [...items, collection]);
      setSelectedCollectionId(collection._id);
      setOpenCollections((items) => ({ ...items, [collection._id]: true }));
      setToast("Collection created");
    } catch (error) {
      setToast(error instanceof Error ? error.message : "Could not create collection.");
    }
  };

  const updateCollection = async (collection: CollectionRecord, action: "rename" | "delete") => {
    if (action === "rename") {
      const name = window.prompt("Rename collection", collection.name);
      if (!name?.trim() || name.trim() === collection.name) return;
      try {
        const updated = await apiRequest<CollectionRecord>(`/api/collections/${collection._id}`, {
          method: "PATCH",
          body: JSON.stringify({ name: name.trim() }),
        });
        setCollections((items) => items.map((item) => (item._id === updated._id ? updated : item)));
      } catch (error) {
        setToast(error instanceof Error ? error.message : "Could not rename collection.");
      }
      return;
    }
    if (!window.confirm(`Delete “${collection.name}” and its saved requests?`)) return;
    try {
      await apiRequest(`/api/collections/${collection._id}`, { method: "DELETE" });
      setCollections((items) => items.filter((item) => item._id !== collection._id));
      setRequests((items) => items.filter((item) => item.collectionId !== collection._id));
      if (selectedCollectionId === collection._id) setSelectedCollectionId("");
      if (current?.collectionId === collection._id) {
        setCurrent(null);
        setOpenTabs([]);
      }
      setToast("Collection deleted");
    } catch (error) {
      setToast(error instanceof Error ? error.message : "Could not delete collection.");
    }
  };

  const folderAction = async (
    collection: CollectionRecord,
    folderId?: string,
    action: "create" | "rename" | "delete" = "create",
  ) => {
    if (action === "create") {
      const name = window.prompt("Folder name", "New folder");
      if (!name?.trim()) return;
      try {
        const updated = await apiRequest<CollectionRecord>(
          `/api/collections/${collection._id}/folders`,
          { method: "POST", body: JSON.stringify({ name: name.trim() }) },
        );
        setCollections((items) => items.map((item) => (item._id === updated._id ? updated : item)));
        setToast("Folder created");
      } catch (error) {
        setToast(error instanceof Error ? error.message : "Could not create folder.");
      }
      return;
    }
    if (!folderId) return;
    if (action === "rename") {
      const existing = collection.folders.find((folder) => folder.id === folderId);
      const name = window.prompt("Rename folder", existing?.name ?? "");
      if (!name?.trim() || name.trim() === existing?.name) return;
      try {
        const updated = await apiRequest<CollectionRecord>(
          `/api/collections/${collection._id}/folders`,
          { method: "PATCH", body: JSON.stringify({ folderId, name: name.trim() }) },
        );
        setCollections((items) => items.map((item) => (item._id === updated._id ? updated : item)));
      } catch (error) {
        setToast(error instanceof Error ? error.message : "Could not rename folder.");
      }
      return;
    }
    if (!window.confirm("Delete this folder? Saved requests will move to the collection root.")) {
      return;
    }
    try {
      const updated = await apiRequest<CollectionRecord>(
        `/api/collections/${collection._id}/folders?folderId=${encodeURIComponent(folderId)}`,
        { method: "DELETE" },
      );
      setCollections((items) => items.map((item) => (item._id === updated._id ? updated : item)));
      setRequests((items) =>
        items.map((item) =>
          item.collectionId === collection._id && item.folderId === folderId
            ? { ...item, folderId: null }
            : item,
        ),
      );
      setToast("Folder deleted");
    } catch (error) {
      setToast(error instanceof Error ? error.message : "Could not delete folder.");
    }
  };

  const deleteCurrentRequest = async () => {
    if (!current || current.isNew) {
      setCurrent(null);
      return;
    }
    if (!window.confirm(`Delete “${current.name}”?`)) return;
    try {
      await apiRequest(`/api/requests/${current._id}`, { method: "DELETE" });
      setRequests((items) => items.filter((item) => item._id !== current._id));
      const nextTabs = openTabs.filter((tab) => tab._id !== current._id);
      setOpenTabs(nextTabs);
      setCurrent(nextTabs[nextTabs.length - 1] ?? null);
      setResponse(null);
      setToast("Request deleted");
    } catch (error) {
      setToast(error instanceof Error ? error.message : "Could not delete request.");
    }
  };

  const selectEnvironment = async (id: string) => {
    if (!id || id === environmentId) return;
    try {
      const selected = await apiRequest<EnvironmentRecord>("/api/environments", {
        method: "PATCH",
        body: JSON.stringify({ id }),
      });
      setEnvironmentId(selected._id);
      setEnvironments((items) => items.map((item) => ({ ...item, active: item._id === selected._id })));
    } catch (error) {
      setToast(error instanceof Error ? error.message : "Could not select environment.");
    }
  };

  const addEnvironment = async () => {
    const name = window.prompt("Name this safe local demo environment", "Local Demo — QA");
    if (!name?.trim()) return;
    try {
      const environment = await apiRequest<EnvironmentRecord>("/api/environments", {
        method: "POST",
        body: JSON.stringify({ name: name.trim(), preset: "local-demo" }),
      });
      setEnvironments((items) => [...items.map((item) => ({ ...item, active: false })), environment]);
      setEnvironmentId(environment._id);
      setToast("Demo environment added");
    } catch (error) {
      setToast(error instanceof Error ? error.message : "Could not add environment.");
    }
  };

  const runCollection = async (collection = selectedCollection) => {
    if (!collection) return;
    setBusy(true);
    setRequestError("");
    try {
      const result = await apiRequest<NonNullable<typeof runPreview>>("/api/run", {
        method: "POST",
        body: JSON.stringify({ collectionId: collection._id }),
      });
      setRunPreview(result);
    } catch (error) {
      setRequestError(error instanceof Error ? error.message : "Could not run this collection.");
    } finally {
      setBusy(false);
    }
  };

  const copyText = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setToast("Clipboard is not available in this browser.");
    }
  };

  const filteredCollections = useMemo(() => {
    const query = filter.trim().toLowerCase();
    return collections.filter((collection) => {
      if (!query) return true;
      return (
        collection.name.toLowerCase().includes(query) ||
        requests.some(
          (request) =>
            request.collectionId === collection._id &&
            (request.name.toLowerCase().includes(query) || request.path.toLowerCase().includes(query)),
        )
      );
    });
  }, [collections, filter, requests]);

  const allRequestCount = requests.length;

  if (loading) {
    return (
      <main className="loading-screen">
        <div className="loader-mark"><span /></div>
        <p>Opening your workspace…</p>
      </main>
    );
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <Link className="brand" href="/" aria-label="Postman Reference home">
          <span className="brand-symbol"><i /><i /><i /></span>
          <span>postman</span>
          <span className="brand-reference">REFERENCE</span>
        </Link>
        <div className="topbar-divider" />
        <button className="workspace-switcher" type="button" onClick={() => setToast("Workspace Demo · local-only")}>
          <span className="workspace-avatar">W</span>
          Workspace Demo
          <ChevronDown size={14} />
        </button>
        <nav className="top-links" aria-label="Workspace navigation">
          <button type="button" className={`top-link ${navView === "collections" ? "active" : ""}`} onClick={() => setNavView("collections")}>Overview</button>
          <button type="button" className={`top-link ${navView === "docs" ? "active" : ""}`} onClick={() => setNavView("docs")}>Explore</button>
          <button type="button" className={`top-link ${navView === "history" ? "active" : ""}`} onClick={() => setNavView("history")}>Monitor</button>
        </nav>
        <div className="topbar-spacer" />
        <button className="invite-button" type="button" onClick={() => setToast("This is a local single-user demo workspace.")}>
          <Plus size={15} /> Invite
        </button>
        <span className="avatar">A</span>
      </header>

      <div className="workspace-body">
        <aside className="icon-rail" aria-label="Workspace tools">
          <button className="rail-workspace active" type="button" title="Workspace"><Layers3 size={18} /></button>
          <div className="rail-divider" />
          <button
            className={`rail-button ${navView === "collections" ? "selected" : ""}`}
            type="button"
            title="Collections"
            aria-label="Collections"
            onClick={() => setNavView("collections")}
          ><Boxes size={18} /></button>
          <button
            className={`rail-button ${navView === "history" ? "selected" : ""}`}
            type="button"
            title="History"
            aria-label="History"
            onClick={() => setNavView("history")}
          ><Clock3 size={18} /></button>
          <button
            className={`rail-button ${navView === "docs" ? "selected" : ""}`}
            type="button"
            title="Documentation & mock routes"
            aria-label="Documentation & mock routes"
            onClick={() => setNavView("docs")}
          ><BookOpen size={18} /></button>
          <div className="rail-bottom">
            <button type="button" className="rail-button" title="Local demo safety" onClick={() => setToast("Requests run in-process against fixed synthetic fixtures only.")}>
              <Sparkles size={17} />
            </button>
          </div>
        </aside>

        <aside className="collection-sidebar">
          <div className="sidebar-heading">
            <div>
              <span className="eyebrow">MY WORKSPACE</span>
              <h1>{navView === "history" ? "History" : navView === "docs" ? "Documentation" : "Collections"}</h1>
            </div>
            {navView === "collections" && (
              <div className="sidebar-actions">
                <IconButton label="Create collection" onClick={() => void createCollection()}><Plus size={16} /></IconButton>
                <IconButton label="Add a folder" onClick={() => selectedCollection && void folderAction(selectedCollection)}><FolderPlus size={16} /></IconButton>
                <IconButton label="More workspace actions" onClick={() => setToast("Collection and folder actions are available beside each item.")}><MoreHorizontal size={17} /></IconButton>
              </div>
            )}
          </div>

          {navView === "collections" && (
            <>
              <label className="sidebar-search">
                <Search size={15} />
                <input value={filter} onChange={(event) => setFilter(event.target.value)} placeholder="Search collections" />
                {filter && <IconButton label="Clear search" onClick={() => setFilter("")}><X size={13} /></IconButton>}
              </label>
              <div className="collection-list">
                <div className="list-section-label">
                  <span>COLLECTIONS</span>
                  <span>{collections.length}</span>
                </div>
                {filteredCollections.map((collection) => {
                  const isOpen = openCollections[collection._id] !== false;
                  const collectionRequests = requests.filter((request) => request.collectionId === collection._id);
                  return (
                    <section className={`collection-group ${selectedCollectionId === collection._id ? "current-collection" : ""}`} key={collection._id}>
                      <div className="collection-row">
                        <button
                          className="collection-toggle"
                          type="button"
                          onClick={() => {
                            setSelectedCollectionId(collection._id);
                            setOpenCollections((items) => ({ ...items, [collection._id]: !isOpen }));
                          }}
                        >
                          {isOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                          <span className="collection-color" style={{ backgroundColor: collection.color }}><Boxes size={12} /></span>
                          <span className="collection-name">{collection.name}</span>
                          <span className="collection-count">{collectionRequests.length}</span>
                        </button>
                        <div className="row-actions">
                          <IconButton label={`Add request to ${collection.name}`} onClick={() => addRequest(collection)}><Plus size={14} /></IconButton>
                          <IconButton label={`Run ${collection.name}`} onClick={() => {
                            setSelectedCollectionId(collection._id);
                            void runCollection(collection);
                          }}><Play size={13} /></IconButton>
                          <IconButton label={`More actions for ${collection.name}`} onClick={() => {
                            const action = window.prompt("Type rename or delete", "rename");
                            if (action === "rename" || action === "delete") void updateCollection(collection, action);
                          }}><MoreHorizontal size={14} /></IconButton>
                        </div>
                      </div>
                      {isOpen && (
                        <div className="collection-children">
                          {collection.folders.map((folder) => {
                            const folderRequests = collectionRequests.filter((request) => request.folderId === folder.id);
                            return (
                              <div className="folder-group" key={folder.id}>
                                <div className="folder-row">
                                  <span className="tree-line" />
                                  <ChevronDown size={13} />
                                  <span className="folder-name">{folder.name}</span>
                                  <span className="folder-count">{folderRequests.length}</span>
                                  <div className="row-actions">
                                    <IconButton label={`Add request to ${folder.name}`} onClick={() => addRequest(collection, folder.id)}><Plus size={13} /></IconButton>
                                    <IconButton label={`Edit ${folder.name}`} onClick={() => {
                                      const action = window.prompt("Type rename or delete", "rename");
                                      if (action === "rename" || action === "delete") void folderAction(collection, folder.id, action);
                                    }}><MoreHorizontal size={13} /></IconButton>
                                  </div>
                                </div>
                                {folderRequests.map((request) => (
                                  <RequestTreeItem key={request._id} request={request} active={current?._id === request._id} onClick={() => activateRequest(request)} />
                                ))}
                              </div>
                            );
                          })}
                          {collectionRequests.filter((request) => !request.folderId).map((request) => (
                            <RequestTreeItem key={request._id} request={request} active={current?._id === request._id} onClick={() => activateRequest(request)} />
                          ))}
                          <button className="tree-add-link" type="button" onClick={() => void folderAction(collection)}>
                            <span className="tree-line" /><FolderPlus size={13} /> New folder
                          </button>
                        </div>
                      )}
                    </section>
                  );
                })}
                {filteredCollections.length === 0 && (
                  <div className="sidebar-empty">
                    <Boxes size={20} />
                    <p>{filter ? "No matching collections." : "Your workspace is ready for its first collection."}</p>
                    {!filter && <button className="text-button" type="button" onClick={() => void createCollection()}>Create collection</button>}
                  </div>
                )}
              </div>
              <div className="sidebar-footer">
                <div className="sidebar-count"><span>Requests</span><strong>{allRequestCount}</strong></div>
                <div className="sidebar-count"><span>Saved examples</span><strong>{requests.reduce((total, request) => total + (request.examples?.length ?? 0), 0)}</strong></div>
              </div>
            </>
          )}

          {navView === "history" && (
            <div className="history-sidebar">
              <label className="sidebar-search">
                <Search size={15} />
                <input value={historyQuery} onChange={(event) => setHistoryQuery(event.target.value)} placeholder="Search history" />
              </label>
              <p className="muted-sidebar-copy">Search by request, method, or route. History is stored locally in MongoDB.</p>
            </div>
          )}
          {navView === "docs" && (
            <div className="docs-sidebar">
              <div className="docs-sidebar-item active"><FileText size={15} /> Workspace API</div>
              <p className="muted-sidebar-copy">Reference docs and built-in mock routes.</p>
            </div>
          )}
        </aside>

        <section className="main-area">
          <div className="main-toolbar">
            <div className="breadcrumb">
              <span>{navView === "collections" ? selectedCollection?.name ?? "Workspace" : navView === "history" ? "Request history" : "Workspace API"}</span>
              {navView === "collections" && current && <><ChevronRight size={13} /><span className="breadcrumb-current">{current.name}</span></>}
            </div>
            <div className="toolbar-right">
              <div className="environment-control">
                <span className="env-dot" />
                <select
                  aria-label="Select demo environment"
                  value={environmentId}
                  onChange={(event) => void selectEnvironment(event.target.value)}
                >
                  {environments.map((environment) => <option value={environment._id} key={environment._id}>{environment.name}</option>)}
                </select>
                <IconButton label="Add safe demo environment" onClick={() => void addEnvironment()}><Plus size={14} /></IconButton>
                <ChevronDown size={12} className="env-chevron" />
              </div>
              <span className="toolbar-divider" />
              <button className="toolbar-share" type="button" onClick={() => setToast("Sharing is disabled in this local single-user demo.")}>Share</button>
              <button className="toolbar-more" type="button" onClick={() => setToast("Local demo workspace · synthetic data only.")}><MoreHorizontal size={18} /></button>
            </div>
          </div>

          {navView === "collections" && (
            <>
              <div className="request-tabs">
                {openTabs.map((tab) => (
                  <button
                    className={`request-tab ${current?._id === tab._id ? "active" : ""}`}
                    type="button"
                    key={tab._id}
                    onClick={() => {
                      setCurrent(tab);
                      setSelectedCollectionId(tab.collectionId);
                      setResponse(null);
                    }}
                  >
                    <span className={methodClass(tab.method)}>{tab.method}</span>
                    <span>{tab.name || "New request"}</span>
                    {current?._id === tab._id && (
                      <span className="tab-close" role="button" tabIndex={0} aria-label="Close tab" onClick={(event) => {
                        event.stopPropagation();
                        const nextTabs = openTabs.filter((item) => item._id !== tab._id);
                        setOpenTabs(nextTabs);
                        setCurrent(nextTabs[nextTabs.length - 1] ?? null);
                      }}><X size={12} /></span>
                    )}
                  </button>
                ))}
                <IconButton label="New request tab" onClick={() => addRequest()}><Plus size={16} /></IconButton>
              </div>

              {current ? (
                <div className="request-workspace">
                  <div className="request-editor">
                    <div className="request-title-row">
                      <div className="request-title">
                        <input
                          className="request-name-input"
                          aria-label="Request name"
                          value={current.name}
                          onChange={(event) => updateCurrent({ name: event.target.value })}
                        />
                        <span className="saved-indicator">{current.isNew ? "Not saved" : "Saved to collection"}</span>
                      </div>
                      <div className="request-title-actions">
                        {selectedCollection && (
                          <button className="run-button" type="button" disabled={busy} onClick={() => void runCollection()}>
                            <Play size={13} /> Run collection
                          </button>
                        )}
                        <IconButton label="Delete request" onClick={() => void deleteCurrentRequest()}><Trash2 size={15} /></IconButton>
                        <button className="save-button" type="button" disabled={busy} onClick={() => void saveCurrent()}>
                          {busy ? <LoaderCircle size={14} className="spin" /> : <Check size={14} />} Save
                        </button>
                      </div>
                    </div>

                    <div className="request-url-bar">
                      <select
                        className={`method-select method-${current.method.toLowerCase()}`}
                        aria-label="HTTP method"
                        value={current.method}
                        onChange={(event) => updateCurrent({ method: event.target.value as HttpMethod })}
                      >
                        {(["GET", "POST", "PUT", "PATCH", "DELETE"] as HttpMethod[]).map((method) => <option key={method} value={method}>{method}</option>)}
                      </select>
                      <input
                        className="url-input"
                        aria-label="Local mock route"
                        value={current.path}
                        onChange={(event) => updateCurrent({ path: event.target.value })}
                        onKeyDown={(event) => {
                          if (event.key === "Enter") void sendCurrent();
                        }}
                        placeholder="/users"
                      />
                      <button className="send-button" type="button" disabled={busy} onClick={() => void sendCurrent()}>
                        {busy ? <LoaderCircle size={15} className="spin" /> : <Send size={14} />}
                        {busy ? "Sending" : "Send"}
                        <ChevronDown size={12} />
                      </button>
                    </div>
                    <div className="request-base-url"><span className="env-dot" /> Safe local route <code>{activeEnvironment?.variables.baseUrl ?? "http://127.0.0.1:4030/api/mock"}</code><span className="request-base-note">No external requests</span></div>

                    <div className="editor-tabs">
                      {(["Params", "Headers", "Body", "Examples"] as RequestEditorTab[]).map((tab) => (
                        <button className={requestTab === tab ? "active" : ""} type="button" key={tab} onClick={() => setRequestTab(tab)}>
                          {tab}
                          {tab === "Params" && current.params.length > 0 && <span className="tab-count">{current.params.length}</span>}
                          {tab === "Headers" && current.headers.length > 0 && <span className="tab-count">{current.headers.length}</span>}
                          {tab === "Examples" && (current.examples?.length ?? 0) > 0 && <span className="tab-count">{current.examples?.length}</span>}
                        </button>
                      ))}
                    </div>

                    <div className="editor-content">
                      {requestTab === "Params" && (
                        <FieldEditor title="Parameter" fields={current.params} onChange={(params) => updateCurrent({ params })} placeholder="Key" />
                      )}
                      {requestTab === "Headers" && (
                        <FieldEditor title="Header" fields={current.headers} onChange={(headers) => updateCurrent({ headers })} placeholder="Header name" />
                      )}
                      {requestTab === "Body" && (
                        <div className="body-editor">
                          <div className="body-toolbar">
                            <div className="body-mode"><span className="mode-dot" /> raw <ChevronDown size={12} /><span className="body-mode-separator" /> JSON <ChevronDown size={12} /></div>
                            <span>Application / JSON</span>
                          </div>
                          <textarea
                            aria-label="JSON request body"
                            value={current.body}
                            onChange={(event) => updateCurrent({ body: event.target.value })}
                            spellCheck={false}
                            placeholder={'{\n  "name": "Taylor Reed"\n}'}
                          />
                          {current.body.trim() && (() => {
                            try {
                              JSON.parse(current.body);
                              return <span className="json-validation valid"><Check size={12} /> Valid JSON</span>;
                            } catch {
                              return <span className="json-validation invalid"><CircleAlert size={12} /> Check JSON syntax</span>;
                            }
                          })()}
                        </div>
                      )}
                      {requestTab === "Examples" && (
                        <div className="examples-list">
                          {(current.examples ?? []).length === 0 ? (
                            <div className="editor-empty"><FileText size={21} /><strong>No saved examples yet</strong><span>Send this request and save a response as an example.</span></div>
                          ) : (current.examples ?? []).map((example, index) => (
                            <button className="example-row" type="button" key={`${example.name}-${index}`} onClick={() => {
                              setResponse({ status: example.status, statusText: "Saved example", latencyMs: 0, headers: {}, body: JSON.parse(example.body || "null") });
                              setRequestTab("Examples");
                            }}>
                              <span className="example-status">{example.status}</span><span>{example.name}</span><ChevronRight size={14} />
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="response-panel">
                    <div className="response-heading">
                      <div className="response-heading-left">
                        <h3>Response</h3>
                        {response && (
                          <>
                            <span className={`status-pill ${response.status < 400 ? "success" : "error"}`}>{response.status} {response.statusText}</span>
                            <span className="response-metric">{response.latencyMs} ms</span>
                            <span className="response-metric">{new Blob([jsonBody(response.body)]).size} B</span>
                          </>
                        )}
                      </div>
                      <div className="response-heading-actions">
                        {response && current && !current.isNew && (
                          <button className="quiet-button" type="button" disabled={busy} onClick={() => void saveExample()}><FileText size={13} /> Save example</button>
                        )}
                        {response && (
                          <IconButton label="Copy response" onClick={() => void copyText(jsonBody(response.body))}>{copied ? <Check size={14} /> : <Copy size={14} />}</IconButton>
                        )}
                      </div>
                    </div>
                    <div className="response-tabs">
                      <button className={responseTab === "Body" ? "active" : ""} type="button" onClick={() => setResponseTab("Body")}>Body</button>
                      <button className={responseTab === "Headers" ? "active" : ""} type="button" onClick={() => setResponseTab("Headers")}>Headers{response && <span className="tab-count">{Object.keys(response.headers).length}</span>}</button>
                      <button type="button" onClick={() => setToast("Cookies are not used in this local demo.")}>Cookies</button>
                      <span className="response-format">JSON <ChevronDown size={12} /></span>
                    </div>
                    <div className="response-content">
                      {requestError && <div className="inline-error"><CircleAlert size={15} /><span>{requestError}</span><button type="button" onClick={() => setRequestError("")}><X size={14} /></button></div>}
                      {response ? (
                        responseTab === "Body" ? (
                          <pre className="json-viewer"><JsonPretty value={response.body} /></pre>
                        ) : (
                          <div className="response-headers">
                            {Object.entries(response.headers).map(([key, value]) => <div key={key}><code>{key}</code><span>{value}</span></div>)}
                          </div>
                        )
                      ) : (
                        <div className="response-empty">
                          <div className="response-empty-art"><span className="orbit orbit-one" /><span className="orbit orbit-two" /><span className="empty-window"><span /><span /><span /><i /></span></div>
                          <strong>Send a request to see the response</strong>
                          <span>Responses come from deterministic local fixtures. Nothing leaves this app.</span>
                        </div>
                      )}
                    </div>
                    <div className="response-footer">
                      <span>{response ? "Response received" : "Ready to send"}</span>
                      <span><span className="env-dot" /> Mock server <b>●</b></span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="workspace-empty">
                  <div className="empty-graphic"><Boxes size={31} /></div>
                  <h2>Make a request in your workspace</h2>
                  <p>Select a saved request, or create one to explore the local mock API.</p>
                  <button className="save-button" type="button" onClick={() => addRequest()}><Plus size={15} /> New request</button>
                  {collections.length === 0 && <button className="text-button" type="button" onClick={() => void createCollection()}>Create your first collection</button>}
                </div>
              )}
            </>
          )}

          {navView === "history" && (
            <div className="content-page history-page">
              <div className="page-title-row">
                <div><span className="eyebrow">LOCAL WORKSPACE</span><h2>Request history</h2><p>Browse recent mock responses and reopen saved requests.</p></div>
                <span className="history-total">{history.length} results</span>
              </div>
              <div className="history-table">
                <div className="history-table-head"><span>Request</span><span>Route</span><span>Status</span><span>Time</span><span>Environment</span></div>
                {history.map((item) => (
                  <button className="history-row" type="button" key={item._id} onClick={() => {
                    const match = requests.find((request) => request.method === item.method && request.path === item.path);
                    if (match) activateRequest(match);
                    else setToast("This was an unsaved request. Its response is preserved in history.");
                  }}>
                    <span><span className={methodClass(item.method)}>{item.method}</span><strong>{item.requestName}</strong></span>
                    <code>{item.path}</code>
                    <span className={`status-text ${item.status < 400 ? "ok" : "bad"}`}>{item.status}</span>
                    <span>{new Date(item.createdAt).toLocaleString()}</span>
                    <span>{item.environmentName}</span>
                  </button>
                ))}
                {history.length === 0 && <div className="table-empty"><Clock3 size={23} /><strong>No matching history</strong><span>Send a local request to start a history trail.</span></div>}
              </div>
            </div>
          )}

          {navView === "docs" && (
            <div className="content-page docs-page">
              {docs ? (
                <>
                  <div className="page-title-row docs-title-row">
                    <div><span className="eyebrow">REFERENCE DOCUMENTATION</span><h2>{docs.title}</h2><p>{docs.description}</p></div>
                    <button className="quiet-button" type="button" onClick={() => void copyText(`${window.location.origin}${docs.mockBase}`)}>{copied ? <Check size={14} /> : <Copy size={14} />} Copy mock base</button>
                  </div>
                  <div className="docs-safety-note"><Sparkles size={16} /><span>Mock routes are served by this app from fixed synthetic fixtures. They do not forward requests to another host.</span></div>
                  <section className="docs-section">
                    <div className="section-title"><h3>Built-in mock routes</h3><span>{docs.routes.length} routes</span></div>
                    {docs.routes.map((route) => (
                      <div className="docs-route" key={`${route.method}-${route.path}`}>
                        <span className={methodClass(route.method)}>{route.method}</span>
                        <code>{route.path}</code>
                        <span>{route.description}</span>
                        <button className="text-button" type="button" onClick={() => void copyText(`${window.location.origin}${route.path}`)}>Copy route</button>
                      </div>
                    ))}
                  </section>
                  <section className="docs-section">
                    <div className="section-title"><h3>Saved collections</h3><span>{docs.collections.length} collections</span></div>
                    {docs.collections.map((collection) => (
                      <div className="docs-collection" key={collection.id}>
                        <div><Boxes size={17} /><strong>{collection.name}</strong><span>{collection.description}</span></div>
                        {collection.requests.map((request) => (
                          <button className="docs-request" type="button" key={request.id} onClick={() => {
                            const saved = requests.find((item) => item._id === request.id);
                            if (saved) activateRequest(saved);
                          }}>
                            <span className={methodClass(request.method)}>{request.method}</span><code>{request.path}</code><span>{request.name}</span><ChevronRight size={14} />
                          </button>
                        ))}
                      </div>
                    ))}
                  </section>
                </>
              ) : (
                <div className="page-loading"><LoaderCircle className="spin" size={20} /> Loading docs…</div>
              )}
            </div>
          )}
        </section>
      </div>

      {runPreview && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setRunPreview(null);
        }}>
          <section className="run-modal" role="dialog" aria-modal="true" aria-labelledby="run-title">
            <div className="modal-heading">
              <div><span className="eyebrow">COLLECTION RUN PREVIEW</span><h2 id="run-title">{runPreview.collectionName}</h2></div>
              <IconButton label="Close run preview" onClick={() => setRunPreview(null)}><X size={17} /></IconButton>
            </div>
            <div className="run-summary"><span><Check size={15} /> {runPreview.passed} passed</span><span className={runPreview.failed ? "failed" : ""}><CircleAlert size={15} /> {runPreview.failed} failed</span><span>{runPreview.total} total</span></div>
            <div className="run-results">
              {runPreview.results.map((item, index) => (
                <div className="run-result-row" key={`${item.requestName}-${index}`}>
                  <span className={methodClass(item.method)}>{item.method}</span><strong>{item.requestName}</strong><code>{item.path}</code><span className={`status-text ${item.status < 400 ? "ok" : "bad"}`}>{item.status}</span><span>{item.latencyMs} ms</span>
                </div>
              ))}
              {runPreview.total === 0 && <div className="table-empty"><Play size={22} /><strong>No requests in this collection</strong><span>Add requests before running a collection.</span></div>}
            </div>
            <div className="modal-footer"><span>Preview only · all results are local and deterministic</span><button className="save-button" type="button" onClick={() => setRunPreview(null)}>Done</button></div>
          </section>
        </div>
      )}

      {toast && <div className="toast"><Check size={15} />{toast}</div>}
    </main>
  );
}

function RequestTreeItem({
  request,
  active,
  onClick,
}: {
  request: RequestRecord;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button className={`request-tree-item ${active ? "active" : ""}`} type="button" onClick={onClick}>
      <span className="tree-line" /><span className={methodClass(request.method)}>{request.method}</span><span className="tree-request-name">{request.name}</span>
    </button>
  );
}

function JsonPretty({ value }: { value: unknown }) {
  const text = jsonBody(value);
  const parts = text.split(/("(?:[^"\\]|\\.)*"(?=\s*:)|"(?:[^"\\]|\\.)*"|\b(?:true|false|null)\b|-?\b\d+(?:\.\d+)?\b)/g);
  return <>{parts.map((part, index) => {
    if (/^"(?:[^"\\]|\\.)*"(?=\s*:)$/.test(part)) return <span className="json-key" key={index}>{part}</span>;
    if (/^"(?:[^"\\]|\\.)*"$/.test(part)) return <span className="json-string" key={index}>{part}</span>;
    if (/^(true|false|null)$/.test(part)) return <span className="json-literal" key={index}>{part}</span>;
    if (/^-?\b\d/.test(part)) return <span className="json-number" key={index}>{part}</span>;
    return <span key={index}>{part}</span>;
  })}</>;
}

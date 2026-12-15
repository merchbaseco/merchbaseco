import {
  AccessClientError,
  type Catalog,
  type Connection,
  type Preset,
  createAccessClient,
} from "@/lib/access-client";
import { type FormEvent, useEffect, useState } from "react";
import { AccountMessage, SectionHeading } from "./account-ui";

const primary =
  "inline-flex min-h-11 items-center justify-center rounded-xl bg-gray-950 px-5 text-sm font-semibold text-white hover:bg-gray-800 disabled:opacity-40";
const quiet =
  "min-h-11 rounded-xl px-3 text-sm font-semibold text-gray-700 hover:bg-gray-100 disabled:opacity-50";
const group = "divide-y divide-gray-100 overflow-hidden rounded-2xl border border-gray-200";
const heading = "mb-3 font-display text-xl font-semibold tracking-tight";
const api = createAccessClient();

function Mark({ id }: { id: string }) {
  const product = id === "pod-stack" ? "factory" : id === "all" ? "merchbase" : id;
  return (
    <img
      width="28"
      height="28"
      className="size-7 shrink-0 rounded-lg object-contain"
      alt=""
      src={`/mcp-icons/${product}.${product === "factory" ? "svg" : "png"}`}
    />
  );
}

function CopyUrl({ url }: { url: string }) {
  const [state, set] = useState("Copy URL");
  useEffect(() => {
    if (state === "Copy URL") return;
    const timer = setTimeout(() => set("Copy URL"), 3000);
    return () => clearTimeout(timer);
  }, [state]);
  return (
    <div className="flex min-w-0 items-center gap-1 rounded-xl bg-gray-50 pl-3 pr-1">
      <input
        readOnly
        aria-label="Connection URL"
        onFocus={(event) => event.currentTarget.select()}
        value={url}
        className="min-w-0 flex-1 bg-transparent font-mono text-xs text-gray-600"
      />
      <button
        type="button"
        className={quiet}
        aria-live="polite"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(url);
            set("Copied");
          } catch {
            set("Select URL to copy");
          }
        }}
      >
        {state}
      </button>
    </div>
  );
}

export function McpConnections({ granted }: { granted: boolean }) {
  const [data, set] = useState<Catalog>();
  const [error, fail] = useState<AccessClientError>();
  const [edit, select] = useState<Connection | "new">();

  const [notice, notify] = useState("");
  useEffect(() => {
    let active = true;
    fail(undefined);
    api
      .connections()
      .then((value) => {
        if (active) set(value);
      })
      .catch((reason) => {
        if (active) fail(reason);
      });
    return () => {
      active = false;
    };
  }, []);
  if (error) return <AccountMessage error={error} onRetry={() => window.location.reload()} />;
  if (!data) return <output>Loading connections…</output>;
  if (edit)
    return (
      <Editor
        data={data}
        existing={edit === "new" ? undefined : edit}
        granted={granted}
        close={() => select(undefined)}
        saved={(value, message) => {
          set(value);
          select(undefined);
          notify(message);
        }}
      />
    );
  const presets = data.presets.filter((p) => !data.connections.some((c) => c.id === p.id));
  const label = (entry: Preset) =>
    data.products
      .filter((p) => entry.products.includes(p.id))
      .map((p) => p.title)
      .join(", ");
  return (
    <section className="max-w-4xl">
      <div className="flex flex-wrap items-start justify-between gap-5">
        <SectionHeading
          id="mcp-title"
          title="MCP connections"
          description="Connect your AI assistant to MerchBase. Use a preset or choose your own mix of products."
        />
        <button type="button" className={primary} disabled={!granted} onClick={() => select("new")}>
          New connection
        </button>
      </div>
      {!granted && (
        <p className="mt-6 text-gray-600">
          Your MerchBase access is inactive. Connections are unavailable until access resumes.
        </p>
      )}
      {notice && (
        <output className="block mt-5 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-900">
          {notice}
        </output>
      )}
      {data.connections.length > 0 && (
        <div className="mt-9">
          <h2 className={heading}>Your connections</h2>
          <div className={group}>
            {data.connections.map((entry) => (
              <button
                key={entry.id}
                type="button"
                className="flex w-full items-center justify-between gap-2 px-3 py-4 text-left hover:bg-gray-50 sm:gap-3 sm:px-5"
                onClick={() => select(entry)}
              >
                {entry.preset && <Mark id={entry.id} />}
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{entry.name}</span>
                  <span className="block truncate text-sm text-gray-600">
                    <span className="sm:hidden">
                      {entry.products.length} {entry.products.length === 1 ? "product" : "products"}
                    </span>
                    <span className="hidden sm:inline">{label(entry)}</span>
                  </span>
                </span>
                <span className="flex shrink-0 items-center gap-2 text-xs text-gray-500 sm:text-sm">
                  {entry.enabled ? (
                    entry.lastUsed ? (
                      <span title={new Date(entry.lastUsed).toLocaleString()}>
                        Last used{" "}
                        {new Date(entry.lastUsed).toLocaleDateString(undefined, {
                          month: "short",
                          day: "numeric",
                        })}
                      </span>
                    ) : (
                      "Unused"
                    )
                  ) : (
                    "Paused"
                  )}
                  <span aria-hidden="true" className="text-xl">
                    ›
                  </span>
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
      {presets.length > 0 && (
        <div className="mt-9">
          <h2 className={heading}>Quick setup</h2>
          <p className="mb-4 text-sm leading-6 text-gray-600">
            Paste a URL into your assistant’s MCP settings and sign in. The connection will appear
            here after first use.
          </p>
          <div className={group}>
            {presets
              .filter((p) => p.products.length > 1)
              .map((p) => (
                <div key={p.id} className="grid items-center gap-4 px-5 py-5 md:grid-cols-2">
                  <div>
                    <h3 className="flex items-center gap-2 font-semibold">
                      <Mark id={p.id} />
                      {p.name}
                    </h3>
                    <p className="mt-1 text-sm text-gray-600">{label(p)}</p>
                  </div>
                  <CopyUrl url={p.url} />
                </div>
              ))}
            {presets.some((p) => p.products.length === 1) && (
              <details>
                <summary className="cursor-pointer px-5 py-4 text-sm font-semibold">
                  Individual products
                </summary>
                {presets
                  .filter((p) => p.products.length === 1)
                  .map((p) => (
                    <div
                      key={p.id}
                      className="grid items-center gap-2 border-t border-gray-100 px-5 py-3 md:grid-cols-2"
                    >
                      <span className="flex items-center gap-3">
                        <Mark id={p.id} />
                        {p.name}
                      </span>
                      <CopyUrl url={p.url} />
                    </div>
                  ))}
              </details>
            )}
          </div>
        </div>
      )}
      <p className="mt-6 text-sm leading-6 text-gray-500">
        Clients using the same URL on your account share a product selection. Create separate
        connections to customize each one.
      </p>
    </section>
  );
}

interface EditorProps {
  data: Catalog;
  existing?: Connection;
  granted: boolean;
  close: () => void;
  saved: (value: Catalog, message: string) => void;
}
function Editor({ data, existing, granted, close, saved }: EditorProps) {
  const [name, rename] = useState(existing?.name ?? "");
  const [selected, choose] = useState(existing?.products ?? []);
  const [busy, setBusy] = useState(false);
  const [error, fail] = useState("");
  const [confirm, ask] = useState(false);
  const overlaps = data.connections.filter(
    (c) => c.enabled && c.id !== existing?.id && c.products.some((id) => selected.includes(id)),
  );
  const submit = async (action: "save" | "toggle" | "remove") => {
    if (busy) return;
    setBusy(true);
    fail("");
    try {
      const fields = { name: name.trim(), products: selected };
      if (!existing) {
        const next = await api.connections({ action: "create", ...fields });
        saved(next, "Connection created. Open it to copy its URL.");
      } else {
        const { id, revision, enabled } = existing;
        if (action === "remove") {
          saved(await api.connections({ action: "remove", id, revision }), "Connection removed.");
          return;
        }
        const toggling = action === "toggle";
        const next = await api.connections({
          action: "update",
          id,
          revision,
          enabled: toggling ? !enabled : enabled,
          ...(toggling ? { name: existing.name, products: existing.products } : fields),
        });
        saved(
          next,
          toggling && enabled
            ? "Connection paused."
            : "Saved. Reconnect your assistant to refresh its tools.",
        );
      }
    } catch (reason) {
      fail(reason instanceof AccessClientError ? reason.message : "Could not save the connection.");
      setBusy(false);
    }
  };
  const save = (event: FormEvent) => {
    event.preventDefault();
    void submit("save");
  };
  return (
    <form className="max-w-2xl" onSubmit={save}>
      <button
        type="button"
        onClick={close}
        disabled={busy}
        className="mb-5 text-sm font-semibold text-blue-700"
      >
        ‹ MCP connections
      </button>
      <SectionHeading
        id="connection-title"
        title={existing ? "Edit connection" : "New connection"}
        description="Choose the tools this URL offers. Your account permissions stay the same."
      />
      <fieldset disabled={busy} className="mt-7 space-y-6">
        {existing && <CopyUrl url={existing.url} />}
        <label className="block text-sm font-semibold">
          Connection name
          <input
            className="mt-2 block min-h-12 w-full rounded-xl border border-gray-200 px-4 text-base font-normal"
            placeholder="e.g. Research"
            value={name}
            onChange={(e) => rename(e.target.value)}
            maxLength={64}
            required
          />
        </label>
        <div>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-xl font-semibold">Products</h2>
            <span className="text-sm text-gray-500">{selected.length} selected</span>
          </div>
          <div className={group}>
            {data.products.map((product) => (
              <label
                key={product.id}
                className="flex min-h-14 cursor-pointer items-center justify-between px-4 hover:bg-gray-50"
              >
                <span className="flex items-center gap-3">
                  <Mark id={product.id} />
                  {product.title}
                </span>
                <input
                  type="checkbox"
                  className="size-5 accent-blue-600"
                  checked={selected.includes(product.id)}
                  onChange={(e) =>
                    choose(
                      e.target.checked
                        ? [...selected, product.id]
                        : selected.filter((key) => key !== product.id),
                    )
                  }
                />
              </label>
            ))}
          </div>
        </div>
        {overlaps.length > 0 && (
          <p className="text-sm leading-6 text-gray-600">
            Some tools also appear in {overlaps.map((c) => c.name).join(", ")}. Using both URLs in
            one assistant may duplicate tools.
          </p>
        )}
        {error && (
          <p role="alert" className="text-red-700">
            {error}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <button
            className={primary}
            type="submit"
            disabled={!granted || !name.trim() || !selected.length || confirm}
          >
            {existing ? "Save changes" : "Create connection"}
          </button>
          <button type="button" className={quiet} onClick={close}>
            Cancel
          </button>
        </div>
        {existing && (
          <div className="border-t border-gray-200 pt-5">
            <p className="mb-3 text-sm text-gray-600">
              Pausing stops requests to this URL for all your clients. It doesn’t revoke your
              MerchBase sign-in.
            </p>
            <button
              type="button"
              className={quiet}
              disabled={!granted && !existing.enabled}
              onClick={() => void submit("toggle")}
            >
              {existing.enabled ? "Pause connection" : "Resume connection"}
            </button>
            {!existing.preset && (
              <button
                type="button"
                className="min-h-11 px-3 text-sm font-semibold text-red-700"
                onClick={() => ask(true)}
              >
                Remove
              </button>
            )}
            {confirm && (
              <div className="mt-4 rounded-xl bg-red-50 p-4 text-sm">
                Remove this connection permanently? Clients using its URL will stop working.
                <div>
                  <button
                    type="button"
                    className="min-h-11 font-semibold text-red-700"
                    onClick={() => void submit("remove")}
                  >
                    Remove permanently
                  </button>
                  <button type="button" className={quiet} onClick={() => ask(false)}>
                    Keep connection
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </fieldset>
    </form>
  );
}

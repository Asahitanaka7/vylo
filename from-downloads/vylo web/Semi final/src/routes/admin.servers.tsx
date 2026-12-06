import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { PageHeader, Panel, StatusBadge, Segmented, btnPrimary, btnSoft, inputCls } from "@/components/admin/ui";
import {
  DataTable,
  FormModal,
  DetailSheet,
  KeyValues,
  MiniStat,
  StatStrip,
  Meter,
  TrendChart,
  opts,
  useConfirm,
  useRecordIntent,
  type Column,
  type FieldDef,
  type RowAction,
} from "@/components/admin/kit";
import { useDB, useActions, newId } from "@/lib/vlyo/store";
import { type GameServer } from "@/lib/vlyo/types";
import { allLabel } from "@/lib/vlyo/format";
import { exportCsv } from "@/lib/admin-csv";
import { adminHead } from "@/lib/admin-meta";
export const Route = createFileRoute("/admin/servers")({
  head: () => adminHead("Servers", "Operate VLYO Minecraft servers, inspect capacity and review simulated live metrics."),
  component: Page,
});
type Values = Pick<GameServer, "name" | "address" | "type" | "mode" | "region" | "mcVersion" | "capacity" | "description" | "featured">;
const blank: Values = {
  name: "",
  address: "",
  type: "Official",
  mode: "Survival",
  region: "India",
  mcVersion: "1.21.3",
  capacity: 100,
  description: "",
  featured: false,
};
const fields: FieldDef<Values>[] = [
  { name: "name", label: "Server name", required: true },
  {
    name: "address",
    label: "Address",
    required: true,
    validate: (v) => (/^[a-z0-9.-]+(?::\d{1,5})?$/i.test(String(v)) ? null : "Enter a hostname with an optional port"),
  },
  { name: "type", label: "Type", type: "select", options: opts(["Official", "Partner", "Community", "Esports"]), required: true },
  { name: "mode", label: "Game mode", required: true },
  { name: "region", label: "Region", required: true },
  { name: "mcVersion", label: "Minecraft version", required: true },
  {
    name: "capacity",
    label: "Player capacity",
    type: "number",
    min: 1,
    max: 100000,
    step: 1,
    required: true,
    validate: (v) => (Number.isInteger(v) ? null : "Use a whole number"),
  },
  { name: "description", label: "Description", type: "textarea", required: true },
  { name: "featured", label: "Featured server", type: "switch" },
];
const hash = (id: string) => Array.from(id).reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 11);
function Page() {
  const { servers } = useDB();
  const actions = useActions();
  const confirm = useConfirm();
  const [layout, setLayout] = useState<"cards" | "table">("cards");
  const [type, setType] = useState("");
  const [status, setStatus] = useState("");
  const [region, setRegion] = useState("");
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<{ id: string | null; values: Values } | null>(null);
  const [viewId, setViewId] = useState<string | null>(null);
  const [commands, setCommands] = useState<Record<string, string[]>>({});
  const [command, setCommand] = useState("");
  const view = servers.find((s) => s.id === viewId);
  const create = () => setEditing({ id: null, values: blank });
  useRecordIntent("servers", { onOpen: setViewId, onCreate: create });
  const edit = (s: GameServer) => setEditing({ id: s.id, values: { ...s } });
  const update = (s: GameServer, patch: Partial<GameServer>, message: string) => {
    actions.update("servers", s.id, patch);
    toast.success(message);
  };
  const operate = (s: GameServer, mode: "start" | "stop" | "restart" | "maintenance") =>
    confirm({
      title: `${mode.replace(/^./, (c) => c.toUpperCase())} ${s.name}?`,
      description:
        mode === "stop" || mode === "maintenance"
          ? "Players will be disconnected from this server."
          : "This updates the simulated server state; no remote server is contacted.",
      destructive: mode === "stop",
      onConfirm: () => {
        if (mode === "stop") update(s, { status: "offline", online: 0, cpu: 0, ram: 0, tps: 0 }, "Server stopped");
        else if (mode === "maintenance" && s.status !== "maintenance")
          update(s, { status: "maintenance", online: 0 }, "Maintenance mode enabled");
        else
          update(
            s,
            {
              status: "online",
              tps: 20,
              cpu: 12 + (hash(s.id) % 20),
              ram: 25 + (hash(s.id) % 25),
              online: mode === "restart" ? 0 : s.online,
            },
            mode === "restart" ? "Server restarted and back online" : "Server online",
          );
      },
    });
  const copy = async (s: GameServer) => {
    try {
      await navigator.clipboard.writeText(s.address);
      toast.success("Server address copied");
    } catch {
      toast.error("Unable to access clipboard");
    }
  };
  const rowActions: RowAction<GameServer>[] = [
    { label: "View", onSelect: (s) => setViewId(s.id) },
    { label: "Start", hidden: (s) => s.status !== "offline", onSelect: (s) => operate(s, "start") },
    { label: "Stop", hidden: (s) => s.status === "offline", onSelect: (s) => operate(s, "stop") },
    { label: "Restart", onSelect: (s) => operate(s, "restart") },
    { label: "Enable maintenance", hidden: (s) => s.status === "maintenance", onSelect: (s) => operate(s, "maintenance") },
    { label: "End maintenance", hidden: (s) => s.status !== "maintenance", onSelect: (s) => operate(s, "maintenance") },
    { label: "Feature", hidden: (s) => s.featured, onSelect: (s) => update(s, { featured: true }, "Server featured") },
    { label: "Unfeature", hidden: (s) => !s.featured, onSelect: (s) => update(s, { featured: false }, "Server unfeatured") },
    { label: "Edit", onSelect: edit },
    {
      label: "Delete",
      destructive: true,
      onSelect: (s) =>
        confirm({
          title: `Delete ${s.name}?`,
          description: "Remove this server from the VLYO directory.",
          destructive: true,
          onConfirm: () => {
            actions.remove("servers", s.id);
            if (viewId === s.id) setViewId(null);
            toast.success("Server deleted");
          },
        }),
    },
  ];
  const columns: Column<GameServer>[] = [
    {
      id: "name",
      header: "Server",
      sort: (s) => s.name,
      cell: (s) => (
        <div>
          <p className="font-medium">
            {s.featured ? "★ " : ""}
            {s.name}
          </p>
          <code className="text-xs text-muted-foreground">{s.address}</code>
        </div>
      ),
    },
    { id: "type", header: "Type", sort: (s) => s.type, cell: (s) => s.type },
    { id: "mode", header: "Mode", sort: (s) => s.mode, cell: (s) => s.mode },
    { id: "region", header: "Region", sort: (s) => s.region, cell: (s) => s.region },
    { id: "mc", header: "Minecraft", sort: (s) => s.mcVersion, cell: (s) => s.mcVersion },
    { id: "status", header: "Status", sort: (s) => s.status, cell: (s) => <StatusBadge value={s.status} /> },
    {
      id: "players",
      header: "Players",
      sort: (s) => s.online,
      csv: (s) => `${s.online}/${s.capacity}`,
      cell: (s) => (
        <div>
          {s.online}/{s.capacity}
          <Meter value={s.online} max={s.capacity} />
        </div>
      ),
    },
    { id: "cpu", header: "CPU", sort: (s) => s.cpu, cell: (s) => <Meter value={s.cpu} label="CPU" /> },
    { id: "ram", header: "RAM", sort: (s) => s.ram, cell: (s) => <Meter value={s.ram} label="RAM" /> },
    { id: "tps", header: "TPS", sort: (s) => s.tps, cell: (s) => s.tps.toFixed(1) },
    { id: "uptime", header: "Uptime", sort: (s) => s.uptime, cell: (s) => `${s.uptime.toFixed(2)}%` },
  ];
  const filtered = servers.filter(
    (s) =>
      (!type || s.type === type) &&
      (!status || s.status === status) &&
      (!region || s.region === region) &&
      `${s.name} ${s.address} ${s.mode}`.toLowerCase().includes(query.toLowerCase()),
  );
  const running = servers.filter((s) => s.status === "online" || s.status === "degraded");
  return (
    <div className="space-y-6">
      <PageHeader
        title="Servers"
        sub="Operate Global SMP, partner worlds and competitive Minecraft arenas."
        actions={
          <button className={btnPrimary} onClick={create}>
            Create server
          </button>
        }
      />
      <StatStrip>
        <MiniStat label="Online servers" value={running.length} />
        <MiniStat
          label="Players / capacity"
          value={`${servers.reduce((n, s) => n + s.online, 0)} / ${servers.reduce((n, s) => n + s.capacity, 0)}`}
        />
        <MiniStat label="Average TPS · running" value={(running.reduce((n, s) => n + s.tps, 0) / (running.length || 1)).toFixed(1)} />
        <MiniStat label="Degraded / offline" value={servers.filter((s) => s.status === "degraded" || s.status === "offline").length} />
        <MiniStat label="Average uptime" value={`${(servers.reduce((n, s) => n + s.uptime, 0) / (servers.length || 1)).toFixed(2)}%`} />
      </StatStrip>
      <div className="flex flex-wrap items-center gap-3">
        <Segmented
          options={[
            { value: "cards", label: "Cards" },
            { value: "table", label: "Table" },
          ]}
          value={layout}
          onChange={setLayout}
        />
        <input
          aria-label="Search servers"
          className={`${inputCls} max-w-xs`}
          placeholder="Search servers…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        {[
          { label: "Type", value: type, set: setType, options: [...new Set(servers.map((s) => s.type))] },
          { label: "Status", value: status, set: setStatus, options: ["online", "offline", "maintenance", "degraded"] },
          { label: "Region", value: region, set: setRegion, options: [...new Set(servers.map((s) => s.region))] },
        ].map((f) => (
          <select
            key={f.label}
            aria-label={f.label}
            className={`${inputCls} max-w-44`}
            value={f.value}
            onChange={(e) => f.set(e.target.value)}
          >
            <option value="">{allLabel(f.label)}</option>
            {f.options.map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </select>
        ))}
        <button
          className={btnSoft}
          onClick={() => {
            exportCsv(
              "vlyo-servers",
              filtered.map((s) => ({
                name: s.name,
                address: s.address,
                type: s.type,
                region: s.region,
                status: s.status,
                players: s.online,
                capacity: s.capacity,
                cpu: s.cpu,
                ram: s.ram,
                tps: s.tps,
                uptime: s.uptime,
              })),
            );
            toast.success("Server CSV exported");
          }}
        >
          Export CSV
        </button>
      </div>
      {layout === "table" ? (
        <DataTable
          rows={filtered}
          columns={columns}
          search={(s) => `${s.name} ${s.address}`}
          exportName="vlyo-servers"
          rowActions={rowActions}
          onRowClick={(s) => setViewId(s.id)}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((s) => (
            <Panel key={s.id} title={`${s.featured ? "★ " : ""}${s.name}`} action={<StatusBadge value={s.status} />}>
              <div className="space-y-4 p-5">
                <button
                  className="break-all text-left font-mono text-xs"
                  aria-label={`Copy address for ${s.name}`}
                  onClick={() => {
                    void copy(s);
                  }}
                >
                  {s.address} · Copy
                </button>
                <p className="text-xs text-muted-foreground">
                  {s.type} · {s.mode} · {s.region} · MC {s.mcVersion}
                </p>
                <p className="text-sm">
                  {s.online} / {s.capacity} players
                </p>
                <Meter label="Players" value={s.online} max={s.capacity} />
                <Meter label="CPU" value={s.cpu} />
                <Meter label="RAM" value={s.ram} />
                <p className="text-sm">
                  {s.tps.toFixed(1)} TPS · {s.uptime.toFixed(2)}% uptime
                </p>
                <div className="flex flex-wrap gap-2">
                  {rowActions
                    .filter((a) => !a.hidden?.(s))
                    .map((a) => (
                      <button key={a.label} className={btnSoft} onClick={() => a.onSelect(s)}>
                        {a.label}
                      </button>
                    ))}
                </div>
              </div>
            </Panel>
          ))}
          {!filtered.length && <p className="p-5 text-muted-foreground">No servers match these filters.</p>}
        </div>
      )}
      {editing && (
        <FormModal
          open
          wide
          onOpenChange={(o) => {
            if (!o) setEditing(null);
          }}
          title={editing.id ? "Edit server" : "Create server"}
          fields={fields}
          initial={editing.values}
          onSubmit={(v) => {
            if (servers.some((s) => s.id !== editing.id && s.address.toLowerCase() === v.address.toLowerCase()))
              return "This server address is already registered";
            const previous = servers.find((s) => s.id === editing.id);
            if (previous && v.capacity < previous.online) return "Capacity cannot be lower than the current player count";
            if (editing.id) actions.update("servers", editing.id, v);
            else actions.create("servers", { ...v, id: newId("SRV"), status: "offline", online: 0, uptime: 0, cpu: 0, ram: 0, tps: 0 });
            toast.success("Server saved");
            setEditing(null);
            return undefined;
          }}
        />
      )}
      <DetailSheet
        open={!!view}
        onOpenChange={(o) => {
          if (!o) setViewId(null);
        }}
        title={view?.name ?? "Server"}
        actions={
          view && (
            <button className={btnSoft} onClick={() => edit(view)}>
              Edit server
            </button>
          )
        }
        tabs={
          view
            ? [
                {
                  value: "overview",
                  label: "Overview",
                  content: (
                    <KeyValues
                      items={[
                        {
                          label: "Address",
                          value: (
                            <button
                              className="break-all text-left font-mono"
                              onClick={() => {
                                void copy(view);
                              }}
                            >
                              {view.address} · Copy
                            </button>
                          ),
                        },
                        { label: "Status", value: <StatusBadge value={view.status} /> },
                        { label: "Type / mode", value: `${view.type} / ${view.mode}` },
                        { label: "Region", value: view.region },
                        { label: "Minecraft", value: view.mcVersion },
                        { label: "Players", value: `${view.online}/${view.capacity}` },
                        { label: "Description", value: view.description },
                        { label: "Featured", value: view.featured ? "Yes" : "No" },
                        { label: "TPS", value: view.tps },
                        { label: "Uptime", value: `${view.uptime}%` },
                      ]}
                    />
                  ),
                },
                {
                  value: "metrics",
                  label: "Live metrics",
                  content: (
                    <div className="space-y-4">
                      <p className="text-xs text-muted-foreground">Sample 24-hour history; not live data.</p>
                      <TrendChart
                        data={Array.from({ length: 24 }, (_, hour) => {
                          const h = hash(view.id);
                          return {
                            hour: `${String(hour).padStart(2, "0")}:00`,
                            players: Math.round(view.capacity * (0.15 + ((h + hour * 13) % 65) / 100)),
                            cpu: 10 + ((h + hour * 7) % 80),
                            ram: 20 + ((h + hour * 3) % 70),
                          };
                        })}
                        x="hour"
                        series={[{ key: "players", label: "Players" }]}
                      />
                      <TrendChart
                        data={Array.from({ length: 24 }, (_, hour) => ({
                          hour: `${String(hour).padStart(2, "0")}:00`,
                          cpu: 10 + ((hash(view.id) + hour * 7) % 80),
                          ram: 20 + ((hash(view.id) + hour * 3) % 70),
                        }))}
                        x="hour"
                        series={[
                          { key: "cpu", label: "CPU %" },
                          { key: "ram", label: "RAM %" },
                        ]}
                      />
                    </div>
                  ),
                },
                {
                  value: "console",
                  label: "Console",
                  content: (
                    <div className="space-y-4">
                      <p className="text-xs text-muted-foreground">
                        Read-only simulated logs. Commands are audited locally and do not run on a real server.
                      </p>
                      <div
                        role="log"
                        className="max-h-96 space-y-2 overflow-auto rounded-xl border border-border bg-surface p-4 font-mono text-xs"
                      >
                        {Array.from(
                          { length: 8 },
                          (_, i) =>
                            `[${String(12 + Math.floor(i / 4)).padStart(2, "0")}:${String((hash(view.id) + i * 7) % 60).padStart(2, "0")}:00] [INFO] ${["World save completed", "Player profiles synchronized", `Server ${view.name} heartbeat received`, `Tick monitor: ${view.tps.toFixed(1)} TPS`][i % 4]}`,
                        )
                          .concat(commands[view.id] ?? [])
                          .map((line, i) => (
                            <p key={i}>{line}</p>
                          ))}
                      </div>
                      <form
                        className="flex gap-2"
                        onSubmit={(e) => {
                          e.preventDefault();
                          const text = command.trim();
                          if (!text) {
                            toast.error("Enter a console command");
                            return;
                          }
                          const response = "[SIMULATED] Command recorded; no remote execution performed.";
                          setCommands((previous) => ({ ...previous, [view.id]: [...(previous[view.id] ?? []), `> ${text}`, response] }));
                          actions.log({
                            action: "update",
                            module: "servers",
                            recordId: view.id,
                            recordLabel: view.name,
                            summary: `Simulated console command: ${text}`,
                            before: "",
                            after: response,
                          });
                          setCommand("");
                          toast.success("Console command recorded");
                        }}
                      >
                        <input
                          aria-label="Console command"
                          className={inputCls}
                          maxLength={256}
                          value={command}
                          onChange={(e) => setCommand(e.target.value)}
                          placeholder="Enter a simulated command"
                        />
                        <button className={btnPrimary} type="submit">
                          Send
                        </button>
                      </form>
                    </div>
                  ),
                },
              ]
            : []
        }
      />
    </div>
  );
}

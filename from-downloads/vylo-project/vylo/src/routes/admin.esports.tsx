import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Activity, Clock, Trophy, Users } from "lucide-react";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import { PageHeader, Panel, StatCard, StatusBadge, btnSoft } from "@/components/admin/ui";
import {
  BarsChart,
  TrendChart,
  DataTable,
  FormModal,
  UserCell,
  useConfirm,
  useRecordIntent,
  type FieldDef,
  type Column,
} from "@/components/admin/kit";
import { useDB, useActions } from "@/lib/vlyo/store";
import type { EsportsMode, Ranking, MatchResult } from "@/lib/vlyo/types";
import { inr, num, fmtDateTime } from "@/lib/vlyo/format";
import { adminHead } from "@/lib/admin-meta";
export const Route = createFileRoute("/admin/esports")({
  head: () => adminHead("Esports", "Manage competitive modes, ranked ladders and recent VYLO match results."),
  component: Page,
});
const fields: FieldDef<EsportsMode>[] = [
  { name: "description", label: "Description", required: true },
  { name: "teamSize", label: "Team size", required: true },
  { name: "rules", label: "Rules", type: "textarea", required: true },
  { name: "ranked", label: "Ranked", type: "switch" },
  { name: "enabled", label: "Enabled", type: "switch" },
];
function Page() {
  const db = useDB();
  const a = useActions();
  const confirm = useConfirm();
  const [edit, setEdit] = useState<EsportsMode | null>(null);
  const [rating, setRating] = useState<Ranking | null>(null);
  useRecordIntent("esports", {
    onOpen: (id) => {
      const m = db.esportsModes.find((x) => x.id === id);
      if (m) setEdit(m);
    },
    onCreate: () => setEdit(db.esportsModes[0] ?? null),
  });
  const change = (m: EsportsMode, patch: Partial<EsportsMode>) =>
    confirm({
      title: `Update ${m.name}?`,
      description: "This changes competitive matchmaking availability for this mode.",
      onConfirm: () => {
        a.update("esportsModes", m.id, patch);
        toast.success("Mode updated");
      },
    });
  const ranked = db.esportsModes.filter((m) => m.ranked);
  const ranks = [...db.rankings].sort((x, y) => y.rating - x.rating);
  const rankCols: Column<Ranking>[] = [
    { id: "rank", header: "Rank #", cell: (r) => ranks.filter((x) => x.modeId === r.modeId).findIndex((x) => x.id === r.id) + 1 },
    { id: "player", header: "Player", cell: (r) => <UserCell userId={r.userId} /> },
    { id: "rating", header: "Rating", cell: (r) => num(r.rating), sort: (r) => r.rating },
    { id: "wl", header: "W/L", cell: (r) => `${r.wins}/${r.losses}` },
    { id: "rate", header: "Win rate", cell: (r) => `${Math.round((r.wins / Math.max(1, r.wins + r.losses)) * 100)}%` },
    { id: "kills", header: "Kills", cell: (r) => num(r.kills), sort: (r) => r.kills },
    { id: "streak", header: "Streak", cell: (r) => r.streak },
  ];
  const resultCols: Column<MatchResult>[] = [
    { id: "mode", header: "Mode", cell: (r) => db.esportsModes.find((m) => m.id === r.modeId)?.name },
    { id: "winner", header: "Winner", cell: (r) => <UserCell userId={r.winnerUserId} /> },
    { id: "loser", header: "Loser", cell: (r) => <UserCell userId={r.loserUserId} /> },
    { id: "score", header: "Score", cell: (r) => r.score },
    { id: "duration", header: "Duration", cell: (r) => `${r.durationMin} min` },
    { id: "server", header: "Server", cell: (r) => db.servers.find((s) => s.id === r.serverId)?.name ?? "Removed server" },
    { id: "played", header: "Played", cell: (r) => fmtDateTime(r.playedAt), sort: (r) => r.playedAt },
  ];
  return (
    <div className="space-y-6">
      <PageHeader
        title="Esports"
        sub="Competitive Minecraft, fair ladders and healthy queues."
        actions={
          <button className={btnSoft} onClick={() => setEdit(db.esportsModes[0] ?? null)}>
            Edit mode rules
          </button>
        }
      />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Ranked players" value={num(new Set(db.rankings.map((r) => r.userId)).size)} icon={Users} />
        <StatCard label="Matches today" value={num(db.esportsModes.reduce((n, m) => n + m.matchesToday, 0))} icon={Activity} />
        <StatCard label="Live tournaments" value={String(db.tournaments.filter((t) => t.status === "live").length)} icon={Trophy} />
        <StatCard
          label="Average queue"
          value={`${Math.round(db.esportsModes.reduce((n, m) => n + m.avgQueueSec, 0) / Math.max(1, db.esportsModes.length))}s`}
          icon={Clock}
        />
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {db.esportsModes.map((m) => (
          <Panel key={m.id} title={m.name}>
            <div className="space-y-4 p-5">
              <p className="text-sm text-muted-foreground">{m.description}</p>
              <dl className="grid grid-cols-2 gap-3 text-sm">
                {[
                  ["Team size", m.teamSize],
                  ["Players", num(m.players)],
                  ["Matches today", num(m.matchesToday)],
                  ["Average queue", `${m.avgQueueSec}s`],
                ].map(([k, v]) => (
                  <div key={k}>
                    <dt className="text-muted-foreground">{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
              </dl>
              <div className="flex flex-wrap items-center gap-4">
                <label className="flex items-center gap-2 text-sm">
                  Ranked <Switch checked={m.ranked} onCheckedChange={(v) => change(m, { ranked: v })} />
                </label>
                <label className="flex items-center gap-2 text-sm">
                  Enabled <Switch checked={m.enabled} onCheckedChange={(v) => change(m, { enabled: v })} />
                </label>
                <button className={btnSoft} onClick={() => setEdit(m)}>
                  Edit rules
                </button>
              </div>
            </div>
          </Panel>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Panel title="Participation by mode">
          <BarsChart data={db.esportsModes} x="name" series={[{ key: "players", label: "Players" }]} />
        </Panel>
        <Panel title="Matches · last 30 days">
          <TrendChart data={db.dailyMetrics.slice(-30)} x="date" series={[{ key: "matches", label: "Matches" }]} />
        </Panel>
      </div>
      <DataTable
        title="Rankings"
        rows={ranks}
        columns={rankCols}
        exportName="vylo-rankings"
        search={(r) => db.users.find((u) => u.id === r.userId)?.name ?? r.userId}
        tabs={ranked.map((m) => ({ value: m.id, label: m.name, filter: (r: (typeof db.rankings)[number]) => r.modeId === m.id }))}
        rowActions={[
          { label: "Adjust rating", onSelect: setRating },
          {
            label: "Reset stats",
            onSelect: (r) =>
              confirm({
                title: "Reset player stats?",
                description: "Wins, losses, kills and streak will be reset. Rating stays unchanged.",
                destructive: true,
                onConfirm: () => {
                  a.update("rankings", r.id, { wins: 0, losses: 0, kills: 0, streak: 0 });
                  toast.success("Stats reset");
                },
              }),
          },
          {
            label: "Remove from leaderboard",
            destructive: true,
            onSelect: (r) =>
              confirm({
                title: "Remove from leaderboard?",
                description: "The ranking record will be deleted.",
                destructive: true,
                onConfirm: () => {
                  a.remove("rankings", r.id);
                  toast.success("Ranking removed");
                },
              }),
          },
        ]}
      />
      <DataTable
        title="Recent results"
        rows={db.matchResults}
        columns={resultCols}
        search={(r) => `${r.id} ${db.esportsModes.find((m) => m.id === r.modeId)?.name}`}
        exportName="vylo-match-results"
        initialSort={{ id: "played", desc: true }}
        rowActions={[
          {
            label: "Void result",
            destructive: true,
            onSelect: (r) =>
              confirm({
                title: "Void result?",
                description: "This removes the recorded result. Ladder statistics are managed separately.",
                destructive: true,
                onConfirm: () => {
                  a.remove("matchResults", r.id);
                  toast.success("Result voided");
                },
              }),
          },
        ]}
      />
      <Panel
        title="Tournament statistics"
        action={
          <Link to="/admin/tournaments" className={btnSoft}>
            Manage tournaments
          </Link>
        }
      >
        <div className="flex flex-wrap gap-5 p-5">
          {["draft", "registration", "upcoming", "live", "completed", "cancelled"].map((s) => (
            <div key={s}>
              <StatusBadge value={s} />
              <p className="mt-2 text-xl font-semibold">{db.tournaments.filter((t) => t.status === s).length}</p>
            </div>
          ))}
          <div>
            <p className="text-sm text-muted-foreground">Total prize pools</p>
            <p className="text-xl font-semibold">{inr(db.tournaments.reduce((n, t) => n + t.prizePool, 0))}</p>
          </div>
        </div>
      </Panel>
      {edit && (
        <FormModal
          open
          onOpenChange={(o) => {
            if (!o) setEdit(null);
          }}
          title={`Edit ${edit.name} rules`}
          fields={fields}
          initial={edit}
          onSubmit={(v) => {
            confirm({
              title: "Save competitive rules?",
              description: "Updated rules apply to this mode immediately.",
              onConfirm: () => {
                a.update("esportsModes", edit.id, v);
                setEdit(null);
                toast.success("Rules saved");
              },
            });
          }}
        />
      )}
      {rating && (
        <FormModal
          open
          onOpenChange={(o) => {
            if (!o) setRating(null);
          }}
          title="Adjust rating"
          fields={[{ name: "rating", label: "Rating", type: "number", required: true, min: 0, max: 10000 }]}
          initial={rating}
          onSubmit={(v) => {
            confirm({
              title: "Adjust competitive rating?",
              description: `Set rating to ${v.rating}.`,
              onConfirm: () => {
                a.update("rankings", rating.id, { rating: v.rating });
                setRating(null);
                toast.success("Rating adjusted");
              },
            });
          }}
        />
      )}
    </div>
  );
}

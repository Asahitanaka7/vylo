import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { PageHeader, StatusBadge, btnPrimary, btnSoft, inputCls } from "@/components/admin/ui";
import {
  DataTable,
  DetailSheet,
  FormModal,
  KeyValues,
  Meter,
  MiniStat,
  StatStrip,
  UserCell,
  opts,
  useConfirm,
  useRecordIntent,
  type FieldDef,
  type Column,
} from "@/components/admin/kit";
import { useDB, useActions, newId } from "@/lib/vlyo/store";
import type { Tournament, TournamentMatch, Team, Dispute } from "@/lib/vlyo/types";
import { fmtDateTime, inr } from "@/lib/vlyo/format";
import { adminHead } from "@/lib/admin-meta";
export const Route = createFileRoute("/admin/tournaments")({
  head: () => adminHead("Tournaments", "Run VYLO tournaments, team registrations, brackets, prizes and competitive disputes."),
  component: Page,
});
const statuses = ["draft", "registration", "upcoming", "live", "completed", "cancelled"];
const blank: Tournament = {
  id: "",
  name: "",
  modeId: "",
  format: "Single elimination",
  status: "draft",
  startAt: "",
  endAt: "",
  registrationCloses: "",
  maxTeams: 8,
  teamSize: 1,
  prizePool: 0,
  prizes: [],
  rules: "",
  registrations: [],
  matches: [],
  disputes: [],
  winnerTeamId: "",
  serverId: "",
};
const blankTeam: Team = { id: "", name: "", tag: "", region: "India", captainId: "", memberIds: [] };
function Page() {
  const db = useDB();
  const a = useActions();
  const confirm = useConfirm();
  const [edit, setEdit] = useState<Tournament | null>(null);
  const [teamEdit, setTeamEdit] = useState<Team | null>(null);
  const [viewId, setViewId] = useState<string | null>(null);
  const [addTeam, setAddTeam] = useState(false);
  const [dispute, setDispute] = useState(false);
  const [scores, setScores] = useState<Record<string, { a: number; b: number }>>({});
  const [winner, setWinner] = useState("");
  const view = db.tournaments.find((t) => t.id === viewId);
  const name = (id: string) => db.teams.find((t) => t.id === id)?.name ?? (id ? "Removed team" : "Awaiting winner");
  const open = (id: string) => {
    setViewId(id);
    setScores({});
    setWinner("");
  };
  useRecordIntent("tournaments", { onOpen: open, onCreate: () => setEdit(blank) });
  const fields: FieldDef<Tournament>[] = [
    { name: "name", label: "Name", required: true },
    {
      name: "modeId",
      label: "Game mode",
      type: "select",
      required: true,
      options: db.esportsModes.map((m) => ({ value: m.id, label: m.name })),
    },
    {
      name: "format",
      label: "Format",
      type: "select",
      required: true,
      options: opts(["Single elimination", "Double elimination", "Round robin"]),
    },
    { name: "status", label: "Status", type: "select", required: true, options: opts(statuses) },
    { name: "startAt", label: "Start", type: "datetime", required: true },
    {
      name: "registrationCloses",
      label: "Registration closes",
      type: "datetime",
      required: true,
      validate: (v, t) => (new Date(String(v)) > new Date(t.startAt) ? "Registration must close before the start" : null),
    },
    { name: "maxTeams", label: "Maximum teams", type: "select", required: true, options: opts(["4", "8", "16", "32"]) },
    { name: "teamSize", label: "Team size", type: "number", min: 1, max: 5, required: true },
    { name: "prizePool", label: "Prize pool (₹)", type: "number", min: 0, required: true },
    { name: "prizes", label: "Prizes", type: "tags" },
    { name: "rules", label: "Rules", type: "textarea", required: true },
    { name: "serverId", label: "Server", type: "select", required: true, options: db.servers.map((s) => ({ value: s.id, label: s.name })) },
  ];
  const teamFields: FieldDef<Team>[] = [
    { name: "name", label: "Team name", required: true },
    { name: "tag", label: "Tag", required: true, validate: (v) => (String(v).length > 6 ? "Use at most 6 characters" : null) },
    { name: "region", label: "Region", required: true },
    { name: "captainId", label: "Captain", type: "select", required: true, options: db.users.map((u) => ({ value: u.id, label: u.name })) },
    {
      name: "memberIds",
      label: "Members (up to 5)",
      type: "multiselect",
      required: true,
      options: db.users.map((u) => ({ value: u.id, label: u.name })),
      validate: (v, t) =>
        !Array.isArray(v) || v.length > 5
          ? "Choose up to 5 members"
          : !v.includes(t.captainId)
            ? "Include the captain in the members"
            : null,
    },
  ];
  const update = (t: Tournament, p: Partial<Tournament>, message = "Tournament updated") => {
    a.update("tournaments", t.id, p);
    toast.success(message);
  };
  const status = (t: Tournament, s: Tournament["status"]) =>
    confirm({
      title: `Set ${t.name} to ${s}?`,
      description: "The tournament status will change immediately.",
      destructive: s === "cancelled",
      onConfirm: () => {
        if (s === "live" && t.registrations.filter((r) => r.status === "approved").length < 2) {
          toast.error("Approve at least two teams first");
          return;
        }
        update(t, { status: s, ...(s === "completed" ? { endAt: new Date().toISOString() } : {}) });
      },
    });
  const registration = (t: Tournament, id: string, s: "approved" | "rejected" | "remove") =>
    confirm({
      title: s === "remove" ? "Remove registration?" : `${s === "approved" ? "Approve" : "Reject"} team?`,
      description: "Update this tournament registration.",
      destructive: s === "remove",
      onConfirm: () => {
        if (s === "approved" && t.registrations.filter((r) => r.status === "approved").length >= t.maxTeams) {
          toast.error("Tournament is full");
          return;
        }
        if (t.matches.length) {
          toast.error("Registrations are locked after bracket generation");
          return;
        }
        update(t, {
          registrations:
            s === "remove"
              ? t.registrations.filter((r) => r.teamId !== id)
              : t.registrations.map((r) => (r.teamId === id ? { ...r, status: s } : r)),
        });
      },
    });
  const generate = (t: Tournament) =>
    confirm({
      title: "Generate bracket?",
      description: "Pairs approved teams into round one, with empty slots in later rounds. Registrations will then be locked.",
      onConfirm: () => {
        const ids = t.registrations.filter((r) => r.status === "approved").map((r) => r.teamId);
        if (t.format !== "Single elimination") {
          toast.error("Automatic bracket generation supports Single elimination only. Change the format to generate a bracket.");
          return;
        }
        if (ids.length < 2 || ids.length > t.maxTeams || (ids.length & (ids.length - 1)) !== 0) {
          toast.error("Approve a power of two teams (2, 4, 8, 16 or 32) first");
          return;
        }
        const matches: TournamentMatch[] = [];
        for (let round = 1, count = ids.length / 2; count >= 1; round++, count /= 2)
          for (let i = 0; i < count; i++)
            matches.push({
              id: newId("TM"),
              round,
              teamA: round === 1 ? (ids[i * 2] ?? "") : "",
              teamB: round === 1 ? (ids[i * 2 + 1] ?? "") : "",
              scoreA: 0,
              scoreB: 0,
              status: "scheduled",
              scheduledAt: t.startAt,
            });
        update(t, { matches }, "Bracket generated");
      },
    });
  const complete = (t: Tournament, m: TournamentMatch) => {
    const s = scores[m.id] ?? { a: m.scoreA, b: m.scoreB };
    if (!m.teamA || !m.teamB || !Number.isInteger(s.a) || !Number.isInteger(s.b) || s.a < 0 || s.b < 0 || s.a === s.b) {
      toast.error("Both teams and non-negative, untied integer scores are required");
      return;
    }
    confirm({
      title: "Mark match complete?",
      description: "The winning team advances into its next-round slot. Completed results cannot be edited.",
      onConfirm: () => {
        a.update("tournaments", t.id, (current) => {
          const round = current.matches.filter((x) => x.round === m.round);
          const index = round.findIndex((x) => x.id === m.id);
          const next = current.matches.filter((x) => x.round === m.round + 1)[Math.floor(index / 2)];
          const win = s.a > s.b ? m.teamA : m.teamB;
          return {
            matches: current.matches.map((x) =>
              x.id === m.id
                ? { ...x, scoreA: s.a, scoreB: s.b, status: "completed" as const }
                : x.id === next?.id
                  ? { ...x, ...(index % 2 === 0 ? { teamA: win } : { teamB: win }) }
                  : x,
            ),
          };
        });
        toast.success("Result saved and winner advanced");
      },
    });
  };
  const columns: Column<Tournament>[] = [
    { id: "name", header: "Name", cell: (t) => t.name, sort: (t) => t.name },
    { id: "mode", header: "Mode", cell: (t) => db.esportsModes.find((m) => m.id === t.modeId)?.name },
    { id: "format", header: "Format", cell: (t) => t.format },
    { id: "start", header: "Start date", cell: (t) => fmtDateTime(t.startAt), sort: (t) => t.startAt },
    {
      id: "registrations",
      header: "Registrations",
      cell: (t) => (
        <div className="space-y-1">
          <span>
            {t.registrations.filter((r) => r.status === "approved").length}/{t.maxTeams}
          </span>
          <Meter value={t.registrations.filter((r) => r.status === "approved").length} max={t.maxTeams} />
        </div>
      ),
      csv: (t) => `${t.registrations.filter((r) => r.status === "approved").length}/${t.maxTeams}`,
    },
    { id: "prize", header: "Prize pool", cell: (t) => inr(t.prizePool), sort: (t) => t.prizePool },
    { id: "status", header: "Status", cell: (t) => <StatusBadge value={t.status} />, csv: (t) => t.status },
  ];
  const duplicate = (t: Tournament) => {
    a.create("tournaments", {
      ...t,
      id: newId("TRN"),
      name: `${t.name} · copy`,
      status: "draft",
      registrations: [],
      matches: [],
      disputes: [],
      winnerTeamId: "",
      endAt: "",
    });
    toast.success("Draft duplicated");
  };
  const remove = (t: Tournament) =>
    confirm({
      title: `Delete ${t.name}?`,
      description: "All registrations, bracket results and disputes in this tournament will be deleted.",
      destructive: true,
      onConfirm: () => {
        a.remove("tournaments", t.id);
        if (t.id === viewId) setViewId(null);
        toast.success("Tournament deleted");
      },
    });
  const matchList = (t: Tournament) => (
    <div className="space-y-6">
      {[...new Set(t.matches.map((m) => m.round))]
        .sort((x, y) => x - y)
        .map((round) => (
          <section key={round}>
            <h3 className="mb-3 font-semibold">Round {round}</h3>
            <div className="space-y-3">
              {t.matches
                .filter((m) => m.round === round)
                .map((m) => (
                  <div key={m.id} className="space-y-3 rounded-xl border border-border p-4">
                    <p className="text-sm">
                      {name(m.teamA)} vs {name(m.teamB)}
                    </p>
                    <StatusBadge value={m.status} />
                    <div className="flex flex-wrap items-center gap-2">
                      {(["a", "b"] as const).map((side) => (
                        <input
                          key={side}
                          aria-label={`Score ${side.toUpperCase()} ${m.id}`}
                          type="number"
                          min={0}
                          step={1}
                          disabled={m.status === "completed"}
                          className={`${inputCls} w-24`}
                          value={scores[m.id]?.[side] ?? (side === "a" ? m.scoreA : m.scoreB)}
                          onChange={(e) =>
                            setScores((prev) => ({
                              ...prev,
                              [m.id]: { ...(prev[m.id] ?? { a: m.scoreA, b: m.scoreB }), [side]: Number(e.target.value) },
                            }))
                          }
                        />
                      ))}
                      <button
                        className={btnSoft}
                        disabled={m.status === "completed" || !m.teamA || !m.teamB}
                        onClick={() => complete(t, m)}
                      >
                        Mark complete
                      </button>
                    </div>
                  </div>
                ))}
            </div>
          </section>
        ))}
      {!t.matches.length && (
        <p className="text-sm text-muted-foreground">No matches yet. Generate a bracket from approved registrations.</p>
      )}
    </div>
  );
  const approved = view?.registrations.filter((r) => r.status === "approved") ?? [];
  return (
    <div className="space-y-6">
      <PageHeader
        title="Tournaments"
        sub="From team registration to the final round: run fair Minecraft competition."
        actions={
          <div className="flex flex-wrap gap-2">
            <button className={btnSoft} onClick={() => setTeamEdit(blankTeam)}>
              Create team
            </button>
            <button className={btnPrimary} onClick={() => setEdit(blank)}>
              Create tournament
            </button>
          </div>
        }
      />
      <StatStrip>
        <MiniStat label="Tournaments" value={db.tournaments.length} />
        <MiniStat label="Registration open" value={db.tournaments.filter((t) => t.status === "registration").length} />
        <MiniStat label="Live" value={db.tournaments.filter((t) => t.status === "live").length} />
        <MiniStat label="Prize pools" value={inr(db.tournaments.reduce((n, t) => n + t.prizePool, 0))} />
        <MiniStat label="Teams" value={db.teams.length} />
      </StatStrip>
      <Tabs defaultValue="tournaments">
        <TabsList>
          <TabsTrigger value="tournaments">Tournaments</TabsTrigger>
          <TabsTrigger value="teams">Teams</TabsTrigger>
        </TabsList>
        <TabsContent value="tournaments">
          <DataTable
            rows={db.tournaments}
            columns={columns}
            exportName="vylo-tournaments"
            search={(t) => t.name}
            onRowClick={(t) => open(t.id)}
            tabs={[
              { value: "all", label: "All", filter: () => true },
              ...["registration", "upcoming", "live", "completed"].map((s) => ({
                value: s,
                label: s[0]!.toUpperCase() + s.slice(1),
                filter: (t: Tournament) => t.status === s,
              })),
              { value: "drafts", label: "Drafts / Cancelled", filter: (t) => t.status === "draft" || t.status === "cancelled" },
            ]}
            filters={[
              { id: "mode", label: "Mode", options: db.esportsModes.map((m) => ({ value: m.id, label: m.name })), get: (t) => t.modeId },
            ]}
            rowActions={[
              { label: "View", onSelect: (t) => open(t.id) },
              { label: "Edit", onSelect: setEdit },
              { label: "Open registration", onSelect: (t) => status(t, "registration") },
              { label: "Start (live)", onSelect: (t) => status(t, "live") },
              { label: "Complete", onSelect: (t) => status(t, "completed") },
              { label: "Cancel", onSelect: (t) => status(t, "cancelled") },
              { label: "Duplicate", onSelect: duplicate },
              { label: "Delete", destructive: true, onSelect: remove },
            ]}
          />
        </TabsContent>
        <TabsContent value="teams">
          <DataTable
            title="Teams"
            rows={db.teams}
            exportName="vylo-teams"
            search={(t) => `${t.name} ${t.tag} ${t.region}`}
            columns={[
              { id: "name", header: "Name", cell: (t) => t.name },
              { id: "tag", header: "Tag", cell: (t) => t.tag },
              { id: "region", header: "Region", cell: (t) => t.region },
              { id: "captain", header: "Captain", cell: (t) => <UserCell userId={t.captainId} /> },
              { id: "members", header: "Members", cell: (t) => t.memberIds.length },
            ]}
            rowActions={[
              { label: "Edit", onSelect: setTeamEdit },
              {
                label: "Delete",
                destructive: true,
                onSelect: (t) =>
                  confirm({
                    title: `Delete ${t.name}?`,
                    description: "Teams registered in tournaments cannot be deleted; remove their registrations first.",
                    destructive: true,
                    onConfirm: () => {
                      if (db.tournaments.some((x) => x.registrations.some((r) => r.teamId === t.id))) {
                        toast.error("Team is registered in a tournament");
                        return;
                      }
                      a.remove("teams", t.id);
                      toast.success("Team deleted");
                    },
                  }),
              },
            ]}
          />
        </TabsContent>
      </Tabs>
      <DetailSheet
        wide
        open={!!view}
        onOpenChange={(o) => {
          if (!o) setViewId(null);
        }}
        title={view?.name ?? "Tournament"}
        badges={view && <StatusBadge value={view.status} />}
        actions={
          view && (
            <>
              {(["registration", "live", "completed", "cancelled"] as const).map((s) => (
                <button key={s} className={btnSoft} onClick={() => status(view, s)}>
                  {s === "registration" ? "Open registration" : s === "live" ? "Start" : s === "completed" ? "Complete" : "Cancel"}
                </button>
              ))}
              <button className={btnSoft} onClick={() => setEdit(view)}>
                Edit
              </button>
              <button className={btnSoft} onClick={() => duplicate(view)}>
                Duplicate
              </button>
              <button className={btnSoft} onClick={() => remove(view)}>
                Delete
              </button>
            </>
          )
        }
        tabs={
          view
            ? [
                {
                  value: "overview",
                  label: "Overview",
                  content: (
                    <div className="space-y-5">
                      <KeyValues
                        items={[
                          { label: "Mode", value: db.esportsModes.find((m) => m.id === view.modeId)?.name },
                          { label: "Format", value: view.format },
                          { label: "Starts", value: fmtDateTime(view.startAt) },
                          { label: "Registration closes", value: fmtDateTime(view.registrationCloses) },
                          { label: "Prize pool", value: inr(view.prizePool) },
                          { label: "Server", value: db.servers.find((s) => s.id === view.serverId)?.name },
                        ]}
                      />
                      <p className="whitespace-pre-wrap text-sm">{view.rules}</p>
                    </div>
                  ),
                },
                {
                  value: "registrations",
                  label: "Registrations",
                  content: (
                    <div className="space-y-4">
                      <button className={btnSoft} disabled={!!view.matches.length} onClick={() => setAddTeam(true)}>
                        Add team
                      </button>
                      <DataTable
                        rows={view.registrations.map((r) => ({ ...r, id: r.teamId }))}
                        exportName="tournament-registrations"
                        search={(r) => name(r.teamId)}
                        columns={[
                          { id: "team", header: "Team", cell: (r) => name(r.teamId) },
                          { id: "status", header: "Status", cell: (r) => <StatusBadge value={r.status} /> },
                        ]}
                        rowActions={[
                          {
                            label: "Approve",
                            hidden: (r) => r.status !== "pending",
                            onSelect: (r) => registration(view, r.teamId, "approved"),
                          },
                          {
                            label: "Reject",
                            hidden: (r) => r.status !== "pending",
                            onSelect: (r) => registration(view, r.teamId, "rejected"),
                          },
                          { label: "Remove", destructive: true, onSelect: (r) => registration(view, r.teamId, "remove") },
                        ]}
                      />
                    </div>
                  ),
                },
                {
                  value: "teams",
                  label: "Teams",
                  content: (
                    <div className="space-y-4">
                      {approved.map((r) => {
                        const t = db.teams.find((x) => x.id === r.teamId);
                        return (
                          <section key={r.teamId} className="space-y-3 rounded-xl border border-border p-4">
                            <h3 className="font-semibold">{name(r.teamId)}</h3>
                            {t?.memberIds.map((id) => (
                              <UserCell key={id} userId={id} />
                            ))}
                          </section>
                        );
                      })}
                      {!approved.length && <p>No approved teams yet.</p>}
                    </div>
                  ),
                },
                { value: "matches", label: "Matches", content: matchList(view) },
                {
                  value: "bracket",
                  label: "Bracket",
                  content: (
                    <div className="space-y-4">
                      {!view.matches.length ? (
                        <>
                          <p className="text-sm text-muted-foreground">
                            Single elimination generation requires a power of two approved teams. Other formats may be administered through
                            existing match records.
                          </p>
                          <button className={btnSoft} disabled={approved.length < 2} onClick={() => generate(view)}>
                            Generate bracket
                          </button>
                        </>
                      ) : (
                        <div className="flex gap-5 relative overflow-x-auto pb-4">
                          {[...new Set(view.matches.map((m) => m.round))]
                            .sort((x, y) => x - y)
                            .map((round) => (
                              <section key={round} className="w-56 shrink-0 space-y-4">
                                <h3 className="font-semibold">Round {round}</h3>
                                {view.matches
                                  .filter((m) => m.round === round)
                                  .map((m) => (
                                    <div key={m.id} className="rounded-xl border border-border p-3 text-sm">
                                      {(["A", "B"] as const).map((side) => {
                                        const id = side === "A" ? m.teamA : m.teamB;
                                        const score = side === "A" ? m.scoreA : m.scoreB;
                                        const win = m.status === "completed" && (side === "A" ? m.scoreA > m.scoreB : m.scoreB > m.scoreA);
                                        return (
                                          <p
                                            key={side}
                                            className={`flex justify-between gap-2 rounded p-2 ${win ? "bg-brand-gradient font-semibold text-primary-foreground" : "text-muted-foreground"}`}
                                          >
                                            <span>{name(id)}</span>
                                            <span>{score}</span>
                                          </p>
                                        );
                                      })}
                                    </div>
                                  ))}
                              </section>
                            ))}
                        </div>
                      )}
                    </div>
                  ),
                },
                {
                  value: "prizes",
                  label: "Prizes & results",
                  content: (
                    <div className="space-y-4">
                      <h3 className="font-semibold">Prize pool · {inr(view.prizePool)}</h3>
                      <ul className="space-y-2">
                        {view.prizes.map((p, i) => (
                          <li key={i}>{p}</li>
                        ))}
                      </ul>
                      {view.winnerTeamId && <p>Winner: {name(view.winnerTeamId)}</p>}
                      <label className="block text-sm" htmlFor="winner-team">
                        Winner team
                      </label>
                      <select
                        id="winner-team"
                        className={inputCls}
                        value={winner || view.winnerTeamId}
                        onChange={(e) => setWinner(e.target.value)}
                      >
                        <option value="">Choose team</option>
                        {approved.map((r) => (
                          <option key={r.teamId} value={r.teamId}>
                            {name(r.teamId)}
                          </option>
                        ))}
                      </select>
                      <button
                        className={btnPrimary}
                        disabled={!(winner || view.winnerTeamId)}
                        onClick={() =>
                          confirm({
                            title: "Declare tournament winner?",
                            description: "The tournament will be marked completed and the winning team recorded.",
                            onConfirm: () =>
                              update(
                                view,
                                { winnerTeamId: winner || view.winnerTeamId, status: "completed", endAt: new Date().toISOString() },
                                "Winner declared",
                              ),
                          })
                        }
                      >
                        Declare winner
                      </button>
                    </div>
                  ),
                },
                {
                  value: "disputes",
                  label: "Disputes",
                  content: (
                    <div className="space-y-4">
                      <button className={btnSoft} onClick={() => setDispute(true)}>
                        Raise dispute
                      </button>
                      <DataTable
                        rows={view.disputes}
                        exportName="tournament-disputes"
                        search={(d) => d.reason}
                        columns={[
                          { id: "team", header: "Team", cell: (d) => name(d.teamId) },
                          { id: "match", header: "Match", cell: (d) => d.matchId },
                          { id: "reason", header: "Reason", cell: (d) => <p className="max-w-xs whitespace-normal">{d.reason}</p> },
                          { id: "status", header: "Status", cell: (d) => <StatusBadge value={d.status} /> },
                        ]}
                        rowActions={(["upheld", "rejected"] as const).map((s) => ({
                          label: s === "upheld" ? "Uphold" : "Reject",
                          hidden: (d: Dispute) => d.status !== "open",
                          onSelect: (d: Dispute) =>
                            confirm({
                              title: `${s === "upheld" ? "Uphold" : "Reject"} dispute?`,
                              description: "Record the dispute decision. Match scores are not automatically changed.",
                              onConfirm: () =>
                                update(
                                  view,
                                  { disputes: view.disputes.map((x) => (x.id === d.id ? { ...x, status: s } : x)) },
                                  "Dispute decided",
                                ),
                            }),
                        }))}
                      />
                    </div>
                  ),
                },
              ]
            : []
        }
      />
      {edit && (
        <FormModal
          wide
          open
          onOpenChange={(o) => {
            if (!o) setEdit(null);
          }}
          title={edit.id ? "Edit tournament" : "Create tournament"}
          initial={edit}
          fields={fields}
          onSubmit={(v) => {
            const max = Number(v.maxTeams);
            if (v.registrations.filter((r) => r.status === "approved").length > max)
              return "Capacity cannot be below approved registrations";
            if (v.id && v.matches.length && (v.modeId !== edit.modeId || v.format !== edit.format || max !== edit.maxTeams))
              return "Mode, format and capacity are locked after bracket generation";
            if (v.id) a.update("tournaments", v.id, { ...v, maxTeams: max });
            else a.create("tournaments", { ...v, maxTeams: max, id: newId("TRN") });
            setEdit(null);
            toast.success("Tournament saved");
           return undefined; }}
        />
      )}
      {teamEdit && (
        <FormModal
          wide
          open
          onOpenChange={(o) => {
            if (!o) setTeamEdit(null);
          }}
          title={teamEdit.id ? "Edit team" : "Create team"}
          initial={teamEdit}
          fields={teamFields}
          onSubmit={(v) => {
            if (
              db.teams.some(
                (t) => t.id !== v.id && (t.name.toLowerCase() === v.name.toLowerCase() || t.tag.toLowerCase() === v.tag.toLowerCase()),
              )
            )
              return "Team name or tag is already used";
            if (v.id) a.update("teams", v.id, v);
            else a.create("teams", { ...v, id: newId("TEAM") });
            setTeamEdit(null);
            toast.success("Team saved");
           return undefined; }}
        />
      )}
      {addTeam && view && (
        <FormModal
          open
          onOpenChange={setAddTeam}
          title="Add tournament team"
          initial={{ teamId: "" }}
          fields={[
            {
              name: "teamId",
              label: "Team",
              type: "select",
              required: true,
              options: db.teams
                .filter((t) => !view.registrations.some((r) => r.teamId === t.id))
                .map((t) => ({ value: t.id, label: t.name })),
            },
          ]}
          onSubmit={(v) => {
            if (view.registrations.length >= view.maxTeams) return "Registration capacity reached";
            a.update("tournaments", view.id, (t) => ({
              registrations: [...t.registrations, { teamId: v.teamId, status: "pending", registeredAt: new Date().toISOString() }],
            }));
            setAddTeam(false);
            toast.success("Team added for approval");
           return undefined; }}
        />
      )}
      {dispute && view && (
        <FormModal
          open
          onOpenChange={setDispute}
          title="Raise dispute"
          initial={{ matchId: "", teamId: "", reason: "" }}
          fields={[
            {
              name: "matchId",
              label: "Match",
              type: "select",
              required: true,
              options: view.matches.map((m) => ({ value: m.id, label: `Round ${m.round}: ${name(m.teamA)} vs ${name(m.teamB)}` })),
            },
            {
              name: "teamId",
              label: "Team",
              type: "select",
              required: true,
              options: approved.map((r) => ({ value: r.teamId, label: name(r.teamId) })),
            },
            { name: "reason", label: "Reason and evidence", type: "textarea", required: true },
          ]}
          onSubmit={(v) => {
            const m = view.matches.find((x) => x.id === v.matchId);
            if (!m || ![m.teamA, m.teamB].includes(v.teamId)) return "Choose a team participating in this match";
            a.update("tournaments", view.id, (t) => ({
              disputes: [...t.disputes, { ...v, id: newId("DSP"), status: "open", createdAt: new Date().toISOString() }],
            }));
            setDispute(false);
            toast.success("Dispute raised");
           return undefined; }}
        />
      )}
    </div>
  );
}

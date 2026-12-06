import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { adminHead } from "@/lib/admin-meta";
import { newId, useActions, useDB } from "@/lib/vlyo/store";
import type { EmailTemplate, Settings } from "@/lib/vlyo/types";
import { BrandLogo } from "@/components/logo";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DataTable, FormModal, useConfirm, useRecordIntent, type Column, type FieldDef } from "@/components/admin/kit";
import { PageHeader, Panel, Field, inputCls, textareaCls, btnPrimary, btnSoft, StatusBadge } from "@/components/admin/ui";

export const Route = createFileRoute("/admin/settings")({
  head: () => adminHead("Settings", "Configure VYLO branding, platform preferences, email templates and application behavior."),
  component: SettingsPage,
});

function Row({ label, sub, checked, onChange }: { label: string; sub?: string; checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <div>
        <p className="text-sm font-medium">{label}</p>
        {sub && <p className="text-xs text-muted-foreground">{sub}</p>}
      </div>
      <Switch aria-label={label} checked={checked} onCheckedChange={onChange} />
    </div>
  );
}

type TemplateForm = Pick<EmailTemplate, "name" | "subject" | "body" | "enabled">;
const VARIABLES = ["name", "email", "edition", "orderId", "ticketId", "siteName"];

function SettingsPage() {
  const saved = useDB((db) => db.settings);
  const actions = useActions();
  const confirm = useConfirm();
  const [draft, setDraft] = useState<Settings | null>(null);
  const settings = draft ?? saved;
  const dirty = draft !== null && JSON.stringify(draft) !== JSON.stringify(saved);
  const [tab, setTab] = useState("general");
  const [template, setTemplate] = useState<{
    id: string | null;
    values: TemplateForm;
  } | null>(null);

  useEffect(() => {
    if (draft && JSON.stringify(draft) === JSON.stringify(saved)) setDraft(null);
  }, [draft, saved]);

  const patch = (values: Partial<Settings>) => setDraft((current) => ({ ...(current ?? saved), ...values }));

  const createTemplate = () => {
    setTab("email");
    setTemplate({
      id: null,
      values: {
        name: "",
        subject: "",
        body: "Hello {{name}},\n\n",
        enabled: true,
      },
    });
  };

  useRecordIntent("settings", {
    onOpen: () => setTab("general"),
    onCreate: createTemplate,
  });

  const log = (summary: string, recordId = "settings", action: "update" | "export" = "update") =>
    actions.log({
      module: "settings",
      action,
      recordId,
      recordLabel: recordId === "settings" ? "Platform settings" : recordId,
      summary,
      before: "",
      after: "",
    });

  const save = () => {
    if (!settings.siteName.trim()) {
      toast.error("Site name is required.");
      setTab("general");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(settings.supportEmail.trim())) {
      toast.error("Enter a valid support email.");
      setTab("general");
      return;
    }
    if (!Number.isFinite(settings.sessionTimeoutMin) || settings.sessionTimeoutMin < 5 || settings.sessionTimeoutMin > 43_200) {
      toast.error("Session timeout must be between 5 and 43,200 minutes.");
      setTab("general");
      return;
    }
    actions.saveSingleton("settings", {
      ...settings,
      siteName: settings.siteName.trim(),
      supportEmail: settings.supportEmail.trim(),
      currency: "INR",
    });
    setDraft(null);
    toast.success("Settings saved");
  };

  const discard = () =>
    confirm({
      title: "Discard unsaved settings?",
      description: "Restore all settings and email templates to their saved values.",
      destructive: true,
      confirmLabel: "Discard changes",
      onConfirm: () => {
        setDraft(null);
        toast.success("Unsaved settings discarded");
      },
    });

  const templateFields: FieldDef<TemplateForm>[] = [
    { name: "name", label: "Template name", required: true },
    { name: "subject", label: "Subject", required: true },
    { name: "body", label: "Body", type: "textarea", rows: 10, required: true, span: 2 },
    { name: "enabled", label: "Enabled", type: "switch" },
  ];

  const templateColumns: Column<EmailTemplate>[] = [
    { id: "name", header: "Template", cell: (item) => item.name, sort: (item) => item.name },
    { id: "subject", header: "Subject", cell: (item) => item.subject, csv: (item) => item.subject },
    {
      id: "enabled",
      header: "Status",
      cell: (item) => <StatusBadge value={item.enabled ? "Enabled" : "Disabled"} />,
      csv: (item) => item.enabled,
    },
  ];

  const exportConfiguration = () => {
    const blob = new Blob([JSON.stringify(settings, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "vylo-configuration.json";
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    log(dirty ? "Exported configuration including unsaved draft" : "Exported platform configuration", "settings", "export");
    toast.success("Configuration exported");
  };

  const notificationRows: {
    key: keyof Settings["notifications"];
    label: string;
  }[] = [
    { key: "newTicket", label: "New support ticket" },
    { key: "failedPayment", label: "Failed payment" },
    { key: "serverDown", label: "Server unavailable" },
    { key: "newAppeal", label: "New ban appeal" },
    { key: "weeklyDigest", label: "Weekly ecosystem digest" },
  ];

  return (
    <>
      <PageHeader
        title="Settings"
        sub="Platform-wide options for the VYLO ecosystem."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {dirty && (
              <span role="status" className="text-xs text-chart-3">
                Unsaved changes
              </span>
            )}
            <button className={btnSoft} disabled={!dirty} onClick={discard}>
              Discard
            </button>
            <button className={btnPrimary} disabled={!dirty} onClick={save}>
              Save settings
            </button>
          </div>
        }
      />
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="mb-6 h-auto flex-wrap">
          <TabsTrigger value="general">General</TabsTrigger>
          <TabsTrigger value="branding">Branding</TabsTrigger>
          <TabsTrigger value="email">Email templates</TabsTrigger>
          <TabsTrigger value="notifications">Notifications</TabsTrigger>
          <TabsTrigger value="maintenance">Maintenance</TabsTrigger>
          <TabsTrigger value="application">Application</TabsTrigger>
          <TabsTrigger value="danger">Danger zone</TabsTrigger>
        </TabsList>

        <TabsContent value="general">
          <div className="grid gap-6 xl:grid-cols-2">
            <Panel title="Platform">
              <div className="space-y-4 p-5">
                <Field label="Site name">
                  <input className={inputCls} value={settings.siteName} onChange={(event) => patch({ siteName: event.target.value })} />
                </Field>
                <Field label="Support email">
                  <input
                    type="email"
                    className={inputCls}
                    value={settings.supportEmail}
                    onChange={(event) => patch({ supportEmail: event.target.value })}
                  />
                </Field>
                <Field label="Timezone">
                  <select className={inputCls} value={settings.timezone} onChange={(event) => patch({ timezone: event.target.value })}>
                    {Array.from(
                      new Set([settings.timezone, "Asia/Kolkata", "UTC", "Europe/London", "America/New_York", "Asia/Singapore"]),
                    ).map((zone) => (
                      <option key={zone} value={zone}>
                        {zone}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Language">
                  <select className={inputCls} value={settings.language} onChange={(event) => patch({ language: event.target.value })}>
                    {Array.from(new Set([settings.language, "English", "Hindi"])).map((language) => (
                      <option key={language} value={language}>
                        {language}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Currency">
                  <input className={inputCls} value="INR (₹)" readOnly />
                </Field>
              </div>
            </Panel>
            <Panel title="Registration & security">
              <div className="divide-y divide-border px-5">
                <Row
                  label="Registrations open"
                  sub="Allow players to create a new VYLO ID."
                  checked={settings.registrationsOpen}
                  onChange={(value) => patch({ registrationsOpen: value })}
                />
                <Row
                  label="Require email verification"
                  checked={settings.requireEmailVerification}
                  onChange={(value) => patch({ requireEmailVerification: value })}
                />
                <div className="py-4">
                  <Field label="Session timeout (minutes)">
                    <input
                      type="number"
                      min={5}
                      max={43200}
                      className={inputCls}
                      value={settings.sessionTimeoutMin}
                      onChange={(event) => patch({ sessionTimeoutMin: Number(event.target.value) })}
                    />
                  </Field>
                </div>
              </div>
            </Panel>
          </div>
        </TabsContent>

        <TabsContent value="branding">
          <div className="grid gap-6 xl:grid-cols-2">
            <Panel title="VYLO identity">
              <div className="space-y-4 p-5">
                <BrandLogo />
                <p className="text-xs text-muted-foreground">The VYLO brand logo remains the default identity.</p>
                {settings.logoUrl && (
                  <img src={settings.logoUrl} alt="Custom VYLO logo preview" className="max-h-32 max-w-full object-contain" />
                )}
                <Field label="Upload optional logo">
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className={inputCls}
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      if (!file) return;
                      if (!["image/png", "image/jpeg", "image/webp"].includes(file.type) || file.size > 2 * 1024 * 1024) {
                        toast.error("Choose a PNG, JPEG or WebP image under 2 MB.");
                        event.target.value = "";
                        return;
                      }
                      const reader = new FileReader();
                      reader.onload = () => {
                        if (typeof reader.result === "string") {
                          patch({ logoUrl: reader.result });
                          toast.success("Logo added to draft; save settings to apply");
                        }
                      };
                      reader.onerror = () => toast.error("The logo could not be read.");
                      reader.readAsDataURL(file);
                    }}
                  />
                </Field>
                {settings.logoUrl && (
                  <button
                    className={btnSoft}
                    onClick={() => {
                      patch({ logoUrl: "" });
                      log("Removed custom logo from settings draft");
                      toast.success("Custom logo removed from draft");
                    }}
                  >
                    Remove uploaded logo
                  </button>
                )}
              </div>
            </Panel>
            <Panel title="Appearance">
              <div className="space-y-4 p-5">
                <Field label={`Accent hue · ${settings.accentHue}°`}>
                  <input
                    type="range"
                    min={0}
                    max={360}
                    className="w-full"
                    value={settings.accentHue}
                    onChange={(event) => patch({ accentHue: Number(event.target.value) })}
                  />
                </Field>
                <div
                  aria-label="Accent gradient preview"
                  className="h-24 rounded-xl"
                  style={{
                    background: `linear-gradient(120deg, hsl(${settings.accentHue} 75% 45%), hsl(${(settings.accentHue + 45) % 360} 75% 60%))`,
                  }}
                />
                <Field label="Theme">
                  <select
                    className={inputCls}
                    value={settings.theme}
                    onChange={(event) => patch({ theme: event.target.value === "midnight" ? "midnight" : "dark" })}
                  >
                    <option value="dark">Dark</option>
                    <option value="midnight">Midnight</option>
                  </select>
                </Field>
                <Row label="Compact tables" checked={settings.compactTables} onChange={(value) => patch({ compactTables: value })} />
              </div>
            </Panel>
          </div>
        </TabsContent>

        <TabsContent value="email">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">
              Template edits remain in your draft until settings are saved. Test sends are simulated.
            </p>
            <button className={btnPrimary} onClick={createTemplate}>
              Add template
            </button>
          </div>
          <DataTable
            rows={settings.emailTemplates}
            columns={templateColumns}
            search={(item) => `${item.name} ${item.subject} ${item.body}`}
            exportName="vylo-email-templates"
            compact={settings.compactTables}
            onRowClick={(item) =>
              setTemplate({ id: item.id, values: { name: item.name, subject: item.subject, body: item.body, enabled: item.enabled } })
            }
            empty={{ title: "No email templates", description: "Add a template for VYLO player communications." }}
            rowActions={[
              {
                label: "Edit",
                onSelect: (item) =>
                  setTemplate({ id: item.id, values: { name: item.name, subject: item.subject, body: item.body, enabled: item.enabled } }),
              },
              {
                label: "Send test email",
                onSelect: (item) => {
                  log(`Simulated test email: ${item.name} to ${settings.supportEmail}`, item.id);
                  toast.success(`Test email simulated for ${settings.supportEmail}`);
                },
              },
              {
                label: "Delete template",
                destructive: true,
                onSelect: (item) =>
                  confirm({
                    title: `Delete ${item.name}?`,
                    description: "Remove this template from the settings draft. Save settings to apply.",
                    destructive: true,
                    confirmLabel: "Delete template",
                    onConfirm: () => {
                      patch({ emailTemplates: settings.emailTemplates.filter((candidate) => candidate.id !== item.id) });
                      log(`Deleted email template from draft: ${item.name}`, item.id);
                      toast.success("Template removed from draft");
                    },
                  }),
              },
            ]}
          />
        </TabsContent>

        <TabsContent value="notifications">
          <Panel title="Notify administrators when…">
            <div className="divide-y divide-border px-5">
              {notificationRows.map((item) => (
                <Row
                  key={item.key}
                  label={item.label}
                  checked={settings.notifications[item.key]}
                  onChange={(value) => patch({ notifications: { ...settings.notifications, [item.key]: value } })}
                />
              ))}
              <div className="py-4">
                <button
                  className={btnSoft}
                  onClick={() => {
                    actions.notify("VYLO test notification", "Your administration notification center is ready.", "settings");
                    log("Sent test administrator notification");
                    toast.success("Test notification sent");
                  }}
                >
                  Send test notification
                </button>
              </div>
            </div>
          </Panel>
        </TabsContent>

        <TabsContent value="maintenance">
          <Panel title="Platform availability">
            <div className="space-y-4 p-5">
              <Row
                label="Maintenance mode"
                sub="Restrict public access while platform work is in progress."
                checked={settings.maintenanceMode}
                onChange={(value) =>
                  confirm({
                    title: value ? "Enable maintenance mode?" : "Disable maintenance mode?",
                    description: "This updates your draft. Save settings to apply the availability change.",
                    destructive: value,
                    confirmLabel: value ? "Enable in draft" : "Disable in draft",
                    onConfirm: () => {
                      patch({ maintenanceMode: value });
                      log(`${value ? "Enabled" : "Disabled"} maintenance mode in settings draft`);
                      toast.success("Maintenance preference updated in draft");
                    },
                  })
                }
              />
              <Field label="Maintenance message">
                <textarea
                  className={textareaCls}
                  rows={4}
                  value={settings.maintenanceMessage}
                  onChange={(event) => patch({ maintenanceMessage: event.target.value })}
                />
              </Field>
              <Link to="/admin/status" className={btnSoft}>
                View system status
              </Link>
            </div>
          </Panel>
        </TabsContent>

        <TabsContent value="application">
          <Panel title="Windows & Android launchers">
            <div className="space-y-4 p-5">
              <Field label="Force update below version">
                <input
                  className={inputCls}
                  value={settings.launcher.forceUpdateBelow}
                  onChange={(event) => patch({ launcher: { ...settings.launcher, forceUpdateBelow: event.target.value } })}
                />
              </Field>
              <Row
                label="Usage telemetry"
                checked={settings.launcher.telemetry}
                onChange={(value) => patch({ launcher: { ...settings.launcher, telemetry: value } })}
              />
              <Row
                label="Crash reports"
                checked={settings.launcher.crashReports}
                onChange={(value) => patch({ launcher: { ...settings.launcher, crashReports: value } })}
              />
              <Field label="CDN region">
                <select
                  className={inputCls}
                  value={settings.launcher.cdnRegion}
                  onChange={(event) => patch({ launcher: { ...settings.launcher, cdnRegion: event.target.value } })}
                >
                  {Array.from(new Set([settings.launcher.cdnRegion, "auto", "India", "Singapore", "Europe", "North America"])).map(
                    (region) => (
                      <option key={region} value={region}>
                        {region}
                      </option>
                    ),
                  )}
                </select>
              </Field>
            </div>
          </Panel>
        </TabsContent>

        <TabsContent value="danger">
          <Panel title="Danger zone">
            <div className="space-y-4 p-5">
              <div className="flex flex-col justify-between gap-3 rounded-xl border border-destructive/30 p-4 sm:flex-row sm:items-center">
                <div>
                  <p className="text-sm font-medium">Reset sample data</p>
                  <p className="text-xs text-muted-foreground">Reset all collections and settings. Unsaved changes will also be lost.</p>
                </div>
                <button
                  className={btnSoft}
                  onClick={() =>
                    confirm({
                      title: "Reset all sample data?",
                      description: "All preview changes across the VYLO admin panel will be replaced with the original sample data.",
                      destructive: true,
                      confirmLabel: "Reset sample data",
                      onConfirm: () => {
                        actions.reset();
                        setDraft(null);
                        setTemplate(null);
                        log("Reset all sample data");
                        toast.success("Sample data reset");
                      },
                    })
                  }
                >
                  Reset sample data
                </button>
              </div>
              <div className="flex flex-col justify-between gap-3 rounded-xl border border-border p-4 sm:flex-row sm:items-center">
                <div>
                  <p className="text-sm font-medium">Export configuration</p>
                  <p className="text-xs text-muted-foreground">Download settings as JSON, including the current draft when present.</p>
                </div>
                <button className={btnSoft} onClick={exportConfiguration}>
                  Export configuration
                </button>
              </div>
            </div>
          </Panel>
        </TabsContent>
      </Tabs>

      {template && (
        <FormModal
          open
          wide
          onOpenChange={(open) => {
            if (!open) setTemplate(null);
          }}
          title={template.id ? "Edit email template" : "Add email template"}
          description="Use variable chips to append a variable to the message body. Save settings after editing."
          fields={templateFields}
          initial={template.values}
          onSubmit={(values) => {
            if (
              settings.emailTemplates.some(
                (item) => item.id !== template.id && item.name.trim().toLowerCase() === values.name.trim().toLowerCase(),
              )
            )
              return "A template with this name already exists.";
            const id = template.id ?? newId("TPL");
            const next: EmailTemplate = {
              ...values,
              id,
              name: values.name.trim(),
              subject: values.subject.trim(),
            };
            patch({
              emailTemplates: template.id
                ? settings.emailTemplates.map((item) => (item.id === template.id ? next : item))
                : [...settings.emailTemplates, next],
            });
            log(`${template.id ? "Edited" : "Added"} email template in settings draft: ${next.name}`, id);
            setTemplate(null);
            toast.success("Email template updated in draft");
            return undefined;
          }}
        >
          {(values, set) => (
            <div className="flex flex-wrap gap-2">
              {VARIABLES.map((variable) => (
                <button
                  key={variable}
                  type="button"
                  className={`${btnSoft} font-mono text-xs`}
                  onClick={() => set({ body: `${values.body}{{${variable}}}` })}
                >{`{{${variable}}}`}</button>
              ))}
            </div>
          )}
        </FormModal>
      )}
    </>
  );
}

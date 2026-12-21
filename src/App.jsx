import React, { useEffect, useMemo, useState } from "react";
import {
  ShieldAlert,
  Users,
  FileCheck2,
  ClipboardList,
  GraduationCap,
  Stethoscope,
  Building2,
  ShieldCheck,
  Download,
  Upload,
  Lock,
  Eye,
  LogOut,
  Megaphone,
  Search,
  CheckCircle2,
  XCircle,
  KeyRound,
  UserPlus,
  Link2,
} from "lucide-react";

const STORAGE_KEY = "my_clinical_proto_v1";

const ROLES = [
  "Student",
  "Professor",
  "Clinical Coordinator",
  "University Admin",
  "Super Admin",
];

const NAV_ITEMS = [
  { id: "dashboard", label: "Dashboard", roles: ROLES },
  { id: "courses", label: "Courses & Grades", roles: ["Student", "Professor", "University Admin", "Super Admin"] },
  { id: "restricted_grades", label: "Course Grades (403)", roles: ["Student", "Professor", "University Admin", "Super Admin"] },
  { id: "rotations", label: "Rotation Planner", roles: ["Student", "Clinical Coordinator", "University Admin", "Super Admin"] },
  { id: "compliance", label: "Site Compliance (403)", roles: ["Clinical Coordinator", "University Admin", "Super Admin"] },
  { id: "vault", label: "Document Vault", roles: ROLES },
  { id: "announcements", label: "Announcements", roles: ROLES },
  { id: "users", label: "User Management", roles: ["University Admin", "Super Admin"] },
  { id: "audit", label: "Immutable Audit Log", roles: ["University Admin", "Super Admin"] },
];

const INITIAL_USERS = [
  {
    id: "usr-1",
    name: "Maya Lin",
    email: "maya.lin@statehealth.edu",
    institution: "State Health University",
    role: "Student",
    status: "Active",
    mfaEnforced: true,
  },
  {
    id: "usr-2",
    name: "Dr. Marcus Vance",
    email: "mvance@statehealth.edu",
    institution: "State Health University",
    role: "Professor",
    status: "Active",
    mfaEnforced: true,
  },
  {
    id: "usr-3",
    name: "Elena Rostova",
    email: "erostova@metroclinical.org",
    institution: "Metro Clinical Network",
    role: "Clinical Coordinator",
    status: "Active",
    mfaEnforced: true,
  },
  {
    id: "usr-4",
    name: "David Chen",
    email: "dchen@statehealth.edu",
    institution: "State Health University",
    role: "University Admin",
    status: "Active",
    mfaEnforced: true,
  },
  {
    id: "usr-5",
    name: "Platform Root",
    email: "root@myclinical.io",
    institution: "Global Tenant",
    role: "Super Admin",
    status: "Active",
    mfaEnforced: true,
  },
];

const INITIAL_ROTATIONS = [
  { id: "rot-1", student: "Maya Lin", cohort: "BSN-2027-A", site: "Mercy General ICU", hours: "120 / 180", status: "Active", tenant: "State Health University" },
  { id: "rot-2", student: "Jordan Patel", cohort: "BSN-2027-A", site: "St. Jude Outpatient", hours: "64 / 180", status: "Planned", tenant: "State Health University" },
  { id: "rot-3", student: "Camille Brooks", cohort: "NP-2026-B", site: "Harbor Trauma Center", hours: "180 / 180", status: "Completed", tenant: "Metro Clinical Network" },
];

const INITIAL_DOCS = [
  {
    id: "doc-1",
    name: "NURS402_Syllabus_2026.pdf",
    category: "Syllabus",
    uploadedBy: "Dr. Marcus Vance",
    tenant: "State Health University",
    scanStatus: "Clean (ClamAV Sim)",
    signedUrlExpiry: null,
  },
  {
    id: "doc-2",
    name: "Site_Affiliation_Packet_Template.pdf",
    category: "Compliance",
    uploadedBy: "Elena Rostova",
    tenant: "Metro Clinical Network",
    scanStatus: "Clean (ClamAV Sim)",
    signedUrlExpiry: null,
  },
];

const INITIAL_ANNOUNCEMENTS = [
  {
    id: "ann-1",
    title: "Spring Rotation Onboarding Cutoff",
    author: "Elena Rostova",
    role: "Clinical Coordinator",
    body: "Submit de-identified placement checklists before Friday 5 PM. Do not include patient names, MRNs, or DOBs.",
    timestamp: "2026-12-20 09:15 UTC",
  },
];

function nowStamp() {
  return new Date().toISOString().replace("T", " ").slice(0, 19) + " UTC";
}

function csvEscape(val) {
  const s = String(val ?? "");
  return `"${s.replaceAll('"', '""')}"`;
}

export default function App() {
  const [state, setState] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch {
      // Ignore storage read errors in restricted contexts
    }
    return {
      activeRole: "Super Admin",
      impersonating: null,
      activeTab: "dashboard",
      deniedResource: null,
      users: INITIAL_USERS,
      rotations: INITIAL_ROTATIONS,
      docs: INITIAL_DOCS,
      announcements: INITIAL_ANNOUNCEMENTS,
      auditLogs: [
        {
          id: "aud-1",
          ts: nowStamp(),
          actor: "Platform Root",
          role: "Super Admin",
          action: "INIT_SEED",
          target: "my_clinical_proto_v1",
          outcome: "ALLOW",
        },
      ],
    };
  });

  const [search, setSearch] = useState("");
  const [newUser, setNewUser] = useState({
    name: "",
    email: "",
    institution: "State Health University",
    role: "Student",
  });
  const [announcementForm, setAnnouncementForm] = useState({ title: "", body: "" });
  const [uploadName, setUploadName] = useState("");

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage write errors
    }
  }, [state]);

  const effectiveRole = state.impersonating ? state.impersonating.role : state.activeRole;
  const effectiveActor = state.impersonating ? state.impersonating.name : `${state.activeRole} (Session)`;

  const appendAudit = (action, target, outcome = "ALLOW") => {
    setState((prev) => ({
      ...prev,
      auditLogs: [
        {
          id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          ts: nowStamp(),
          actor: prev.impersonating ? `${prev.impersonating.name} [IMPERSONATED]` : prev.activeRole,
          role: prev.impersonating ? prev.impersonating.role : prev.activeRole,
          action,
          target,
          outcome,
        },
        ...prev.auditLogs,
      ],
    }));
  };

  const handleNavClick = (item) => {
    const allowed = item.roles.includes(effectiveRole);
    if (!allowed) {
      setState((prev) => ({
        ...prev,
        activeTab: "denied",
        deniedResource: item.label,
        auditLogs: [
          {
            id: `aud-${Date.now()}`,
            ts: nowStamp(),
            actor: effectiveActor,
            role: effectiveRole,
            action: "RBAC_DENIED",
            target: item.label,
            outcome: "403_FORBIDDEN",
          },
          ...prev.auditLogs,
        ],
      }));
      return;
    }
    setState((prev) => ({ ...prev, activeTab: item.id, deniedResource: null }));
  };

  const handleRoleSwitch = (role) => {
    setState((prev) => ({
      ...prev,
      activeRole: role,
      impersonating: null,
      activeTab: "dashboard",
      deniedResource: null,
      auditLogs: [
        {
          id: `aud-${Date.now()}`,
          ts: nowStamp(),
          actor: role,
          role,
          action: "ROLE_SWITCH",
          target: "session_context",
          outcome: "ALLOW",
        },
        ...prev.auditLogs,
      ],
    }));
  };

  const startImpersonation = (user) => {
    if (effectiveRole !== "Super Admin" && effectiveRole !== "University Admin") return;
    setState((prev) => ({
      ...prev,
      impersonating: { id: user.id, name: user.name, role: user.role },
      activeTab: "dashboard",
      deniedResource: null,
      auditLogs: [
        {
          id: `aud-${Date.now()}`,
          ts: nowStamp(),
          actor: prev.activeRole,
          role: prev.activeRole,
          action: "IMPERSONATION_START",
          target: `${user.email} (${user.role})`,
          outcome: "ALLOW",
        },
        ...prev.auditLogs,
      ],
    }));
  };

  const stopImpersonation = () => {
    setState((prev) => ({
      ...prev,
      impersonating: null,
      auditLogs: [
        {
          id: `aud-${Date.now()}`,
          ts: nowStamp(),
          actor: prev.activeRole,
          role: prev.activeRole,
          action: "IMPERSONATION_END",
          target: prev.impersonating?.name || "session",
          outcome: "ALLOW",
        },
        ...prev.auditLogs,
      ],
    }));
  };

  const createUser = (e) => {
    e.preventDefault();
    if (!newUser.name.trim() || !newUser.email.trim()) return;
    const created = {
      id: `usr-${Date.now()}`,
      name: newUser.name.trim(),
      email: newUser.email.trim(),
      institution: newUser.institution,
      role: newUser.role,
      status: "Active",
      mfaEnforced: true,
    };
    setState((prev) => ({
      ...prev,
      users: [created, ...prev.users],
      auditLogs: [
        {
          id: `aud-${Date.now()}`,
          ts: nowStamp(),
          actor: effectiveActor,
          role: effectiveRole,
          action: "USER_CREATED",
          target: `${created.email} (${created.role})`,
          outcome: "ALLOW",
        },
        ...prev.auditLogs,
      ],
    }));
    setNewUser({ name: "", email: "", institution: "State Health University", role: "Student" });
  };

  const toggleUserStatus = (user) => {
    const nextStatus = user.status === "Active" ? "Suspended" : "Active";
    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) => (u.id === user.id ? { ...u, status: nextStatus } : u)),
      auditLogs: [
        {
          id: `aud-${Date.now()}`,
          ts: nowStamp(),
          actor: effectiveActor,
          role: effectiveRole,
          action: nextStatus === "Suspended" ? "USER_SUSPENDED" : "USER_ACTIVATED",
          target: user.email,
          outcome: "ALLOW",
        },
        ...prev.auditLogs,
      ],
    }));
  };

  const forceMfaReset = (user) => {
    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) => (u.id === user.id ? { ...u, mfaEnforced: true } : u)),
      auditLogs: [
        {
          id: `aud-${Date.now()}`,
          ts: nowStamp(),
          actor: effectiveActor,
          role: effectiveRole,
          action: "MFA_RESET_FORCED",
          target: user.email,
          outcome: "ALLOW",
        },
        ...prev.auditLogs,
      ],
    }));
  };

  const uploadMockDoc = (e) => {
    e.preventDefault();
    const cleanName = (uploadName || "Compliance_Packet_Draft.pdf").trim();
    const doc = {
      id: `doc-${Date.now()}`,
      name: cleanName,
      category: "Compliance Packet",
      uploadedBy: effectiveActor,
      tenant: "State Health University",
      scanStatus: "Clean (ClamAV Sim)",
      signedUrlExpiry: null,
    };
    setState((prev) => ({
      ...prev,
      docs: [doc, ...prev.docs],
      auditLogs: [
        {
          id: `aud-${Date.now()}`,
          ts: nowStamp(),
          actor: effectiveActor,
          role: effectiveRole,
          action: "DOC_UPLOAD_SCANNED",
          target: cleanName,
          outcome: "ALLOW",
        },
        ...prev.auditLogs,
      ],
    }));
    setUploadName("");
  };

  const issueSignedUrl = (doc) => {
    const expiry = new Date(Date.now() + 15 * 60 * 1000).toISOString().slice(11, 19) + " UTC (15m)";
    setState((prev) => ({
      ...prev,
      docs: prev.docs.map((d) => (d.id === doc.id ? { ...d, signedUrlExpiry: expiry } : d)),
      auditLogs: [
        {
          id: `aud-${Date.now()}`,
          ts: nowStamp(),
          actor: effectiveActor,
          role: effectiveRole,
          action: "SIGNED_URL_ISSUED",
          target: doc.name,
          outcome: "ALLOW",
        },
        ...prev.auditLogs,
      ],
    }));
  };

  const publishAnnouncement = (e) => {
    e.preventDefault();
    if (!announcementForm.title.trim() || !announcementForm.body.trim()) return;
    const post = {
      id: `ann-${Date.now()}`,
      title: announcementForm.title.trim(),
      author: effectiveActor,
      role: effectiveRole,
      body: announcementForm.body.trim(),
      timestamp: nowStamp(),
    };
    setState((prev) => ({
      ...prev,
      announcements: [post, ...prev.announcements],
      auditLogs: [
        {
          id: `aud-${Date.now()}`,
          ts: nowStamp(),
          actor: effectiveActor,
          role: effectiveRole,
          action: "ANNOUNCEMENT_PUBLISHED",
          target: post.title,
          outcome: "ALLOW",
        },
        ...prev.auditLogs,
      ],
    }));
    setAnnouncementForm({ title: "", body: "" });
  };

  const exportAuditCsv = () => {
    const header = ["id", "timestamp", "actor", "role", "action", "target", "outcome"].join(",");
    const rows = state.auditLogs.map((l) =>
      [l.id, l.ts, l.actor, l.role, l.action, l.target, l.outcome].map(csvEscape).join(",")
    );
    const blob = new Blob([[header, ...rows].join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "my-clinical-audit-log.csv";
    a.click();
    URL.revokeObjectURL(url);
    appendAudit("AUDIT_CSV_EXPORTED", "my-clinical-audit-log.csv", "ALLOW");
  };

  const resetPrototype = () => {
    localStorage.removeItem(STORAGE_KEY);
    window.location.reload();
  };

  const filteredLogs = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return state.auditLogs;
    return state.auditLogs.filter((l) =>
      [l.actor, l.role, l.action, l.target, l.outcome].some((v) => String(v).toLowerCase().includes(q))
    );
  }, [state.auditLogs, search]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {state.impersonating && (
        <div className="bg-amber-400 text-slate-950 px-4 py-2 text-sm font-semibold flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Eye className="w-4 h-4" />
            <span>
              Impersonating <strong>{state.impersonating.name}</strong> ({state.impersonating.role}) — all actions are
              audit-logged.
            </span>
          </div>
          <button
            onClick={stopImpersonation}
            className="px-3 py-1 rounded bg-slate-950 text-amber-300 hover:bg-slate-800 flex items-center gap-1"
          >
            <LogOut className="w-3.5 h-3.5" /> Exit View As
          </button>
        </div>
      )}

      <header className="border-b border-slate-800 bg-slate-900/90 px-5 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-indigo-600 flex items-center justify-center font-bold">
            <ShieldCheck className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="font-semibold tracking-tight">My Clinical LMS</div>
            <div className="text-xs text-slate-400">
              HIPAA/FERPA Prototype • Synthetic Data Only • Tenant Scoped
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <label className="text-xs text-slate-400" htmlFor="role-select">
            Test Role:
          </label>
          <select
            id="role-select"
            value={state.activeRole}
            onChange={(e) => handleRoleSwitch(e.target.value)}
            className="bg-slate-800 border border-slate-700 rounded-md px-2.5 py-1.5 text-sm text-white"
          >
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
          <button
            onClick={resetPrototype}
            className="text-xs px-2.5 py-1.5 rounded-md border border-slate-700 text-slate-300 hover:bg-slate-800"
          >
            Reset Seed
          </button>
        </div>
      </header>

      <div className="flex-1 flex flex-col md:flex-row">
        <aside className="w-full md:w-64 border-b md:border-b-0 md:border-r border-slate-800 bg-slate-900/50 p-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const allowed = item.roles.includes(effectiveRole);
            const active = state.activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleNavClick(item)}
                className={`w-full text-left px-3 py-2 rounded-lg text-sm flex items-center justify-between transition ${
                  active
                    ? "bg-indigo-600 text-white font-medium"
                    : allowed
                    ? "text-slate-300 hover:bg-slate-800"
                    : "text-slate-500 hover:bg-slate-900"
                }`}
              >
                <span>{item.label}</span>
                {!allowed && <Lock className="w-3.5 h-3.5 text-rose-400" />}
              </button>
            );
          })}
        </aside>

        <main className="flex-1 p-6 max-w-6xl">
          {state.activeTab === "denied" && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-950/30 p-6 space-y-3">
              <div className="flex items-center gap-2 text-rose-300 font-semibold text-lg">
                <ShieldAlert className="w-5 h-5" /> 403 Forbidden — RBAC Policy Enforced
              </div>
              <p className="text-sm text-slate-300">
                Role <strong>{effectiveRole}</strong> is not authorized to access{" "}
                <strong>{state.deniedResource}</strong>. This denial was recorded in the immutable audit log.
              </p>
            </div>
          )}

          {state.activeTab === "dashboard" && (
            <div className="space-y-6">
              <div>
                <h1 className="text-2xl font-semibold">Portal Overview — {effectiveRole}</h1>
                <p className="text-sm text-slate-400">
                  Cross-portal isolation is active. Prototype uses synthetic records only (no real PHI).
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard icon={GraduationCap} label="Active Users" value={state.users.filter((u) => u.status === "Active").length} />
                <StatCard icon={Stethoscope} label="Rotations" value={state.rotations.length} />
                <StatCard icon={FileCheck2} label="Scanned Docs" value={state.docs.length} />
                <StatCard icon={ClipboardList} label="Audit Events" value={state.auditLogs.length} />
              </div>
            </div>
          )}

          {state.activeTab === "courses" && (
            <div className="space-y-4">
              <h2 className="text-xl font-semibold">Courses & Grades</h2>
              <div className="rounded-xl border border-slate-800 bg-slate-900 p-4 space-y-2 text-sm">
                <div className="flex justify-between py-2 border-b border-slate-800">
                  <span>NURS 402 — Clinical Reasoning</span>
                  <span className="text-emerald-400 font-medium">94% (A)</span>
                </div>
                <div className="flex justify-between py-2">
                  <span>PHARM 310 — Applied Pharmacology</span>
                  <span className="text-indigo-300 font-medium">89% (B+)</span>
                </div>
              </div>
            </div>
          )}

          {state.activeTab === "rotations" && (
            <div className="space-y-4">
              <h2 className="text-xl font-semibold">Clinical Rotation Planner</h2>
              <div className="overflow-x-auto rounded-xl border border-slate-800">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-900 text-slate-400">
                    <tr>
                      <th className="p-3">Student</th>
                      <th className="p-3">Cohort</th>
                      <th className="p-3">Site</th>
                      <th className="p-3">Hours</th>
                      <th className="p-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800">
                    {state.rotations.map((r) => (
                      <tr key={r.id}>
                        <td className="p-3">{r.student}</td>
                        <td className="p-3">{r.cohort}</td>
                        <td className="p-3">{r.site}</td>
                        <td className="p-3">{r.hours}</td>
                        <td className="p-3">{r.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {state.activeTab === "compliance" && (
            <div className="space-y-4">
              <h2 className="text-xl font-semibold">Site Compliance & Approvals</h2>
              <div className="rounded-xl border border-slate-800 bg-slate-900 p-4 text-sm space-y-2">
                <div className="flex items-center gap-2 text-emerald-400">
                  <Building2 className="w-4 h-4" /> Mercy General ICU — BAA & Affiliation Verified (Synthetic)
                </div>
                <div className="flex items-center gap-2 text-amber-300">
                  <Building2 className="w-4 h-4" /> Harbor Trauma Center — Annual Attestation Pending Review
                </div>
              </div>
            </div>
          )}

          {state.activeTab === "vault" && (
            <div className="space-y-4">
              <h2 className="text-xl font-semibold">Secure Document Vault</h2>
              <form onSubmit={uploadMockDoc} className="flex flex-wrap gap-2">
                <input
                  value={uploadName}
                  onChange={(e) => setUploadName(e.target.value)}
                  placeholder="e.g., Immunizations_Redacted.pdf"
                  className="bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm flex-1 min-w-56"
                />
                <button className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-sm flex items-center gap-2">
                  <Upload className="w-4 h-4" /> Upload & Scan
                </button>
              </form>
              <div className="space-y-2">
                {state.docs.map((doc) => (
                  <div
                    key={doc.id}
                    className="rounded-xl border border-slate-800 bg-slate-900 p-4 flex flex-wrap items-center justify-between gap-3 text-sm"
                  >
                    <div>
                      <div className="font-medium">{doc.name}</div>
                      <div className="text-xs text-slate-400">
                        {doc.scanStatus} • Uploaded by {doc.uploadedBy}
                        {doc.signedUrlExpiry ? ` • Signed URL expires ${doc.signedUrlExpiry}` : ""}
                      </div>
                    </div>
                    <button
                      onClick={() => issueSignedUrl(doc)}
                      className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs flex items-center gap-1.5"
                    >
                      <Link2 className="w-3.5 h-3.5" /> 15m Signed URL
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {state.activeTab === "announcements" && (
            <div className="space-y-4">
              <div className="rounded-lg border border-amber-500/40 bg-amber-950/30 px-4 py-2.5 text-xs text-amber-200 flex items-center gap-2">
                <Megaphone className="w-4 h-4 shrink-0" />
                No-PHI Reminder: Do not enter patient names, MRNs, diagnoses, or DOBs in announcements.
              </div>
              <form onSubmit={publishAnnouncement} className="space-y-2 rounded-xl border border-slate-800 bg-slate-900 p-4">
                <input
                  value={announcementForm.title}
                  onChange={(e) => setAnnouncementForm((f) => ({ ...f, title: e.target.value }))}
                  placeholder="Announcement title"
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm"
                />
                <textarea
                  value={announcementForm.body}
                  onChange={(e) => setAnnouncementForm((f) => ({ ...f, body: e.target.value }))}
                  placeholder="De-identified guidance or cohort update..."
                  rows={3}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm"
                />
                <button className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-sm">
                  Publish Announcement
                </button>
              </form>
              <div className="space-y-2">
                {state.announcements.map((a) => (
                  <div key={a.id} className="rounded-xl border border-slate-800 bg-slate-900 p-4">
                    <div className="font-semibold">{a.title}</div>
                    <div className="text-xs text-slate-400 mb-1">
                      {a.author} ({a.role}) • {a.timestamp}
                    </div>
                    <p className="text-sm text-slate-300">{a.body}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {state.activeTab === "users" && (
            <div className="space-y-5">
              <h2 className="text-xl font-semibold">User Management & Account Controls</h2>
              <form onSubmit={createUser} className="grid grid-cols-1 md:grid-cols-5 gap-2 bg-slate-900 p-4 rounded-xl border border-slate-800">
                <input
                  value={newUser.name}
                  onChange={(e) => setNewUser((u) => ({ ...u, name: e.target.value }))}
                  placeholder="Full name"
                  className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm"
                />
                <input
                  value={newUser.email}
                  onChange={(e) => setNewUser((u) => ({ ...u, email: e.target.value }))}
                  placeholder="Email"
                  className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm"
                />
                <input
                  value={newUser.institution}
                  onChange={(e) => setNewUser((u) => ({ ...u, institution: e.target.value }))}
                  placeholder="Institution"
                  className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm"
                />
                <select
                  value={newUser.role}
                  onChange={(e) => setNewUser((u) => ({ ...u, role: e.target.value }))}
                  className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm"
                >
                  {ROLES.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
                <button className="bg-indigo-600 hover:bg-indigo-500 rounded-lg px-3 py-2 text-sm flex items-center justify-center gap-1.5">
                  <UserPlus className="w-4 h-4" /> Create
                </button>
              </form>

              <div className="space-y-2">
                {state.users.map((u) => (
                  <div
                    key={u.id}
                    className="rounded-xl border border-slate-800 bg-slate-900 p-4 flex flex-wrap items-center justify-between gap-3 text-sm"
                  >
                    <div>
                      <div className="font-medium flex items-center gap-2">
                        {u.name}
                        <span className="text-xs px-2 py-0.5 rounded bg-slate-800 text-indigo-300">{u.role}</span>
                        <span
                          className={`text-xs px-2 py-0.5 rounded ${
                            u.status === "Active" ? "bg-emerald-950 text-emerald-300" : "bg-rose-950 text-rose-300"
                          }`}
                        >
                          {u.status}
                        </span>
                      </div>
                      <div className="text-xs text-slate-400">
                        {u.email} • {u.institution} • MFA Enforced: {u.mfaEnforced ? "Yes" : "No"}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={() => startImpersonation(u)}
                        className="px-2.5 py-1.5 rounded bg-amber-500/20 text-amber-200 hover:bg-amber-500/30 text-xs flex items-center gap-1"
                      >
                        <Eye className="w-3.5 h-3.5" /> View As
                      </button>
                      <button
                        onClick={() => forceMfaReset(u)}
                        className="px-2.5 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-xs flex items-center gap-1"
                      >
                        <KeyRound className="w-3.5 h-3.5" /> Force MFA
                      </button>
                      <button
                        onClick={() => toggleUserStatus(u)}
                        className="px-2.5 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-xs flex items-center gap-1"
                      >
                        {u.status === "Active" ? <XCircle className="w-3.5 h-3.5" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                        {u.status === "Active" ? "Suspend" : "Activate"}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {state.activeTab === "audit" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-xl font-semibold">Immutable Audit Log</h2>
                <button
                  onClick={exportAuditCsv}
                  className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-sm flex items-center gap-2"
                >
                  <Download className="w-4 h-4" /> Export CSV
                </button>
              </div>
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Filter by actor, role, action, or target..."
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg pl-9 pr-3 py-2 text-sm"
                />
              </div>
              <div className="overflow-x-auto rounded-xl border border-slate-800">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-900 text-slate-400">
                    <tr>
                      <th className="p-3">Timestamp</th>
                      <th className="p-3">Actor</th>
                      <th className="p-3">Role</th>
                      <th className="p-3">Action</th>
                      <th className="p-3">Target</th>
                      <th className="p-3">Outcome</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800">
                    {filteredLogs.map((l) => (
                      <tr key={l.id}>
                        <td className="p-3 font-mono whitespace-nowrap">{l.ts}</td>
                        <td className="p-3">{l.actor}</td>
                        <td className="p-3">{l.role}</td>
                        <td className="p-3 font-mono">{l.action}</td>
                        <td className="p-3">{l.target}</td>
                        <td className="p-3">{l.outcome}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

function StatCard({ icon: Icon, label, value }) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900 p-4 flex items-center gap-3">
      <div className="w-10 h-10 rounded-lg bg-indigo-500/15 text-indigo-300 flex items-center justify-center">
        <Icon className="w-5 h-5" />
      </div>
      <div>
        <div className="text-xs text-slate-400">{label}</div>
        <div className="text-xl font-semibold">{value}</div>
      </div>
    </div>
  );
}
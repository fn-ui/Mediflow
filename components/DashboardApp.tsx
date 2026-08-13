"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { DashboardNav } from "@/components/DashboardNav";
import { SessionUser } from "@/lib/auth";

type Item = {
  _id: string;
  address?: string;
  amount?: number;
  action?: string;
  actorName?: string;
  actorRole?: string;
  bloodGroup?: string;
  body?: string;
  createdAt: string;
  date: string;
  dateOfBirth?: string;
  description?: string;
  diagnosis?: string;
  doctorName?: string;
  dosage?: string;
  email?: string;
  emergencyContact?: string;
  frequency?: string;
  instructions?: string;
  issuedAt: string;
  licenseNumber?: string;
  medication?: string;
  name: string;
  patientName?: string;
  phone?: string;
  readAt?: string | null;
  reason?: string;
  role?: string;
  recipientId?: string;
  recipientName?: string;
  senderId?: string;
  senderName?: string;
  specialty?: string;
  status: string;
  summary?: string;
  title?: string;
  duration: string;
};
type Modal = "appointment" | "record" | "prescription" | "message" | "profile" | null;

async function api(path: string, options?: RequestInit) {
  const response = await fetch(path, options);
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "The request could not be completed.");
  }

  return data;
}

function dateLabel(value: string) {
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));
}

export function DashboardApp({ user }: { user: SessionUser }) {
  if (user.role === "admin") {
    return <AdminDashboard user={user} />;
  }

  return <CareDashboard user={user} />;
}

function CareDashboard({ user }: { user: SessionUser }) {
  const [active, setActive] = useState("overview");
  const [modal, setModal] = useState<Modal>(null);
  const [appointments, setAppointments] = useState<Item[]>([]);
  const [records, setRecords] = useState<Item[]>([]);
  const [prescriptions, setPrescriptions] = useState<Item[]>([]);
  const [people, setPeople] = useState<Item[]>([]);
  const [messages, setMessages] = useState<Item[]>([]);
  const [bills, setBills] = useState<Item[]>([]);
  const [profile, setProfile] = useState<Item | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const common = [
        api("/api/appointments"),
        api("/api/medical-records"),
        api("/api/prescriptions"),
        api("/api/messages"),
        api("/api/profile"),
      ];
      const roleSpecific = user.role === "doctor" ? api("/api/patients") : api("/api/doctors");
      const billing = user.role === "patient" ? api("/api/billing") : Promise.resolve([]);
      const [appointmentData, recordData, prescriptionData, messageData, profileData, peopleData, billData] = await Promise.all([
        ...common,
        roleSpecific,
        billing,
      ]);

      setAppointments(appointmentData);
      setRecords(recordData);
      setPrescriptions(prescriptionData);
      setMessages(messageData);
      setProfile(profileData);
      setPeople(peopleData);
      setBills(billData);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load your workspace.");
    } finally {
      setLoading(false);
    }
  }, [user.role]);

  useEffect(() => {
    const timeout = window.setTimeout(load, 0);

    return () => window.clearTimeout(timeout);
  }, [load]);

  const completed = appointments.filter((item) => item.status === "completed").length;
  const upcoming = appointments.filter((item) => !["completed", "cancelled"].includes(item.status || ""));
  const unread = messages.filter((item) => item.recipientId === user.id && !item.readAt).length;
  const activePrescriptions = prescriptions.filter((item) => item.status === "active").length;
  const firstName = user.name.split(" ")[0];
  const today = new Intl.DateTimeFormat("en", { weekday: "long", month: "long", day: "numeric" }).format(new Date());

  async function submit(path: string, event: FormEvent<HTMLFormElement>, method = "POST") {
    event.preventDefault();
    setError("");
    const form = new FormData(event.currentTarget);
    const payload = Object.fromEntries(form.entries());

    if (path === "/api/appointments") {
      payload.date = new Date(String(payload.date)).toISOString();
    }

    try {
      await api(path, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      setModal(null);
      setNotice("Saved successfully.");
      await load();
      window.setTimeout(() => setNotice(""), 3000);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Unable to save.");
    }
  }

  async function changeAppointment(id: string, status: string) {
    try {
      await api("/api/appointments", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      });
      await load();
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : "Unable to update appointment.");
    }
  }

  const heading = useMemo(() => active.replaceAll("-", " "), [active]);

  return (
    <main className="dashboard-layout">
      <DashboardNav active={active} onNavigate={setActive} user={user} />
      <section className="dashboard-main">
        <header className="dashboard-header">
          <div>
            <span className="mini-label">{today.toUpperCase()}</span>
            <h1>{active === "overview" ? `Good day, ${firstName}.` : heading}</h1>
            <p>{active === "overview" ? (user.role === "doctor" ? "Here is what is happening with your patients today." : "Here is the latest on your care journey.") : "Review and manage your hospital information."}</p>
          </div>
          <div className="header-actions">
            <button aria-label="Open profile" onClick={() => setModal("profile")}>Profile</button>
            <button aria-label="Open messages" onClick={() => setActive("messages")}>{unread ? unread : "Mail"}</button>
          </div>
        </header>

        {error && <div className="dashboard-alert error" role="alert">{error}<button onClick={() => setError("")}>×</button></div>}
        {notice && <div className="dashboard-alert success">{notice}</div>}
        {loading ? <div className="loading-panel">Loading your secure workspace…</div> : (
          <>
            {active === "overview" && (
              <>
                <div className="stat-grid">
                  <article className="stat-card featured"><span>{user.role === "doctor" ? "UPCOMING APPOINTMENTS" : "NEXT APPOINTMENT"}</span><strong>{user.role === "doctor" ? upcoming.length : upcoming.length ? new Date(upcoming[0].date).getDate() : "—"}</strong><small>{upcoming.length ? (user.role === "doctor" ? `${completed} completed` : dateLabel(upcoming[0].date)) : "Nothing scheduled"}</small></article>
                  <article className="stat-card"><span>{user.role === "doctor" ? "PATIENT DIRECTORY" : "ACTIVE PRESCRIPTIONS"}</span><strong>{user.role === "doctor" ? people.length : activePrescriptions}</strong><small>{user.role === "doctor" ? "Registered patients" : "Current medications"}</small></article>
                  <article className="stat-card"><span>{user.role === "doctor" ? "CLINICAL RECORDS" : "MEDICAL RECORDS"}</span><strong>{records.length}</strong><small>Securely stored</small></article>
                </div>
                <AppointmentSection appointments={upcoming.slice(0, 5)} onCreate={() => setModal("appointment")} onStatus={changeAppointment} user={user} />
              </>
            )}

            {active === "appointments" && <AppointmentSection appointments={appointments} onCreate={() => setModal("appointment")} onStatus={changeAppointment} user={user} />}
            {active === "patients" && user.role === "doctor" && <PeopleSection people={people} onRecord={() => setModal("record")} onMessage={() => setModal("message")} onPrescription={() => setModal("prescription")} title="Patient directory" />}
            {active === "health-record" && <DataSection empty="Your medical history will appear here after a consultation." items={records} title="Medical records" type="record" />}
            {active === "clinical-notes" && <DataSection action={() => setModal("record")} actionLabel="Add clinical note" empty="No clinical notes yet." items={records} title="Clinical notes" type="record" />}
            {active === "prescriptions" && <DataSection action={user.role === "doctor" ? () => setModal("prescription") : undefined} actionLabel="Issue prescription" empty="No prescriptions yet." items={prescriptions} title="Prescriptions" type="prescription" />}
            {active === "messages" && <MessagesSection messages={messages} onCreate={() => setModal("message")} user={user} />}
            {active === "bills-&-payments" && <BillingSection bills={bills} />}
          </>
        )}
      </section>

      {modal && (
        <div className="modal-backdrop" onMouseDown={() => setModal(null)} role="presentation">
          <div className="modal-card" onMouseDown={(event) => event.stopPropagation()} role="dialog" aria-modal="true">
            <button className="modal-close" aria-label="Close" onClick={() => setModal(null)}>×</button>
            <ModalForm modal={modal} people={people} profile={profile} submit={submit} user={user} />
          </div>
        </div>
      )}
    </main>
  );
}

type AdminData = {
  users: Item[];
  appointments: Item[];
  bills: Item[];
  records: number;
  auditLogs: Item[];
};

function AdminDashboard({ user }: { user: SessionUser }) {
  const [active, setActive] = useState("overview");
  const [data, setData] = useState<AdminData>({ users: [], appointments: [], bills: [], records: 0, auditLogs: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showBill, setShowBill] = useState(false);

  const loadAdmin = useCallback(async () => {
    setLoading(true);

    try {
      setData(await api("/api/admin/overview"));
      setError("");
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load administration data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timeout = window.setTimeout(loadAdmin, 0);

    return () => window.clearTimeout(timeout);
  }, [loadAdmin]);

  const doctors = data.users.filter((item) => item.role === "doctor");
  const patients = data.users.filter((item) => item.role === "patient");
  const outstanding = data.bills.filter((item) => item.status !== "paid").reduce((sum, item) => sum + Number(item.amount || 0), 0);

  async function setUserStatus(id: string, status: string) {
    try {
      await api("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      });
      await loadAdmin();
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : "Unable to update user.");
    }
  }

  async function createBill(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const payload = Object.fromEntries(new FormData(event.currentTarget).entries());

    try {
      await api("/api/admin/billing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      setShowBill(false);
      await loadAdmin();
    } catch (billError) {
      setError(billError instanceof Error ? billError.message : "Unable to create bill.");
    }
  }

  async function setBillStatus(id: string, status: string) {
    try {
      await api("/api/admin/billing", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      });
      await loadAdmin();
    } catch (billError) {
      setError(billError instanceof Error ? billError.message : "Unable to update bill.");
    }
  }

  return (
    <main className="dashboard-layout admin-layout">
      <DashboardNav active={active} onNavigate={setActive} user={user} />
      <section className="dashboard-main">
        <header className="dashboard-header">
          <div><span className="mini-label">HOSPITAL ADMINISTRATION</span><h1>{active === "overview" ? "Operations overview" : active.replaceAll("-", " ")}</h1><p>Manage people, care operations, finance, and access from one secure workspace.</p></div>
          <div className="header-actions"><button onClick={loadAdmin}>Refresh</button></div>
        </header>
        {error && <div className="dashboard-alert error" role="alert">{error}<button onClick={() => setError("")}>×</button></div>}
        {loading ? <div className="loading-panel">Loading hospital operations…</div> : (
          <>
            {active === "overview" && <><div className="stat-grid admin-stats"><article className="stat-card featured"><span>REGISTERED PATIENTS</span><strong>{patients.length}</strong><small>{patients.filter((item) => item.status === "active").length} active</small></article><article className="stat-card"><span>MEDICAL STAFF</span><strong>{doctors.length}</strong><small>Active doctor accounts</small></article><article className="stat-card"><span>APPOINTMENTS</span><strong>{data.appointments.length}</strong><small>{data.records} clinical records</small></article><article className="stat-card"><span>OUTSTANDING BALANCE</span><strong>${outstanding.toFixed(0)}</strong><small>{data.bills.filter((item) => item.status !== "paid").length} unpaid bills</small></article></div><AdminRecent data={data} /></>}
            {active === "users" && <AdminUsers users={data.users} onStatus={setUserStatus} />}
            {active === "appointments" && <AdminAppointments appointments={data.appointments} />}
            {active === "billing" && <AdminBilling bills={data.bills} onCreate={() => setShowBill(true)} onStatus={setBillStatus} />}
            {active === "audit-log" && <AdminAudit logs={data.auditLogs} />}
          </>
        )}
      </section>
      {showBill && <div className="modal-backdrop" onMouseDown={() => setShowBill(false)} role="presentation"><div className="modal-card" onMouseDown={(event) => event.stopPropagation()} role="dialog" aria-modal="true"><button className="modal-close" onClick={() => setShowBill(false)}>×</button><form className="workspace-form" onSubmit={createBill}><span className="mini-label">PATIENT BILLING</span><h2>Create a bill</h2><label>Patient<select name="patientId" required><option value="">Choose patient</option>{patients.filter((item) => item.status === "active").map((patient) => <option key={patient._id} value={patient._id}>{patient.name}</option>)}</select></label><label>Description<input name="description" required /></label><div className="form-grid"><label>Amount<input min="0.01" name="amount" required step="0.01" type="number" /></label><label>Due date<input name="dueDate" required type="date" /></label></div><button className="button button-primary" type="submit">Issue bill</button></form></div></div>}
    </main>
  );
}

function AdminRecent({ data }: { data: AdminData }) {
  return <section className="panel full-panel"><div className="panel-head"><div><span className="mini-label">LIVE OPERATIONS</span><h2>Recent appointments</h2></div></div><div className="data-list">{data.appointments.slice(0, 6).map((item) => <article key={item._id}><div><strong>{item.patientName}</strong><span>with {item.doctorName}</span></div><p>{item.reason}</p><small>{dateLabel(item.date)}</small></article>)}</div>{!data.appointments.length && <div className="empty-state"><p>No appointments recorded.</p></div>}</section>;
}

function AdminUsers({ users, onStatus }: { users: Item[]; onStatus: (id: string, status: string) => void }) {
  return <section className="panel full-panel"><div className="panel-head"><div><span className="mini-label">ACCESS CONTROL</span><h2>Doctors and patients</h2></div></div><div className="admin-table"><div className="admin-table-head"><span>User</span><span>Role</span><span>Status</span><span>Action</span></div>{users.map((item) => <article key={item._id}><div><strong>{item.name}</strong><small>{item.email}{item.licenseNumber ? ` · License ${item.licenseNumber}` : ""}</small></div><span className="role-badge">{item.role}</span><span className={`status ${item.status}`}>{item.status}</span>{item.role === "admin" ? <small>Protected</small> : <button onClick={() => onStatus(item._id, item.status === "active" ? "suspended" : "active")}>{item.status === "active" ? "Suspend" : item.status === "pending" ? "Approve" : "Restore"}</button>}</article>)}</div></section>;
}

function AdminAppointments({ appointments }: { appointments: Item[] }) {
  return <section className="panel full-panel"><div className="panel-head"><div><span className="mini-label">HOSPITAL SCHEDULE</span><h2>All appointments</h2></div></div><div className="data-list">{appointments.map((item) => <article key={item._id}><div><strong>{item.patientName}</strong><span>{item.doctorName} · {item.specialty}</span></div><p>{item.reason}</p><small>{dateLabel(item.date)} · {item.status}</small></article>)}</div></section>;
}

function AdminBilling({ bills, onCreate, onStatus }: { bills: Item[]; onCreate: () => void; onStatus: (id: string, status: string) => void }) {
  return <section className="panel full-panel"><div className="panel-head"><div><span className="mini-label">REVENUE CYCLE</span><h2>Patient billing</h2></div><button className="button button-primary compact" onClick={onCreate}>Create bill</button></div><div className="data-list billing-data">{bills.map((item) => <article key={item._id}><div><strong>{item.patientName}</strong><span>{item.description}</span></div><p>${Number(item.amount || 0).toFixed(2)}</p><select aria-label="Bill status" value={item.status} onChange={(event) => onStatus(item._id, event.target.value)}><option value="unpaid">Unpaid</option><option value="paid">Paid</option><option value="void">Void</option></select></article>)}</div>{!bills.length && <div className="empty-state"><p>No bills issued.</p></div>}</section>;
}

function AdminAudit({ logs }: { logs: Item[] }) {
  return <section className="panel full-panel"><div className="panel-head"><div><span className="mini-label">SECURITY & COMPLIANCE</span><h2>Audit log</h2></div></div><div className="data-list">{logs.map((item) => <article key={item._id}><div><strong>{item.actorName}</strong><span>{item.actorRole}</span></div><p>{item.action}</p><small>{dateLabel(item.createdAt)}</small></article>)}</div>{!logs.length && <div className="empty-state"><p>No administrative actions recorded yet.</p></div>}</section>;
}

function AppointmentSection({ appointments, onCreate, onStatus, user }: { appointments: Item[]; onCreate: () => void; onStatus: (id: string, status: string) => void; user: SessionUser }) {
  return (
    <section className="panel full-panel">
      <div className="panel-head"><div><span className="mini-label">CARE SCHEDULE</span><h2>Appointments</h2></div>{user.role === "patient" && <button className="button button-primary compact" onClick={onCreate}>Book appointment</button>}</div>
      {appointments.length === 0 ? <div className="empty-state"><span>○</span><h3>No appointments yet</h3><p>Your care schedule will appear here.</p></div> : appointments.map((appointment) => (
        <article className="appointment-row detailed" key={appointment._id}>
          <div className="date-tile"><strong>{new Date(appointment.date).getDate()}</strong><span>{new Date(appointment.date).toLocaleString("en", { month: "short" })}</span></div>
          <div className="appointment-person"><strong>{user.role === "doctor" ? appointment.patientName : appointment.doctorName}</strong><span>{appointment.reason}</span></div>
          <div className="appointment-time"><strong>{new Date(appointment.date).toLocaleTimeString("en", { hour: "numeric", minute: "2-digit" })}</strong><span>{appointment.specialty}</span></div>
          {user.role === "doctor" ? <select aria-label="Appointment status" value={appointment.status} onChange={(event) => onStatus(appointment._id, event.target.value)}><option value="requested">Requested</option><option value="confirmed">Confirmed</option><option value="in-progress">In progress</option><option value="completed">Completed</option><option value="cancelled">Cancelled</option></select> : <span className={`status ${appointment.status}`}>{appointment.status}</span>}
        </article>
      ))}
    </section>
  );
}

function PeopleSection({ people, onRecord, onMessage, onPrescription, title }: { people: Item[]; onRecord: () => void; onMessage: () => void; onPrescription: () => void; title: string }) {
  return <section className="panel full-panel"><div className="panel-head"><div><span className="mini-label">CONNECTED CARE</span><h2>{title}</h2></div></div><div className="people-grid">{people.map((person) => <article className="person-card" key={person._id}><div className="avatar small">{person.name.split(" ").map((part: string) => part[0]).slice(0, 2).join("")}</div><div><strong>{person.name}</strong><span>{person.email}</span><small>{person.bloodGroup || "Blood group not set"}</small></div><div className="card-actions"><button onClick={onRecord}>Add note</button><button onClick={onPrescription}>Prescribe</button><button onClick={onMessage}>Message</button></div></article>)}</div>{people.length === 0 && <div className="empty-state"><h3>No patients registered</h3></div>}</section>;
}

function DataSection({ action, actionLabel, empty, items, title, type }: { action?: () => void; actionLabel?: string; empty: string; items: Item[]; title: string; type: "record" | "prescription" }) {
  return <section className="panel full-panel"><div className="panel-head"><div><span className="mini-label">SECURE CLINICAL DATA</span><h2>{title}</h2></div>{action && <button className="button button-primary compact" onClick={action}>{actionLabel}</button>}</div><div className="data-list">{items.map((item) => <article key={item._id}><div><strong>{type === "record" ? item.title : item.medication}</strong><span>{type === "record" ? item.diagnosis : `${item.dosage} · ${item.frequency}`}</span></div><p>{type === "record" ? item.summary : item.instructions || `For ${item.duration}`}</p><small>{dateLabel(item.createdAt)}</small></article>)}</div>{items.length === 0 && <div className="empty-state"><p>{empty}</p></div>}</section>;
}

function MessagesSection({ messages, onCreate, user }: { messages: Item[]; onCreate: () => void; user: SessionUser }) {
  return <section className="panel full-panel"><div className="panel-head"><div><span className="mini-label">PRIVATE MESSAGING</span><h2>Messages</h2></div><button className="button button-primary compact" onClick={onCreate}>New message</button></div><div className="data-list">{messages.map((message) => <article key={message._id}><div><strong>{message.senderId === user.id ? `To ${message.recipientName}` : message.senderName}</strong><span>{dateLabel(message.createdAt)}</span></div><p>{message.body}</p></article>)}</div>{messages.length === 0 && <div className="empty-state"><p>No messages yet.</p></div>}</section>;
}

function BillingSection({ bills }: { bills: Item[] }) {
  const balance = bills.filter((bill) => bill.status !== "paid").reduce((total, bill) => total + Number(bill.amount || 0), 0);
  return <section className="panel full-panel"><div className="panel-head"><div><span className="mini-label">FINANCIAL OVERVIEW</span><h2>Bills and payments</h2></div><strong className="balance">Balance: ${balance.toFixed(2)}</strong></div><div className="data-list">{bills.map((bill) => <article key={bill._id}><div><strong>{bill.description}</strong><span>{bill.status}</span></div><p>${Number(bill.amount).toFixed(2)}</p><small>{dateLabel(bill.issuedAt)}</small></article>)}</div>{bills.length === 0 && <div className="empty-state"><p>No bills have been issued.</p></div>}</section>;
}

function ModalForm({ modal, people, profile, submit, user }: { modal: Exclude<Modal, null>; people: Item[]; profile: Item | null; submit: (path: string, event: FormEvent<HTMLFormElement>, method?: string) => void; user: SessionUser }) {
  if (modal === "appointment") {
    return <form className="workspace-form" onSubmit={(event) => submit("/api/appointments", event)}><span className="mini-label">NEW APPOINTMENT</span><h2>Book a consultation</h2><label>Doctor<select name="doctorId" required><option value="">Choose a doctor</option>{people.map((person) => <option key={person._id} value={person._id}>{person.name} · {person.specialty}</option>)}</select></label><label>Date and time<input name="date" type="datetime-local" required /></label><label>Reason for visit<textarea name="reason" required rows={4} /></label><button className="button button-primary" type="submit">Request appointment</button></form>;
  }

  if (modal === "record") {
    return <form className="workspace-form" onSubmit={(event) => submit("/api/medical-records", event)}><span className="mini-label">CLINICAL NOTE</span><h2>Add medical record</h2><PersonSelect people={people} /><label>Record title<input name="title" required /></label><label>Diagnosis<input name="diagnosis" required /></label><label>Clinical summary<textarea name="summary" required rows={4} /></label><button className="button button-primary" type="submit">Save record</button></form>;
  }

  if (modal === "prescription") {
    return <form className="workspace-form" onSubmit={(event) => submit("/api/prescriptions", event)}><span className="mini-label">NEW PRESCRIPTION</span><h2>Issue medication</h2><PersonSelect people={people} /><div className="form-grid"><label>Medication<input name="medication" required /></label><label>Dosage<input name="dosage" required /></label><label>Frequency<input name="frequency" required /></label><label>Duration<input name="duration" required /></label></div><label>Instructions<textarea name="instructions" rows={3} /></label><button className="button button-primary" type="submit">Issue prescription</button></form>;
  }

  if (modal === "message") {
    return <form className="workspace-form" onSubmit={(event) => submit("/api/messages", event)}><span className="mini-label">PRIVATE MESSAGE</span><h2>New message</h2><label>Recipient<select name="recipientId" required><option value="">Choose recipient</option>{people.map((person) => <option key={person._id} value={person._id}>{person.name}{person.specialty ? ` · ${person.specialty}` : ""}</option>)}</select></label><label>Message<textarea name="body" required rows={6} /></label><button className="button button-primary" type="submit">Send message</button></form>;
  }

  return <form className="workspace-form" onSubmit={(event) => submit("/api/profile", event, "PATCH")}><span className="mini-label">ACCOUNT DETAILS</span><h2>Your profile</h2><div className="form-grid"><label>Phone<input defaultValue={profile?.phone || ""} name="phone" /></label><label>Date of birth<input defaultValue={profile?.dateOfBirth || ""} name="dateOfBirth" type="date" /></label>{user.role === "patient" && <label>Blood group<select defaultValue={profile?.bloodGroup || ""} name="bloodGroup"><option value="">Not set</option>{["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map((group) => <option key={group}>{group}</option>)}</select></label>}<label>Emergency contact<input defaultValue={profile?.emergencyContact || ""} name="emergencyContact" /></label></div><label>Address<input defaultValue={profile?.address || ""} name="address" /></label><div className="form-divider"><span>Change password (optional)</span></div><div className="form-grid"><label>Current password<input autoComplete="current-password" name="currentPassword" type="password" /></label><label>New password<input autoComplete="new-password" minLength={12} name="newPassword" type="password" /></label></div><small className="password-hint">New passwords require 12+ characters, uppercase, lowercase, and a number.</small><button className="button button-primary" type="submit">Update profile</button></form>;
}

function PersonSelect({ people }: { people: Item[] }) {
  const [selectedId, setSelectedId] = useState("");
  const selected = people.find((person) => person._id === selectedId);

  return <><label>Patient<select name="patientId" required value={selectedId} onChange={(event) => setSelectedId(event.target.value)}><option value="">Choose patient</option>{people.map((person) => <option key={person._id} value={person._id}>{person.name}</option>)}</select></label><input name="patientName" type="hidden" value={selected?.name || ""} /></>;
}

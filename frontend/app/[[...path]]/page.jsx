"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

const proxy = (path) => `/gateway${path}`;
const adminLinks = [["/dashboard", "Dashboard", "grid"], ["/borrowers", "Borrowers", "people"], ["/admin/borrowing-requests", "Requests", "inbox"], ["/reports", "Reports", "chart"], ["/audit-logs", "Audit Trail", "clock"], ["/about", "About", "info"]];
const equipmentLinks = [["/equipment", "All Equipment", "box"], ["/borrowings", "Borrowed Items", "clock"], ["/returns", "Returned Items", "return"]];
const staffLinks = [["/staff-dashboard", "Dashboard", "grid"], ["/staff/equipment", "Browse Equipment", "box"], ["/staff/requests", "My Requests", "inbox"], ["/staff/borrowed-items", "Borrowed Items", "return"], ["/staff/profile", "Profile", "people"]];
const esc = (value) => value ?? "—";
const prettyDate = (value) => value ? new Intl.DateTimeFormat("en-PH", { timeZone: "Asia/Manila", dateStyle: "medium" }).format(new Date(`${String(value).slice(0, 10)}T00:00:00+08:00`)) : "—";
const today = () => new Date().toISOString().slice(0, 10);

async function getJSON(url) {
  // Keep browser requests same-origin. The Next route handler forwards the
  // Flask session cookie server-to-server, so no browser CORS access is needed.
  const response = await fetch(proxy(url));
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.error || "We could not load this information.");
  }
  return response.json();
}

async function postJSON(url, payload) {
  const response = await fetch(proxy(url), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.error || "We could not complete that AI request.");
  return body;
}

function Icon({ name, size = 18 }) {
  const paths = {
    grid: "M4 4h6v6H4zm10 0h6v6h-6zM4 14h6v6H4zm10 0h6v6h-6z", box: "M4 7.5 12 3l8 4.5v9L12 21l-8-4.5zM4 7.5l8 4.5 8-4.5M12 12v9", people: "M16 20v-1.5a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4V20m15-7a3 3 0 1 0 0-6m-6-1a3 3 0 1 1-6 0", plus: "M12 5v14M5 12h14", inbox: "M4 4h16v13H4zM4 13h4l2 3h4l2-3h4", return: "M9 14 4 9l5-5M4 9h11a5 5 0 0 1 5 5v2", chart: "M4 19V5m0 14h17M8 16v-5m4 5V7m4 9v-7m4 7v-11", clock: "M12 7v5l3 2m6-2a9 9 0 1 1-18 0 9 9 0 0 1 18 0", info: "M12 16v-5m0-3h.01M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0", logout: "M10 17l5-5-5-5m5 5H3m10-7h5a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-5", arrow: "m9 18 6-6-6-6", check: "m5 12 4 4L19 6", close: "M6 6l12 12M18 6 6 18", star: "m12 3 2.78 5.63 6.22.9-4.5 4.39 1.06 6.2L12 17.24 6.44 20.12 7.5 13.92 3 9.53l6.22-.9L12 3z", shield: "M12 3 20 6v5c0 5-3.4 8.52-8 10-4.6-1.48-8-5-8-10V6l8-3zm-3.1 9.1 2.1 2.1 4.2-4.2", bulb: "M9 18h6m-5 3h4m-6.5-6.2A6.5 6.5 0 1 1 16.5 14.8c-.9.7-1.5 1.7-1.5 2.7h-6c0-1-.6-2-1.5-2.7z", swap: "M7 7h11m0 0-3-3m3 3-3 3M17 17H6m0 0 3 3m-3-3 3-3"
  };
  return <svg className="icon" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name] || paths.info} /></svg>;
}

function Notice() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const message = params.get("message");
  const [visible, setVisible] = useState(Boolean(message));

  useEffect(() => {
    setVisible(Boolean(message));
    if (!message) return;
    const timer = window.setTimeout(() => setVisible(false), 4500);
    return () => window.clearTimeout(timer);
  }, [message]);

  const dismiss = () => {
    setVisible(false);
    const next = new URLSearchParams(params.toString());
    next.delete("message");
    router.replace(next.size ? `${pathname}?${next}` : pathname, { scroll: false });
  };

  return message && visible ? <div className="notice" role="status"><span>{message}</span><button type="button" onClick={dismiss} aria-label="Dismiss notification"><Icon name="close" size={16} /></button></div> : null;
}

function useSession() {
  const [session, setSession] = useState(null);
  useEffect(() => { getJSON("/api/session").then(setSession).catch(() => setSession({ authenticated: false })); }, []);
  return session;
}

function Shell({ children, session }) {
  const pathname = usePathname();
  const links = session?.role?.toLowerCase() === "admin" ? adminLinks : staffLinks;
  const isAdmin = session?.role?.toLowerCase() === "admin";
  const equipmentActive = equipmentLinks.some(([href]) => pathname === href);
  const [equipmentOpen, setEquipmentOpen] = useState(equipmentActive);
  const roleLabel = session?.role?.toLowerCase() === "staff" ? "User" : session?.role;
  const initial = session?.full_name?.trim()?.charAt(0)?.toUpperCase() || "U";
  const dashboard = session?.role?.toLowerCase() === "admin" ? "/dashboard" : "/staff-dashboard";
  const staffDashboard = pathname === "/staff-dashboard";
  const adminDashboard = pathname === "/dashboard";
  const userPortal = session?.role?.toLowerCase() !== "admin";
  return <div className={`shell ${staffDashboard ? "user-dashboard-shell" : ""} ${adminDashboard ? "admin-dashboard-shell" : ""}`}><aside className="sidebar"><a className="brand" href={dashboard}><span className="brand-mark"><Icon name="box" size={21} /></span><span>Barangay<span>Equip</span><small>Equipment borrowing portal</small></span></a><nav aria-label="Main navigation">{links.slice(0, 1).map(([href, label, icon]) => <a className={`nav-link ${pathname === href ? "active" : ""}`} href={href} key={href}><Icon name={icon} />{label}</a>)}{isAdmin && <div className={`nav-group ${equipmentOpen ? "open" : ""} ${equipmentActive ? "active" : ""}`}><button className="nav-link nav-group-toggle" type="button" onClick={() => setEquipmentOpen(!equipmentOpen)} aria-expanded={equipmentOpen}><Icon name="box" />Equipment<span className="nav-group-chevron" aria-hidden="true">⌄</span></button><div className="nav-children">{equipmentLinks.map(([href, label, icon]) => <a className={`nav-child-link ${pathname === href ? "active" : ""}`} href={href} key={href}><Icon name={icon} size={15} />{label}</a>)}</div></div>}{links.slice(1).map(([href, label, icon]) => <a className={`nav-link ${pathname === href ? "active" : ""}`} href={href} key={href}><Icon name={icon} />{label}</a>)}</nav><div className="sidebar-bottom"><div className="sidebar-user"><span className="avatar">{initial}</span><span><strong>{session?.full_name}</strong><small>{roleLabel}</small></span></div><a className="nav-link logout" href={proxy("/logout")}><Icon name="logout" />Sign out</a></div></aside><main className="content"><header className="top"><div><p className="welcome-chip"><i />Welcome back!</p><p className="eyebrow">{session?.role === "Admin" ? "Control center" : "Equipment portal"}</p><h1>{pageTitle(pathname)}</h1><p className="subtitle">Manage barangay resources with confidence.</p></div><div className="top-tools"><Notifications enabled={userPortal} /><div className="user"><span className="avatar">{initial}</span><span><strong>{session?.full_name}</strong><small>{roleLabel} account</small></span></div></div></header><Notice />{children}</main></div>;
}

function Notifications({ enabled }) {
  const [approved, setApproved] = useState([]), [open, setOpen] = useState(false), [seen, setSeen] = useState([]);
  useEffect(() => {
    if (!enabled) { setApproved([]); return; }
    const storageKey = "barangayequip_seen_approved_requests";
    try { setSeen(JSON.parse(sessionStorage.getItem(storageKey) || "[]")); } catch { setSeen([]); }
    let active = true;
    const load = () => getJSON("/api/staff/requests").then(rows => { if (active) setApproved(rows.filter(row => row.status === "Approved")); }).catch(() => {});
    load(); const timer = window.setInterval(load, 30000);
    return () => { active = false; window.clearInterval(timer); };
  }, [enabled]);
  if (!enabled) return null;
  const unseen = approved.filter(row => !seen.includes(row.borrowing_id));
  const markSeen = () => { const next = [...new Set([...seen, ...approved.map(row => row.borrowing_id)])]; setSeen(next); sessionStorage.setItem("barangayequip_seen_approved_requests", JSON.stringify(next)); };
  return <div className="notifications"><button className="notification-badge" type="button" aria-label={`${unseen.length} approved request notifications`} onClick={() => setOpen(!open)}>🔔{unseen.length > 0 && <b>{unseen.length}</b>}</button>{open && <div className="notification-menu"><header><strong>Notifications</strong>{unseen.length > 0 && <button type="button" onClick={markSeen}>Mark all read</button>}</header>{approved.length ? approved.map(row => <a href="/staff/requests" key={`${row.borrowing_id}-${row.equipment_name}`} onClick={markSeen}><span>✓</span><div><strong>Request approved</strong><small>{row.equipment_name} is ready for release.</small><small>{prettyDate(row.request_date)}</small></div></a>) : <p>No approved requests yet.</p>}</div>}</div>;
}

function pageTitle(path) {
  const titles = { "/dashboard": "Dashboard", "/staff-dashboard": "Dashboard", "/equipment": "Equipment Management", "/borrowers": "Borrower Management", "/borrowings": "Borrowed Items", "/borrowings/new": "New Borrowing Transaction", "/admin/borrowing-requests": "Borrowing Requests", "/returns": "Returned Items", "/returns/process": "Record Equipment Return", "/reports": "Reports", "/audit-logs": "Audit Trail", "/about": "About", "/staff/equipment": "Browse Equipment", "/staff/requests": "My Borrowing Requests", "/staff/borrowed-items": "My Borrowed Items", "/staff/profile": "My Profile" };
  return titles[path] || "Barangay Equipment Borrowing System";
}

function AuthPage({ signup = false }) {
  const [showPassword, setShowPassword] = useState(false);
  const [password, setPassword] = useState("");
  const passwordChecks = [
    ["uppercase", /[A-Z]/],
    ["lowercase", /[a-z]/],
    ["number", /\d/],
    ["symbol", /[^A-Za-z0-9]/]
  ];
  const passwordComplete = passwordChecks.every(([, pattern]) => pattern.test(password));
  return <main className="auth-page"><section className="auth-intro"><a className="brand auth-brand" href="/"><span className="brand-mark"><Icon name="box" size={21} /></span><span>Barangay<span>Equip</span></span></a><div><p className="eyebrow">Resource management, made simple</p><h1>Community equipment,<br /><em>properly managed.</em></h1><p>Track availability, process requests, and keep every transaction organized in one reliable workspace.</p></div><div className="auth-benefits"><span><Icon name="check" />Clear inventory visibility</span><span><Icon name="check" />Streamlined borrowing requests</span><span><Icon name="check" />Complete audit history</span></div></section><section className="auth-card"><div className="auth-card-heading"><p className="eyebrow">{signup ? "Create your account" : "Welcome back"}</p><h2>{signup ? "Join the portal" : "Sign in to continue"}</h2><p>{signup ? "Start requesting equipment for your barangay activities." : "Use your account to access the equipment portal."}</p></div><Notice /><form action={proxy(signup ? "/signup" : "/login")} method="post" className="form-stack">
    {signup && <><input name="full_name" placeholder="Full name" autoComplete="name" required /><input name="username" placeholder="Username" autoComplete="username" required /><input name="contact_number" placeholder="Contact number" autoComplete="tel" required /><input name="address" placeholder="Address" autoComplete="street-address" required /><input name="email" type="email" placeholder="Email" autoComplete="email" required /></>}
    {!signup && <input name="identity" placeholder="Username or email" autoComplete="username" required />}
    <label className="password-field"><input name="password" type={showPassword ? "text" : "password"} placeholder={signup ? "Create password" : "Password"} autoComplete={signup ? "new-password" : "current-password"} value={password} onChange={(event) => setPassword(event.target.value)} required /><button type="button" onClick={() => setShowPassword(!showPassword)}>{showPassword ? "Hide" : "Show"}</button></label>
    {signup && <input name="confirm_password" type={showPassword ? "text" : "password"} placeholder="Confirm password" autoComplete="new-password" required />}
    {signup && <small style={{ color: password ? (passwordComplete ? "#087357" : "#a15d00") : undefined }}>Use uppercase, lowercase, number, and symbol. {password && (passwordComplete ? "All requirements met." : "Keep adding the missing character types.")}</small>}
    <button className="button primary" type="submit">{signup ? "Create account" : "Sign in"}<Icon name="arrow" size={17} /></button>
    <p className="switch-line">{signup ? "Already have an account?" : "New to the portal?"} <a href={signup ? "/" : "/signup"}>{signup ? "Sign in" : "Create an account"}</a></p>
  </form></section></main>;
}

function StatCards({ cards }) { const icons = ["box", "check", "clock", "inbox"]; return <section className="stat-grid">{cards.map(({ label, value }, index) => <article className="stat-card" key={label}><span className="stat-icon"><Icon name={icons[index] || "chart"} /></span><div><span>{label}</span><strong>{value}</strong></div><Icon name="arrow" size={18} /></article>)}</section>; }

function Dashboard({ staff = false }) {
  const [stats, setStats] = useState(null), [overview, setOverview] = useState({ equipment: [], requests: [] });
  useEffect(() => { (async () => { try { const [equipment, requests, borrowed] = await Promise.all([getJSON(staff ? "/api/staff/equipment" : "/api/equipment"), staff ? getJSON("/api/staff/requests") : getJSON("/api/admin/borrowing-requests"), staff ? getJSON("/api/staff/borrowed-items") : getJSON("/api/borrowers")]); setStats(staff ? [{ label: "Available Equipment", value: equipment.reduce((n, item) => n + item.available_stock, 0) }, { label: "Pending Requests", value: requests.filter(x => x.status === "Pending").length }, { label: "Approved Requests", value: requests.filter(x => x.status === "Approved").length }, { label: "Currently Borrowed", value: borrowed.filter(x => ["Active", "Partially Returned"].includes(x.status)).length }] : [{ label: "Equipment Records", value: equipment.length }, { label: "Available Items", value: equipment.reduce((n, item) => n + item.available_stock, 0) }, { label: "Borrowers", value: borrowed.length }, { label: "Pending Requests", value: requests.filter(x => x.status === "Pending").length }]); setOverview({ equipment, requests }); } catch { setStats([]); } })(); }, [staff]);
  const actionHref = staff ? "/staff/equipment" : "/borrowings";
  if (!staff) return <AdminDashboardView stats={stats} />;
  if (staff) return <><StatCards cards={stats || [{ label: "Loading", value: "..." }]} /><section className="welcome-panel user-welcome"><div><p className="eyebrow">Ready when you are</p><h2>Find what you need for the community.</h2><p>Browse available equipment and submit a borrowing request in a few easy steps.</p><a className="button" href={actionHref}>Browse Equipment <Icon name="arrow" size={17} /></a></div><div className="hero-equipment" aria-hidden="true"><i /><i /><i /></div></section><DashboardOverview overview={overview} /></>;
  return <><StatCards cards={stats || [{ label: "Loading", value: "…" }]} /><section className="welcome-panel"><div><p className="eyebrow">{staff ? "Ready when you are" : "Operations overview"}</p><h2>{staff ? "Find what you need for the community." : "Keep every item and transaction on track."}</h2><p>{staff ? "Browse available equipment and submit a borrowing request in a few clear steps." : "Review requests, issue equipment, and maintain a reliable inventory record from one place."}</p><a className="button" href={actionHref}>{staff ? "Browse equipment" : "Create transaction"}<Icon name="arrow" size={17} /></a></div><span className="welcome-icon"><Icon name={staff ? "box" : "chart"} size={52} /></span></section></>;
}

function AdminDashboardView({ stats }) { const values = stats || [{ value:"…" },{ value:"…" },{ value:"…" },{ value:"…" }], cards=[["Total Equipment",values[0]?.value,"box"],["Total Borrowers",values[2]?.value,"people"],["Pending Requests",values[3]?.value,"inbox"],["Available Items",values[1]?.value,"check"]]; return <div className="admin-command-center"><section className="admin-hero"><h2>Welcome back, Admin!</h2><p>Here’s the latest overview of your barangay equipment system.</p></section><section className="admin-metrics">{cards.map(([label,value,icon])=><article key={label}><span><Icon name={icon} size={27}/></span><div><small>{label}</small><strong>{value}</strong></div></article>)}</section><section className="admin-insights"><article className="activity-chart"><header><h2><Icon name="chart"/>Equipment Activity Overview</h2><span>Last 6 Months⌄</span></header><div className="chart-legend">● Borrowed　 <i>● Returned</i></div><svg viewBox="0 0 700 210"><path d="M45 175H670M45 130H670M45 85H670M45 40H670" className="chart-grid"/><path d="M50 145 L165 100 L280 84 L395 56 L510 72 L650 45" className="chart-blue"/><path d="M50 165 L165 125 L280 110 L395 96 L510 110 L650 76" className="chart-green"/></svg></article><article className="admin-activities"><header><h2><Icon name="clock"/>Recent Activities</h2><a href="/audit-logs">View All <Icon name="arrow"/></a></header><a href="/admin/borrowing-requests"><b>New borrowing requests</b><span>Review pending equipment requests</span></a><a href="/returns"><b>Equipment returns</b><span>Record complete or partial returns</span></a><a href="/borrowers"><b>Borrower records</b><span>Manage registered borrowers</span></a></article></section><section className="admin-bottom"><article className="admin-quick"><h2>⚡ Quick Actions</h2><div><a href="/equipment">Manage Equipment</a><a href="/admin/borrowing-requests">View Requests</a><a href="/reports">View Reports</a><a href="/borrowings">New Transaction</a></div></article><article className="admin-notice"><h2>📣 System Notice</h2><p>Please check pending requests and overdue borrowed items.</p><a href="/admin/borrowing-requests">View Details <Icon name="arrow"/></a></article></section></div>; }

function DashboardOverview({ overview }) { return <section className="dashboard-lower"><article className="dashboard-panel available-panel"><header><h2><span><Icon name="box" /></span>Available Equipment</h2><a href="/staff/equipment">View All <Icon name="arrow" size={16} /></a></header><div className="equipment-summary-list">{overview.equipment.slice(0, 4).map(item => <a href="/staff/equipment" className="equipment-summary" key={item.equipment_id}><div className="equipment-thumbnail equipment-photo" style={{ backgroundPosition: `${equipmentImageIndex(item) * 25}% 50%` }} /><div><strong>{item.equipment_name}</strong><small>{item.available_stock} {item.unit_type} available</small></div><Status value="Available" /><Icon name="arrow" size={16} /></a>)}{!overview.equipment.length && <p className="empty">Loading available equipment...</p>}</div></article><article className="dashboard-panel requests-panel"><header><h2><span><Icon name="clock" /></span>Recent Requests</h2><a href="/staff/requests">View All <Icon name="arrow" size={16} /></a></header><div className="request-head"><b>#</b><b>Equipment</b><b>Date</b><b>Status</b></div><div className="request-summary-list">{overview.requests.slice(0, 3).map((request, index) => <a href="/staff/requests" className="request-summary" key={`${request.borrowing_id}-${index}`}><strong>#{request.borrowing_id}</strong><span>{request.equipment_name}</span><time>{prettyDate(request.date_needed)}</time><Status value={request.status} /></a>)}{!overview.requests.length && <p className="empty">Loading recent requests...</p>}</div></article><article className="dashboard-panel quick-actions"><header><h2><span>+</span>Quick Actions</h2></header><div><a href="/staff/equipment" className="quick-action browse"><Icon name="box" size={31} />Browse<br />Equipment</a><a href="/staff/requests" className="quick-action requests"><Icon name="inbox" size={31} />My Requests</a><a href="/staff/borrowed-items" className="quick-action records"><Icon name="clock" size={31} />View Records</a><a href="/staff/profile" className="quick-action profile"><Icon name="people" size={31} />My Profile</a></div></article></section>; }

function EquipmentLegacy() {
  const [rows, setRows] = useState([]), [query, setQuery] = useState({ search: "", status: "", sort: "name" }), [editing, setEditing] = useState(null), [showForm, setShowForm] = useState(false);
  const load = () => getJSON(`/api/equipment?${new URLSearchParams(query)}`).then(setRows).catch(() => setRows([]));
  useEffect(load, [query.search, query.status, query.sort]);
  const item = editing || {};
  return <div className="two-col"><section className="panel table-wrap"><div className="toolbar"><input placeholder="Search equipment" value={query.search} onChange={e => setQuery({ ...query, search: e.target.value })} /><select value={query.status} onChange={e => setQuery({ ...query, status: e.target.value })}><option value="">All statuses</option><option>Available</option><option>Low Stock</option><option>Out of Stock</option></select><select value={query.sort} onChange={e => setQuery({ ...query, sort: e.target.value })}><option value="name">Equipment name</option><option value="newest">Newest</option><option value="oldest">Oldest</option><option value="status">Status</option></select><button className="button secondary" onClick={() => setQuery({ search: "", status: "", sort: "name" })}>Clear</button></div><DataTable rows={rows} columns={[["Equipment", x => x.equipment_name], ["Category", x => x.category], ["Total", x => x.total_stock], ["Available", x => x.available_stock], ["Borrowed", x => x.borrowed_stock], ["Unit", x => x.unit_type], ["Status", x => <Status value={x.status} />]]} actions={x => <><button className="text-button" onClick={() => setEditing(x)}>Edit</button><form className="inline" action={proxy(`/equipment/${x.equipment_id}/delete`)} method="post" onSubmit={e => !confirm(`Delete “${x.equipment_name}”?`) && e.preventDefault()}><button className="text-button danger">Delete</button></form></>} /></section>
    <section className="panel"><h2>{editing ? `Edit: ${editing.equipment_name}` : "Add Equipment"}</h2><form className="form-stack" action={proxy(editing ? `/equipment/${editing.equipment_id}/edit` : "/equipment/add")} method="post"><input name="equipment_name" defaultValue={item.equipment_name} placeholder="Equipment name" required /><input name="category" defaultValue={item.category} placeholder="Category" required /><input name="total_stock" defaultValue={item.total_stock} type="number" min="0" placeholder="Total quantity" required /><input name="unit_type" defaultValue={item.unit_type} placeholder="Unit type" required /><button className="button">{editing ? "Update Equipment" : "Save Equipment"}</button>{editing && <button type="button" className="button secondary" onClick={() => setEditing(null)}>Cancel</button>}</form></section></div>;
}

function Equipment() {
  const [rows, setRows] = useState([]), [query, setQuery] = useState({ search: "", status: "", sort: "name" }), [editing, setEditing] = useState(null), [showForm, setShowForm] = useState(false);
  const load = () => getJSON(`/api/equipment?${new URLSearchParams(query)}`).then(setRows).catch(() => setRows([]));
  useEffect(load, [query.search, query.status, query.sort]);
  const item = editing || {};
  const closeForm = () => { setShowForm(false); setEditing(null); };
  const openAddForm = () => { setEditing(null); setShowForm(true); };
  const openEditForm = (row) => { setEditing(row); setShowForm(true); };
  return <><section className="panel table-wrap equipment-manager"><div className="toolbar"><input placeholder="Search equipment" value={query.search} onChange={e => setQuery({ ...query, search: e.target.value })} /><select value={query.status} onChange={e => setQuery({ ...query, status: e.target.value })}><option value="">All statuses</option><option>Available</option><option>Low Stock</option><option>Out of Stock</option></select><select value={query.sort} onChange={e => setQuery({ ...query, sort: e.target.value })}><option value="name">Equipment name</option><option value="newest">Newest</option><option value="oldest">Oldest</option><option value="status">Status</option></select><button className="button secondary" type="button" onClick={() => setQuery({ search: "", status: "", sort: "name" })}>Clear</button><button className="button" type="button" onClick={openAddForm}><Icon name="plus" size={17} />Add Equipment</button></div><DataTable rows={rows} columns={[["Equipment", x => x.equipment_name], ["Category", x => x.category], ["Total", x => x.total_stock], ["Available", x => x.available_stock], ["Borrowed", x => x.borrowed_stock], ["Unit", x => x.unit_type], ["Status", x => <Status value={x.status} />]]} actions={x => <><button type="button" className="text-button" onClick={() => openEditForm(x)}>Edit</button><form className="inline" action={proxy(`/equipment/${x.equipment_id}/delete`)} method="post" onSubmit={e => !confirm(`Delete ${x.equipment_name}?`) && e.preventDefault()}><button className="text-button danger">Delete</button></form></>} /></section>{showForm && <div className="modal-backdrop" role="presentation" onMouseDown={event => event.target === event.currentTarget && closeForm()}><section className="request-modal equipment-editor" role="dialog" aria-modal="true" aria-labelledby="equipment-editor-title"><header className="request-modal-header"><div><p className="eyebrow">Equipment management</p><h2 id="equipment-editor-title">{editing ? `Edit ${editing.equipment_name}` : "Add Equipment"}</h2><p>{editing ? "Update this equipment record, then save your changes." : "Add an equipment record to the live inventory."}</p></div><button className="modal-close" type="button" aria-label="Close equipment form" onClick={closeForm}><Icon name="close" size={20} /></button></header><form key={editing?.equipment_id || "new"} className="request-form equipment-editor-form" action={proxy(editing ? `/equipment/${editing.equipment_id}/edit` : "/equipment/add")} method="post"><label>Equipment name <input name="equipment_name" defaultValue={item.equipment_name} placeholder="Equipment name" required /></label><label>Category <input name="category" defaultValue={item.category} placeholder="Category" required /></label><label>Total quantity <input name="total_stock" defaultValue={item.total_stock} type="number" min="0" placeholder="Total quantity" required /></label><label>Unit type <input name="unit_type" defaultValue={item.unit_type} placeholder="Unit type" required /></label><footer className="request-modal-actions"><button type="button" className="button secondary" onClick={closeForm}>Cancel</button><button className="button">{editing ? "Save Changes" : "Add Equipment"}</button></footer></form></section></div>}</>;
}

function Borrowers() {
  const [rows, setRows] = useState([]), [search, setSearch] = useState(""), [editing, setEditing] = useState(null);
  useEffect(() => { getJSON(`/api/borrowers?search=${encodeURIComponent(search)}`).then(setRows).catch(() => setRows([])); }, [search]);
  const item = editing || {};
  return <div className="two-col"><section className="panel table-wrap"><div className="toolbar"><input placeholder="Search borrowers" value={search} onChange={e => setSearch(e.target.value)} /></div><DataTable rows={rows} columns={[["Borrower", x => x.full_name], ["Contact", x => x.contact_number], ["Address", x => x.address], ["Email", x => x.email]]} actions={x => <><button className="text-button" onClick={() => setEditing(x)}>Edit</button><form className="inline" action={proxy(`/borrowers/${x.borrower_id}/delete`)} method="post" onSubmit={e => !confirm(`Delete ${x.full_name}?`) && e.preventDefault()}><button className="text-button danger">Delete</button></form></>} /></section><section className="panel"><h2>{editing ? "Edit Borrower" : "Add Borrower"}</h2><form className="form-stack" action={proxy(editing ? `/borrowers/${editing.borrower_id}/edit` : "/borrowers/add")} method="post"><input name="full_name" defaultValue={item.full_name} placeholder="Full name" required /><input name="contact_number" defaultValue={item.contact_number} placeholder="Contact number" required /><textarea name="address" defaultValue={item.address} placeholder="Address" required /><input name="email" defaultValue={item.email} type="email" placeholder="Email (optional)" /><button className="button">Save Borrower</button>{editing && <button className="button secondary" type="button" onClick={() => setEditing(null)}>Cancel</button>}</form></section></div>;
}

function BorrowedItems() {
  const [rows, setRows] = useState([]), [search, setSearch] = useState("");
  useEffect(() => { getJSON(`/api/returnable-borrowings?search=${encodeURIComponent(search)}`).then(setRows).catch(() => setRows([])); }, [search]);
  const orderedRows = [...rows].sort((first, second) => first.borrowing_id - second.borrowing_id);
  return <section className="panel table-wrap"><div className="toolbar"><input placeholder="Search loan ID or borrower" value={search} onChange={e => setSearch(e.target.value)} /></div><DataTable rows={orderedRows} columns={[["Loan", x => `#${x.borrowing_id}`], ["Borrower", x => x.full_name], ["Borrowed", x => prettyDate(x.borrowed_at)], ["Expected Return", x => prettyDate(x.expected_return_date)], ["Status", x => <Status value={x.status} />]]} actions={() => <a className="text-button" href="/returns/process">Record return</a>} empty="No equipment is currently borrowed." /></section>;
}

function Borrowings() {
  const [borrowers, setBorrowers] = useState([]), [equipment, setEquipment] = useState([]), [items, setItems] = useState([]), [selected, setSelected] = useState(""), [qty, setQty] = useState(1);
  useEffect(() => { Promise.all([getJSON("/api/borrowers"), getJSON("/api/borrowable-equipment")]).then(([b, e]) => { setBorrowers(b); setEquipment(e); }).catch(() => {}); }, []);
  const selectedItem = equipment.find(x => x.equipment_id === Number(selected));
  const add = () => { if (!selectedItem || !Number.isInteger(Number(qty)) || qty < 1 || qty > selectedItem.available_stock) return alert("Choose an available item and valid quantity."); if (items.some(x => x.equipment_id === selectedItem.equipment_id)) return alert("This equipment is already included."); setItems([...items, { ...selectedItem, quantity: Number(qty) }]); setQty(1); };
  return <form action={proxy("/borrowings/create")} method="post" className="form-stack" onSubmit={e => { if (!items.length) { e.preventDefault(); alert("Add at least one equipment item."); } }}><section className="panel grid-fields"><select name="borrower_id" required><option value="">Select borrower</option>{borrowers.map(x => <option value={x.borrower_id} key={x.borrower_id}>{x.full_name} — {x.contact_number}</option>)}</select><input name="expected_return_date" type="date" required /><textarea name="purpose_notes" placeholder="Purpose / notes (optional)" /></section><section className="panel grid-fields"><select value={selected} onChange={e => setSelected(e.target.value)}><option value="">Select equipment</option>{equipment.map(x => <option value={x.equipment_id} key={x.equipment_id}>{x.equipment_name} ({x.available_stock} available)</option>)}</select><input type="number" min="1" max={selectedItem?.available_stock} value={qty} onChange={e => setQty(e.target.value)} /><button className="button" type="button" onClick={add}>Add item</button></section><input type="hidden" name="items" value={JSON.stringify(items.map(x => ({ equipment_id: x.equipment_id, quantity: x.quantity })))} /><section className="panel"><DataTable rows={items} columns={[["Equipment", x => x.equipment_name], ["Category", x => x.category], ["Available", x => x.available_stock], ["Quantity", x => x.quantity]]} actions={x => <button type="button" className="text-button danger" onClick={() => setItems(items.filter(i => i.equipment_id !== x.equipment_id))}>Remove</button>} empty="Add equipment to begin this transaction." /></section><button className="button">Borrow / Save Transaction</button></form>;
}

function Requests() {
  const [rows, setRows] = useState([]), [search, setSearch] = useState("");
  useEffect(() => { getJSON("/api/admin/borrowing-requests").then(setRows).catch(() => setRows([])); }, []);
  const filtered = rows.filter(x => `${x.borrower_name} ${x.equipment_name} ${x.borrowing_id}`.toLowerCase().includes(search.toLowerCase()));
  const action = (x, name, label) => <form className="inline" action={proxy(`/admin/borrowing-requests/${x.borrowing_id}/${name}`)} method="post" onSubmit={e => !confirm(`${label} request #${x.borrowing_id}?`) && e.preventDefault()}><button className="text-button">{label}</button></form>;
  return <section className="panel admin-requests-panel"><div className="toolbar"><input placeholder="Search borrower, equipment, or ID" value={search} onChange={e => setSearch(e.target.value)} /></div><div className="admin-request-data"><DataTable rows={filtered} columns={[["Request", x => `#${x.borrowing_id}`], ["Borrower", x => x.borrower_name], ["Equipment", x => x.equipment_name], ["Quantity", x => x.quantity_borrowed], ["Needed", x => prettyDate(x.date_needed)], ["Return", x => prettyDate(x.expected_return_date)], ["Status", x => <Status value={x.status} />]]} actions={x => x.status === "Pending" ? <>{action(x, "approve", "Approve")}{action(x, "reject", "Reject")}</> : x.status === "Approved" ? <>{action(x, "release", "Release")}{action(x, "reject", "Cancel")}</> : null} /></div></section>;
}

function ReturnsProcessor() {
  const [rows, setRows] = useState([]), [filters, setFilters] = useState({ search: "", status: "", date_field: "borrowed", start_date: "", end_date: "", sort: "newest" }), [loan, setLoan] = useState(null), [quantities, setQuantities] = useState({});
  useEffect(() => { getJSON(`/api/returnable-borrowings?${new URLSearchParams(filters)}`).then(setRows).catch(() => setRows([])); }, [filters]);
  const select = async (id) => { try { const next = await getJSON(`/api/borrowings/${id}/items`); setLoan(next); setQuantities({}); } catch { alert("Unable to load transaction."); } };
  const chooseStatus = (value) => { if (value === "returned-items") { window.location.assign("/returns"); return; } setFilters({ ...filters, status: value }); };
  return <><section className="panel"><div className="toolbar"><input placeholder="Borrower or equipment" value={filters.search} onChange={e => setFilters({ ...filters, search: e.target.value })} /><select value={filters.status} onChange={e => chooseStatus(e.target.value)}><option value="">All Borrowed Items</option><option value="Active">Borrowed Items</option><option value="returned-items">Returned Items</option></select><select value={filters.sort} onChange={e => setFilters({ ...filters, sort: e.target.value })}><option value="newest">Newest borrowed</option><option value="oldest">Oldest borrowed</option><option value="borrower">Borrower name</option></select></div><DataTable rows={rows} columns={[["ID", x => `#${x.borrowing_id}`], ["Borrower", x => x.full_name], ["Borrowed", x => prettyDate(x.borrowed_at)], ["Expected Return", x => prettyDate(x.expected_return_date)], ["Status", x => x.status]]} actions={x => <button className="text-button" onClick={() => select(x.borrowing_id)}>Select</button>} empty="No borrowed items are awaiting return." /></section>{loan && <form className="panel form-stack" action={proxy("/returns/save")} method="post" onSubmit={e => { const items = Object.entries(quantities).filter(([, value]) => Number(value) > 0).map(([id, quantity]) => ({ borrowing_item_id: Number(id), quantity: Number(quantity) })); if (!items.length) { e.preventDefault(); alert("Enter a return quantity."); } }}><h2>Loan #{loan.borrowing_id} — {loan.full_name}</h2><input name="borrowing_id" type="hidden" value={loan.borrowing_id} /><input name="items" type="hidden" value={JSON.stringify(Object.entries(quantities).filter(([, value]) => Number(value) > 0).map(([id, quantity]) => ({ borrowing_item_id: Number(id), quantity: Number(quantity) })))} /><DataTable rows={loan.items} columns={[["Equipment", x => x.equipment_name], ["Borrowed", x => x.quantity_borrowed], ["Returned", x => x.quantity_returned], ["Remaining", x => x.remaining_quantity], ["Return quantity", x => <input type="number" min="0" max={x.remaining_quantity} disabled={!x.remaining_quantity} value={quantities[x.borrowing_item_id] || 0} onChange={e => setQuantities({ ...quantities, [x.borrowing_item_id]: e.target.value })} />]]} /><div className="toolbar"><input name="return_date" type="date" defaultValue={new Date().toISOString().slice(0, 10)} required /><textarea name="notes" placeholder="Notes (optional)" /><button className="button">Save Return</button><button type="button" className="button secondary" onClick={() => setLoan(null)}>Close</button></div></form>}</>;
}

function ReturnedItems() {
  const [rows, setRows] = useState([]), [search, setSearch] = useState("");
  useEffect(() => { getJSON(`/api/reports?${new URLSearchParams({ type: "returned", search })}`).then(setRows).catch(() => setRows([])); }, [search]);
  return <section className="panel table-wrap"><div className="toolbar"><input placeholder="Search returned equipment, borrower, or loan ID" value={search} onChange={e => setSearch(e.target.value)} /></div><DataTable rows={rows} columns={[["Loan", x => `#${x["Loan ID"]}`], ["Borrower", x => x.Borrower], ["Equipment", x => x.Equipment], ["Returned", x => x["Quantity Returned"]], ["Return Date", x => prettyDate(x["Return Date"])], ["Status", x => <Status value={x.Status} />]]} empty="No returned equipment records found." /></section>;
}

function Reports() {
  const [filters,setFilters]=useState({type:"inventory",search:"",status:"",start_date:"",end_date:"",borrower_id:""}),[rows,setRows]=useState([]),[borrowers,setBorrowers]=useState([]),[question,setQuestion]=useState(""),[answer,setAnswer]=useState(""),[summary,setSummary]=useState(""),[aiBusy,setAiBusy]=useState(false),[aiError,setAiError]=useState(""),[copied,setCopied]=useState(false),[answerOpen,setAnswerOpen]=useState(false),[summaryOpen,setSummaryOpen]=useState(false);
  const load=()=>getJSON(`/api/reports?${new URLSearchParams(filters)}`).then(setRows).catch(()=>setRows([])); useEffect(()=>{getJSON("/api/borrowers").then(setBorrowers).catch(()=>{});},[]); useEffect(load,[filters.type,filters.status]);
  const titles={inventory:"Equipment Inventory",available:"Available Equipment",active:"Active Borrowings",current_borrowers:"Current Borrowers",returned:"Returned Transactions",history:"Borrower History",transaction:"Borrowing Transaction"}, reportTitle=titles[filters.type], options=Object.entries(titles), suggestions=["How many equipment items are currently available?","Which equipment has low stock?","What is the total number of borrowed equipment?","Explain the current equipment inventory."];
  const ask=async(text=question)=>{if(!text.trim())return;setAiBusy(true);setAiError("");try{const data=await postJSON("/api/reports/assistant",{question:text,filters});setAnswer(data.answer);setAnswerOpen(true);setQuestion("");}catch(error){setAiError(error.message);}finally{setAiBusy(false);}};
  const makeSummary=async()=>{setAiBusy(true);setAiError("");try{const data=await postJSON("/api/reports/summary",{filters,report_title:reportTitle});setSummary(data.summary);setSummaryOpen(true);}catch(error){setAiError(error.message);}finally{setAiBusy(false);}};
  const closeModal=setter=>()=>setter(false); const copySummary=async()=>{try{await navigator.clipboard.writeText(summary);setCopied(true);window.setTimeout(()=>setCopied(false),1800);}catch{setAiError("Unable to copy the summary. Please select and copy the text.");}};
  const Modal=({open,onClose,title,eyebrow,children})=>open&&<div className="modal-backdrop" role="presentation" onMouseDown={e=>e.target===e.currentTarget&&onClose()}><section className="request-modal ai-answer-modal" role="dialog" aria-modal="true" aria-labelledby="report-modal-title"><header className="request-modal-header"><div><p className="eyebrow">{eyebrow}</p><h2 id="report-modal-title">{title}</h2><p>Generated from the currently selected report data.</p></div><button className="modal-close" type="button" aria-label="Close modal" onClick={onClose}><Icon name="close" size={20}/></button></header><div className="ai-answer-modal-content">{children}</div><footer className="request-modal-actions"><button className="button" type="button" onClick={onClose}>Close</button></footer></section></div>;
  return <><div className="reports-page"><section className="ai-report-grid"><article className="panel ai-card assistant-card"><div className="ai-banner assistant-banner"><span className="robot-mark">✦</span><div><h2>AI Reporting Assistant</h2><p>Ask questions about your equipment and reports.</p></div><small className="ai-online">Online</small></div><div className="assistant-body"><div className="ai-answer">{aiBusy?"Reviewing your report data…":answer||<><strong>Hello, Admin! 👋</strong><br/>I’m your AI assistant. You can ask me anything about equipment, borrowers, or reports.</>}</div>{answer&&<button type="button" className="view-ai-answer" onClick={()=>setAnswerOpen(true)}>View full response</button>}<b className="suggested-label">✦ Suggested Questions:</b><div className="ai-suggestions">{suggestions.map(item=><button type="button" key={item} disabled={aiBusy} onClick={()=>ask(item)}>{item}</button>)}</div><form className="ai-question" onSubmit={e=>{e.preventDefault();ask();}}><input value={question} onChange={e=>setQuestion(e.target.value)} placeholder="✦  Ask a question..."/><button className="button" aria-label="Send question" disabled={aiBusy||!question.trim()}>➤</button></form></div></article><article className="panel ai-card summary-card"><div className="ai-banner summary-banner"><span className="summary-mark">▤</span><div><h2>AI Report Summary Draft</h2><p>Generate a professional summary from your current report.</p></div><button className="summary-generate" onClick={makeSummary} disabled={aiBusy||!rows.length}>✦ {summary?"Regenerate":"Generate Summary"}</button></div><div className="summary-body">{summary?<><textarea aria-label="Editable AI report summary" value={summary} onChange={e=>setSummary(e.target.value)}/><button type="button" className="view-ai-answer" onClick={()=>setSummaryOpen(true)}>View full summary</button></>:<><div className="summary-notice">● Your AI-generated report summary will appear here.<small>You can review, edit, and copy the content before printing.</small></div><div className="summary-points"><span className="summary-document">▥</span><ul><li>Report Overview</li><li>Key Findings</li><li>Equipment Availability</li><li>Borrowed Statistics</li><li>Low-Stock Observations</li><li>Conclusion</li></ul></div></>}<div className="summary-actions">{summary&&<button className="button secondary" onClick={copySummary}>▣ {copied?"Copied":"Copy Summary"}</button>}<button className="button secondary" onClick={()=>window.print()}>▣ Print with Summary</button></div></div></article></section><section className="panel report-results"><header className="report-header"><h2><span><Icon name="chart"/></span>Generated Report</h2><div className="report-filters"><select value={filters.type} onChange={e=>setFilters({...filters,type:e.target.value})}>{options.map(([value,label])=><option value={value} key={value}>{label}</option>)}</select><input placeholder="⌕  Search..." value={filters.search} onChange={e=>setFilters({...filters,search:e.target.value})}/><select value={filters.status} onChange={e=>setFilters({...filters,status:e.target.value})}><option value="">All Statuses</option><option>Active</option><option>Partially Returned</option><option>Returned</option><option>Available</option><option>Low Stock</option><option>Out of Stock</option></select></div></header><div className="report-actions"><select value={filters.borrower_id} onChange={e=>setFilters({...filters,borrower_id:e.target.value})}><option value="">All Borrowers</option>{borrowers.map(x=><option value={x.borrower_id} key={x.borrower_id}>{x.full_name}</option>)}</select><button className="button" onClick={load}>◉ Preview</button><button className="button secondary" onClick={()=>window.print()}>▣ Print</button></div><div className="table-wrap"><ObjectTable rows={rows}/></div></section>{aiError&&<p className="notice ai-error" role="alert">{aiError}</p>}</div><Modal open={answerOpen} onClose={closeModal(setAnswerOpen)} eyebrow="AI Reporting Assistant" title="Verified Report Answer">{answer}</Modal><Modal open={summaryOpen} onClose={closeModal(setSummaryOpen)} eyebrow="AI Report Summary Draft" title="Generated Report Summary">{summary}</Modal></>;
}

function Audit() {
  const [filters, setFilters] = useState({ search: "", action: "", table: "", start_date: "", end_date: "" }), [rows, setRows] = useState([]);
  useEffect(() => { getJSON(`/api/audit-logs?${new URLSearchParams(filters)}`).then(setRows).catch(() => setRows([])); }, [filters]);
  return <div className="audit-trail-page"><section className="panel audit-trail-panel"><div className="toolbar"><input placeholder="User, description, or record ID" value={filters.search} onChange={e => setFilters({ ...filters, search: e.target.value })} /><select value={filters.action} onChange={e => setFilters({ ...filters, action: e.target.value })}><option value="">All actions</option><option>CREATE</option><option>UPDATE</option><option>DELETE</option><option>RETURN</option></select><select value={filters.table} onChange={e => setFilters({ ...filters, table: e.target.value })}><option value="">All tables</option><option value="equipment">Equipment</option><option value="borrowers">Borrowers</option><option value="borrowings">Borrowings</option><option value="users">Users</option></select></div><div className="audit-log-details"><DataTable rows={rows} columns={[["Date/Time", x => x.created_at ? new Date(x.created_at).toLocaleString() : "—"], ["User", x => x.full_name || x.username], ["Action", x => x.action], ["Table", x => x.table_name], ["Record", x => x.record_id], ["Description", x => x.description]]} /></div></section></div>;
}

function StaffEquipment() {
  const [rows, setRows] = useState([]), [search, setSearch] = useState(""), [selected, setSelected] = useState(null);
  useEffect(() => { getJSON("/api/staff/equipment").then(setRows).catch(() => setRows([])); }, []);
  useEffect(() => {
    if (!selected) return;
    const closeOnEscape = (event) => { if (event.key === "Escape") setSelected(null); };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [selected]);
  const filtered = rows.filter(x => `${x.equipment_name} ${x.category}`.toLowerCase().includes(search.toLowerCase()));
  return <><section className="panel"><div className="toolbar"><input placeholder="Search equipment" value={search} onChange={e => setSearch(e.target.value)} /></div><div className="equipment-grid">{filtered.length ? filtered.map(x => <article className="equipment-card" key={x.equipment_id}><div className="equipment-photo" style={{ backgroundPosition: `${equipmentImageIndex(x) * 25}% 50%` }} aria-hidden="true" /><span>{x.category}</span><h3>{x.equipment_name}</h3><p><strong>{x.available_stock}</strong> {x.unit_type} available</p><button className="button" onClick={() => setSelected(x)}>Request to Borrow</button></article>) : <p className="empty">No equipment found.</p>}</div></section>{selected && <div className="modal-backdrop" role="presentation" onMouseDown={event => event.target === event.currentTarget && setSelected(null)}><section className="request-modal" role="dialog" aria-modal="true" aria-labelledby="borrow-request-title"><header className="request-modal-header"><div><p className="eyebrow">Borrowing request</p><h2 id="borrow-request-title">Request {selected.equipment_name}</h2><p>Complete the details below and we’ll send your request for review.</p></div><button className="modal-close" type="button" aria-label="Close borrowing request" onClick={() => setSelected(null)}><Icon name="close" size={20} /></button></header><div className="request-item"><div className="request-item-image equipment-photo" style={{ backgroundPosition: `${equipmentImageIndex(selected) * 25}% 50%` }} aria-hidden="true" /><div><span>{selected.category}</span><strong>{selected.equipment_name}</strong><p><b>{selected.available_stock}</b> {selected.unit_type} available to request</p></div></div><form className="request-form" action={proxy("/staff/requests/create")} method="post"><input name="equipment_id" type="hidden" value={selected.equipment_id} /><div className="request-form-grid"><label>Quantity <input name="quantity" type="number" min="1" max={selected.available_stock} placeholder={`Up to ${selected.available_stock}`} autoFocus required /></label><label>Date needed <input name="date_needed" type="date" min={today()} required /></label><label>Expected return <input name="expected_return_date" type="date" min={today()} required /></label></div><label>Purpose of borrowing <textarea name="purpose_notes" placeholder="Tell us how this equipment will be used" required /></label><label>Additional notes <textarea name="additional_notes" placeholder="Anything else we should know? (optional)" /></label><footer className="request-modal-actions"><button type="button" className="button secondary" onClick={() => setSelected(null)}>Cancel</button><button className="button">Submit Request <Icon name="arrow" size={17} /></button></footer></form></section></div>}</>;
}

function equipmentImageIndex({ equipment_name = "", category = "" }) {
  const description = `${equipment_name} ${category}`.toLowerCase();
  if (description.includes("karaoke")) return 1;
  if (description.includes("chair")) return 2;
  if (description.includes("sound") || description.includes("speaker") || description.includes("audio")) return 3;
  if (description.includes("tent") || description.includes("shelter") || description.includes("canopy")) return 4;
  return 0;
}

function StaffRows({ kind }) {
  const url = kind === "requests" ? "/api/staff/requests" : "/api/staff/borrowed-items";
  const [rows, setRows] = useState([]), [statusFilter, setStatusFilter] = useState(""), [search, setSearch] = useState("");
  useEffect(() => {
    let active = true;
    const load = () => getJSON(url).then(data => { if (active) setRows(data); }).catch(() => { if (active) setRows([]); });
    load();
    const timer = window.setInterval(load, 10000);
    return () => { active = false; window.clearInterval(timer); };
  }, [url]);
  const columns = kind === "requests" ? [["Request", x => `#${x.borrowing_id}`], ["Equipment", x => x.equipment_name], ["Quantity", x => x.quantity_borrowed], ["Purpose", x => x.purpose_notes], ["Date Needed", x => prettyDate(x.date_needed)], ["Expected Return", x => prettyDate(x.expected_return_date)], ["Status", x => <Status value={x.status} />]] : [["Loan", x => `#${x.borrowing_id}`], ["Equipment", x => x.equipment_name], ["Borrowed", x => x.quantity_borrowed], ["Returned", x => x.quantity_returned], ["Remaining", x => x.remaining_quantity], ["Expected Return", x => prettyDate(x.expected_return_date)], ["Status", x => <Status value={x.status} />]];
  if (kind === "requests") {
    const count = status => rows.filter(row => row.status === status).length;
    const visibleRows = rows.filter(row => {
      const matchesStatus = !statusFilter || row.status === statusFilter;
      const text = `${row.borrowing_id} ${row.equipment_name || ""} ${row.purpose_notes || ""} ${row.status || ""}`.toLowerCase();
      return matchesStatus && text.includes(search.trim().toLowerCase());
    });
    const filters = [["", "All Requests", "inbox"], ["Pending", "Pending", "clock"], ["Approved", "Approved", "check"], ["Rejected", "Rejected", "close"]];
    const selectFilter = status => setStatusFilter(status);
    return <div className="requests-page"><section className="request-stat-grid" aria-label="Request status summary">{filters.map(([status, label, icon]) => <button type="button" className={statusFilter === status ? "active" : ""} onClick={() => selectFilter(status)} aria-pressed={statusFilter === status} key={label}><span><Icon name={icon} /></span><div><small>{label}</small><strong>{status ? count(status) : rows.length}</strong></div><Icon name="arrow" /></button>)}</section><section className="panel table-wrap requests-table"><div className="request-toolbar"><div className="request-tabs" role="tablist" aria-label="Filter requests by status">{filters.map(([status, label]) => <button type="button" role="tab" aria-selected={statusFilter === status} className={statusFilter === status ? "active" : ""} onClick={() => selectFilter(status)} key={label}>{label} ({status ? count(status) : rows.length})</button>)}</div><label><Icon name="inbox" /><input placeholder="Search requests..." value={search} onChange={event => setSearch(event.target.value)} aria-label="Search requests" /></label></div><DataTable rows={visibleRows} columns={columns} empty={rows.length ? "No requests match the selected filter." : "You have not submitted any borrowing requests yet."} /></section><aside className="requests-help"><span><Icon name="info" size={25} /></span><div><strong>Need Help?</strong><p>If you have concerns about your request, contact the Barangay Office.</p></div></aside></div>;
  }
  return <section className="panel table-wrap"><DataTable rows={rows} columns={columns} /></section>;
}

function Profile({ session }) { return <section className="panel"><dl className="profile-grid"><dt>Full name</dt><dd>{session.full_name}</dd><dt>Username</dt><dd>{session.username}</dd><dt>Account role</dt><dd>{session.role}</dd></dl></section>; }

function About({ session }) {
  const features = [["box", "Equipment Management", "Track all equipment in one place."], ["swap", "Borrow & Return System", "Manage borrowing transactions easily."], ["chart", "Reports & Records", "View reports and transaction history."], ["shield", "Secure & Reliable", "Your data is safe and protected."]];
  return <section className="about-page">
    <section className="about-hero">
      <div className="about-building" aria-hidden="true"><span className="about-sun" /><span className="about-cloud cloud-one" /><span className="about-cloud cloud-two" /><span className="about-tree tree-one" /><span className="about-tree tree-two" /><div className="about-hall"><i /><b>BARANGAY</b><em /><em /><em /></div></div>
      <div className="about-hero-copy"><h2>Barangay Equipment Borrowing System</h2><p>A easy-to-use system that helps the barangay manage equipment, track borrowings, and ensure proper use of resources for the community.</p><span><Icon name="shield" size={20} />Transparent <i>•</i> Organized <i>•</i> Community-Focused</span></div>
    </section>
    <div className="about-grid">
      <div className="about-main">
        <article className="about-card overview-card"><header><span><Icon name="bulb" size={24} /></span><h2>System Overview</h2></header><p>The Barangay Equipment Borrowing System is designed to simplify the process of borrowing and managing barangay equipment. It helps administrators keep track of inventory, monitor transactions, and provide better service to residents.</p></article>
        <article className="about-card information-card"><header><span><Icon name="info" size={24} /></span><h2>System Information</h2></header><dl><dt>Version</dt><dd>v1.0.0</dd><dt>Developed For</dt><dd>Barangay Community</dd><dt>Last Updated</dt><dd>December 2025</dd></dl></article>
      </div>
      <div className="about-side"><article className="about-card features-card"><header><span><Icon name="star" size={21} /></span><h2>Key Features</h2></header><div>{features.map(([icon, title, description]) => <section key={title}><span className={`feature-icon ${icon}`}><Icon name={icon} size={24} /></span><p><strong>{title}</strong><small>{description}</small></p></section>)}</div></article><article className="about-community"><Icon name="people" size={39} /><div><strong>Together for a Better Barangay</strong><small>Efficient resource management for a more organized and progressive community.</small></div><span aria-hidden="true">☀</span></article></div>
    </div>
  </section>;
}

function DataTable({ rows, columns, actions, empty = "No records found." }) { return <table><thead><tr>{columns.map(([name]) => <th key={name}>{name}</th>)}{actions && <th>Actions</th>}</tr></thead><tbody>{rows.length ? rows.map((row, index) => <tr key={row.equipment_id || row.borrower_id || row.borrowing_item_id || row.audit_id || `${row.borrowing_id}-${row.equipment_name}-${index}`}>{columns.map(([name, render]) => <td key={name}>{render(row)}</td>)}{actions && <td className="row-actions">{actions(row)}</td>}</tr>) : <tr><td className="empty" colSpan={columns.length + (actions ? 1 : 0)}>{empty}</td></tr>}</tbody></table>; }
function ObjectTable({ rows }) { if (!rows.length) return <p className="empty">No report records found.</p>; const keys = Object.keys(rows[0]); return <table><thead><tr>{keys.map(key => <th key={key}>{key}</th>)}</tr></thead><tbody>{rows.map((row, index) => <tr key={index}>{keys.map(key => <td key={key}>{esc(row[key])}</td>)}</tr>)}</tbody></table>; }
function Status({ value }) { return <span className={`badge ${String(value || "").toLowerCase().replaceAll(" ", "-")}`}>{value}</span>; }

export default function Page() {
  const path = usePathname(), router = useRouter(), session = useSession();
  if (path === "/" || path === "/login.html") return <AuthPage />;
  if (path === "/signup" || path === "/signup.html") return <AuthPage signup />;
  if (!session) return <main className="loading">Loading…</main>;
  if (!session.authenticated) { router.replace("/"); return <main className="loading">Redirecting to login…</main>; }
  if (path === "/borrowings") return <Shell session={session}><BorrowedItems /></Shell>;
  if (path === "/borrowings/new") return <Shell session={session}><Borrowings /></Shell>;
  if (path === "/returns") return <Shell session={session}><ReturnedItems /></Shell>;
  if (path === "/returns/process") return <Shell session={session}><ReturnsProcessor /></Shell>;
  const content = path === "/dashboard" ? <Dashboard /> : path === "/staff-dashboard" ? <Dashboard staff /> : path === "/equipment" ? <Equipment /> : path === "/borrowers" ? <Borrowers /> : path === "/borrowings" ? <Borrowings /> : path === "/admin/borrowing-requests" ? <Requests /> : path === "/returns" ? <Returns /> : path === "/reports" ? <Reports /> : path === "/audit-logs" ? <Audit /> : path === "/about" ? <About session={session} /> : path === "/staff/equipment" ? <StaffEquipment /> : path === "/staff/requests" ? <StaffRows kind="requests" /> : path === "/staff/borrowed-items" ? <StaffRows kind="borrowed" /> : path === "/staff/profile" ? <Profile session={session} /> : <section className="panel"><p>This page is not available.</p></section>;
  return <Shell session={session}>{content}</Shell>;
}

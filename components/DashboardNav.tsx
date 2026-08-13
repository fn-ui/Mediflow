import Link from "next/link";
import { SessionUser } from "@/lib/auth";

type DashboardNavProps = {
  active: string;
  onNavigate: (value: string) => void;
  user: SessionUser;
};

export function DashboardNav({ active, onNavigate, user }: DashboardNavProps) {
  const doctorItems = ["Overview", "Appointments", "Patients", "Clinical notes", "Prescriptions", "Messages"];
  const patientItems = ["Overview", "Appointments", "Health record", "Prescriptions", "Bills & payments", "Messages"];
  const adminItems = ["Overview", "Users", "Appointments", "Billing", "Audit log"];
  const items = user.role === "admin" ? adminItems : user.role === "doctor" ? doctorItems : patientItems;

  return (
    <aside className="side-nav">
      <Link className="brand" href="/">
        <span className="brand-mark">M</span>
        <span>mediflow</span>
      </Link>
      <nav>
        {items.map((item, index) => {
          const value = item.toLowerCase().replaceAll(" ", "-");

          return (
            <button className={active === value ? "active" : ""} key={item} onClick={() => onNavigate(value)} type="button">
              <span>{String(index + 1).padStart(2, "0")}</span>
              {item}
            </button>
          );
        })}
      </nav>
      <div className="side-profile">
        <div className="avatar small">{user.name.split(" ").map((part) => part[0]).slice(0, 2).join("")}</div>
        <div>
          <strong>{user.name}</strong>
          <span>{user.role === "admin" ? "Administrator" : user.role === "doctor" ? "Doctor" : "Patient"}</span>
        </div>
        <form action="/api/auth/logout" method="post">
          <button aria-label="Sign out" type="submit">↗</button>
        </form>
      </div>
    </aside>
  );
}

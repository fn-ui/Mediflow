import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getDatabase } from "@/lib/mongodb";

export async function GET() {
  const user = await getSession();

  if (!user || user.role !== "admin") {
    return NextResponse.json({ message: "Administrator access required." }, { status: 403 });
  }

  const db = await getDatabase();
  const [users, appointments, bills, records, auditLogs] = await Promise.all([
    db.collection("users").find({}, { projection: { passwordHash: 0 } }).sort({ createdAt: -1 }).limit(500).toArray(),
    db.collection("appointments").find({}).sort({ date: -1 }).limit(500).toArray(),
    db.collection("bills").find({}).sort({ issuedAt: -1 }).limit(500).toArray(),
    db.collection("medicalRecords").countDocuments(),
    db.collection("auditLogs").find({}).sort({ createdAt: -1 }).limit(100).toArray(),
  ]);

  return NextResponse.json({ users, appointments, bills, records, auditLogs });
}

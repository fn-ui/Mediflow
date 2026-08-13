import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getDatabase } from "@/lib/mongodb";

export async function GET() {
  const user = await getSession();

  if (!user || user.role !== "doctor") {
    return NextResponse.json({ message: "Only doctors can view the patient directory." }, { status: 403 });
  }

  const db = await getDatabase();
  const patients = await db.collection("users").find(
    {
      role: "patient",
      status: "active",
    },
    {
      projection: {
        name: 1,
        email: 1,
        phone: 1,
        bloodGroup: 1,
      },
    },
  ).sort({ name: 1 }).limit(500).toArray();

  return NextResponse.json(patients);
}

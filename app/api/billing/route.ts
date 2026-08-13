import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getDatabase } from "@/lib/mongodb";

export async function GET() {
  const user = await getSession();

  if (!user || user.role !== "patient") {
    return NextResponse.json({ message: "Only patients can view their bills." }, { status: 403 });
  }

  const db = await getDatabase();
  const bills = await db.collection("bills").find({ patientId: user.id }).sort({ issuedAt: -1 }).limit(100).toArray();

  return NextResponse.json(bills);
}

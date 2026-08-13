import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getDatabase } from "@/lib/mongodb";

export async function GET() {
  const user = await getSession();

  if (!user) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const db = await getDatabase();
  const doctors = await db
    .collection("users")
    .find(
      {
        role: "doctor",
        status: "active",
      },
      {
        projection: {
          name: 1,
          specialty: 1,
        },
      },
    )
    .sort({ name: 1 })
    .limit(200)
    .toArray();

  return NextResponse.json(doctors);
}

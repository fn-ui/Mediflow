import { ObjectId } from "mongodb";
import { NextResponse } from "next/server";
import { z } from "zod";
import { writeAuditLog } from "@/lib/audit";
import { getSession } from "@/lib/auth";
import { getDatabase } from "@/lib/mongodb";

const updateSchema = z.object({
  id: z.string().min(1),
  status: z.enum(["active", "suspended", "pending"]),
});

export async function PATCH(request: Request) {
  const user = await getSession();

  if (!user || user.role !== "admin") {
    return NextResponse.json({ message: "Administrator access required." }, { status: 403 });
  }

  const parsed = updateSchema.safeParse(await request.json().catch(() => null));

  if (!parsed.success || !ObjectId.isValid(parsed.data.id) || parsed.data.id === user.id) {
    return NextResponse.json({ message: "Invalid user update." }, { status: 400 });
  }

  const db = await getDatabase();
  const result = await db.collection("users").updateOne(
    { _id: new ObjectId(parsed.data.id), role: { $ne: "admin" } },
    { $set: { status: parsed.data.status, updatedAt: new Date() } },
  );

  if (!result.matchedCount) {
    return NextResponse.json({ message: "User not found." }, { status: 404 });
  }

  await writeAuditLog(user, "user.status.updated", parsed.data.id, { status: parsed.data.status });

  return NextResponse.json({ ok: true });
}

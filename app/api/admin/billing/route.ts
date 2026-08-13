import { ObjectId } from "mongodb";
import { NextResponse } from "next/server";
import { z } from "zod";
import { writeAuditLog } from "@/lib/audit";
import { getSession } from "@/lib/auth";
import { getDatabase } from "@/lib/mongodb";

const billSchema = z.object({
  patientId: z.string().min(1),
  description: z.string().trim().min(3).max(200),
  amount: z.coerce.number().positive().max(100000000),
  dueDate: z.string().date(),
});

const billUpdateSchema = z.object({
  id: z.string().min(1),
  status: z.enum(["unpaid", "paid", "void"]),
});

export async function POST(request: Request) {
  const user = await getSession();

  if (!user || user.role !== "admin") {
    return NextResponse.json({ message: "Administrator access required." }, { status: 403 });
  }

  const parsed = billSchema.safeParse(await request.json().catch(() => null));

  if (!parsed.success || !ObjectId.isValid(parsed.data.patientId)) {
    return NextResponse.json({ message: "Please check the bill details." }, { status: 400 });
  }

  const db = await getDatabase();
  const patient = await db.collection("users").findOne({
    _id: new ObjectId(parsed.data.patientId),
    role: "patient",
    status: "active",
  });

  if (!patient) {
    return NextResponse.json({ message: "Patient not found." }, { status: 404 });
  }

  const result = await db.collection("bills").insertOne({
    patientId: parsed.data.patientId,
    patientName: patient.name,
    description: parsed.data.description,
    amount: parsed.data.amount,
    dueDate: new Date(parsed.data.dueDate),
    status: "unpaid",
    issuedAt: new Date(),
    updatedAt: new Date(),
  });

  await writeAuditLog(user, "bill.created", result.insertedId.toString(), { patientId: parsed.data.patientId, amount: parsed.data.amount });

  return NextResponse.json({ id: result.insertedId.toString() }, { status: 201 });
}

export async function PATCH(request: Request) {
  const user = await getSession();

  if (!user || user.role !== "admin") {
    return NextResponse.json({ message: "Administrator access required." }, { status: 403 });
  }

  const parsed = billUpdateSchema.safeParse(await request.json().catch(() => null));

  if (!parsed.success || !ObjectId.isValid(parsed.data.id)) {
    return NextResponse.json({ message: "Invalid billing update." }, { status: 400 });
  }

  const db = await getDatabase();
  const result = await db.collection("bills").updateOne(
    { _id: new ObjectId(parsed.data.id) },
    { $set: { status: parsed.data.status, updatedAt: new Date(), paidAt: parsed.data.status === "paid" ? new Date() : null } },
  );

  if (!result.matchedCount) {
    return NextResponse.json({ message: "Bill not found." }, { status: 404 });
  }

  await writeAuditLog(user, "bill.status.updated", parsed.data.id, { status: parsed.data.status });

  return NextResponse.json({ ok: true });
}

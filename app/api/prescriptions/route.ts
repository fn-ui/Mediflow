import { ObjectId } from "mongodb";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { getDatabase } from "@/lib/mongodb";

const prescriptionSchema = z.object({
  patientId: z.string().min(1),
  patientName: z.string().min(2).max(80),
  medication: z.string().trim().min(2).max(120),
  dosage: z.string().trim().min(1).max(80),
  frequency: z.string().trim().min(2).max(100),
  duration: z.string().trim().min(2).max(80),
  instructions: z.string().trim().max(500).optional(),
});

export async function GET() {
  const user = await getSession();

  if (!user) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const db = await getDatabase();
  const query = user.role === "patient" ? { patientId: user.id } : { doctorId: user.id };
  const prescriptions = await db.collection("prescriptions").find(query).sort({ createdAt: -1 }).limit(100).toArray();

  return NextResponse.json(prescriptions);
}

export async function POST(request: Request) {
  const user = await getSession();

  if (!user || user.role !== "doctor") {
    return NextResponse.json({ message: "Only doctors can issue prescriptions." }, { status: 403 });
  }

  const parsed = prescriptionSchema.safeParse(await request.json().catch(() => null));

  if (!parsed.success) {
    return NextResponse.json({ message: "Please check the prescription." }, { status: 400 });
  }

  const db = await getDatabase();
  if (!ObjectId.isValid(parsed.data.patientId)) {
    return NextResponse.json({ message: "Patient not found." }, { status: 404 });
  }

  const patient = await db.collection("users").findOne({
    _id: new ObjectId(parsed.data.patientId),
    role: "patient",
    status: "active",
  });

  if (!patient) {
    return NextResponse.json({ message: "Patient not found." }, { status: 404 });
  }

  const result = await db.collection("prescriptions").insertOne({
    ...parsed.data,
    patientName: patient.name,
    doctorId: user.id,
    doctorName: user.name,
    status: "active",
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  return NextResponse.json({ id: result.insertedId.toString() }, { status: 201 });
}

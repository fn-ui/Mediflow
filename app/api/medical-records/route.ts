import { ObjectId } from "mongodb";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { getDatabase } from "@/lib/mongodb";

const recordSchema = z.object({
  patientId: z.string().min(1),
  patientName: z.string().min(2).max(80),
  title: z.string().trim().min(3).max(120),
  diagnosis: z.string().trim().min(2).max(300),
  summary: z.string().trim().min(3).max(2000),
  allergies: z.array(z.string().trim().max(80)).max(50).default([]),
  vitals: z.object({
    bloodPressure: z.string().max(20).optional(),
    temperature: z.number().min(30).max(45).optional(),
    heartRate: z.number().int().min(20).max(250).optional(),
    weight: z.number().positive().max(700).optional(),
  }).optional(),
});

export async function GET() {
  const user = await getSession();

  if (!user) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const db = await getDatabase();
  const query = user.role === "patient" ? { patientId: user.id } : { doctorId: user.id };
  const records = await db.collection("medicalRecords").find(query).sort({ createdAt: -1 }).limit(100).toArray();

  return NextResponse.json(records);
}

export async function POST(request: Request) {
  const user = await getSession();

  if (!user || user.role !== "doctor") {
    return NextResponse.json({ message: "Only doctors can create clinical records." }, { status: 403 });
  }

  const parsed = recordSchema.safeParse(await request.json().catch(() => null));

  if (!parsed.success) {
    return NextResponse.json({ message: "Please check the clinical record." }, { status: 400 });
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

  const result = await db.collection("medicalRecords").insertOne({
    ...parsed.data,
    patientName: patient.name,
    doctorId: user.id,
    doctorName: user.name,
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  return NextResponse.json({ id: result.insertedId.toString() }, { status: 201 });
}

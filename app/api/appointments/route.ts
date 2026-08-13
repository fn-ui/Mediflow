import { ObjectId } from "mongodb";
import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getDatabase } from "@/lib/mongodb";
import { appointmentSchema } from "@/lib/validation";

export async function GET() {
  const user = await getSession();

  if (!user) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const db = await getDatabase();
  const ownerField = user.role === "doctor" ? "doctorId" : "patientId";
  const appointments = await db
    .collection("appointments")
    .find({ [ownerField]: user.id })
    .sort({ date: 1 })
    .limit(100)
    .toArray();

  return NextResponse.json(appointments);
}

export async function POST(request: Request) {
  const user = await getSession();

  if (!user || user.role !== "patient") {
    return NextResponse.json({ message: "Only patients can request appointments." }, { status: 403 });
  }

  const parsed = appointmentSchema.safeParse(await request.json().catch(() => null));

  if (!parsed.success) {
    return NextResponse.json({ message: "Please check the appointment details." }, { status: 400 });
  }

  const db = await getDatabase();
  if (!ObjectId.isValid(parsed.data.doctorId)) {
    return NextResponse.json({ message: "Doctor not found." }, { status: 404 });
  }

  const doctor = await db.collection("users").findOne({
    _id: new ObjectId(parsed.data.doctorId),
    role: "doctor",
    status: "active",
  });

  if (!doctor) {
    return NextResponse.json({ message: "Doctor not found." }, { status: 404 });
  }

  const appointmentDate = new Date(parsed.data.date);

  if (appointmentDate.getTime() < Date.now() + 30 * 60 * 1000) {
    return NextResponse.json({ message: "Choose a time at least 30 minutes from now." }, { status: 400 });
  }

  const clash = await db.collection("appointments").findOne({
    doctorId: parsed.data.doctorId,
    date: appointmentDate,
    status: { $nin: ["cancelled"] },
  });

  if (clash) {
    return NextResponse.json({ message: "That appointment time is no longer available." }, { status: 409 });
  }

  const result = await db.collection("appointments").insertOne({
    doctorId: parsed.data.doctorId,
    doctorName: doctor.name,
    specialty: doctor.specialty || "General Medicine",
    reason: parsed.data.reason,
    patientId: user.id,
    patientName: user.name,
    date: appointmentDate,
    status: "requested",
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  return NextResponse.json({ id: result.insertedId.toString() }, { status: 201 });
}

export async function PATCH(request: Request) {
  const user = await getSession();

  if (!user || user.role !== "doctor") {
    return NextResponse.json({ message: "Only doctors can update appointments." }, { status: 403 });
  }

  const body = await request.json().catch(() => ({}));
  const allowedStatuses = ["confirmed", "in-progress", "completed", "cancelled"];

  if (!ObjectId.isValid(body.id) || !allowedStatuses.includes(body.status)) {
    return NextResponse.json({ message: "Invalid appointment update." }, { status: 400 });
  }

  const db = await getDatabase();
  const result = await db.collection("appointments").updateOne(
    {
      _id: new ObjectId(body.id),
      doctorId: user.id,
    },
    {
      $set: {
        status: body.status,
        updatedAt: new Date(),
      },
    },
  );

  if (!result.matchedCount) {
    return NextResponse.json({ message: "Appointment not found." }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}

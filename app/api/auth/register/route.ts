import bcrypt from "bcryptjs";
import { MongoServerError } from "mongodb";
import { NextResponse } from "next/server";
import { createSession } from "@/lib/auth";
import { ensureIndexes } from "@/lib/indexes";
import { getDatabase } from "@/lib/mongodb";
import { checkAuthRateLimit } from "@/lib/rate-limit";
import { registerSchema } from "@/lib/validation";

export async function POST(request: Request) {
  const parsed = registerSchema.safeParse(await request.json().catch(() => null));

  if (!parsed.success) {
    return NextResponse.json({ message: "Please check the information provided." }, { status: 400 });
  }

  const { name, email, password, role, specialty, licenseNumber } = parsed.data;
  const isConfiguredAdmin = process.env.ADMIN_EMAIL?.trim().toLowerCase() === email;
  const effectiveRole = isConfiguredAdmin ? "admin" : role;
  const allowed = await checkAuthRateLimit(request, email, 4);

  if (!allowed) {
    return NextResponse.json({ message: "Too many registration attempts. Try again in 15 minutes." }, { status: 429 });
  }

  try {
    await ensureIndexes();

    const db = await getDatabase();
    const passwordHash = await bcrypt.hash(password, 12);
    const result = await db.collection("users").insertOne({
      name,
      email,
      passwordHash,
      role: effectiveRole,
      specialty: effectiveRole === "doctor" ? specialty || "General Medicine" : null,
      licenseNumber: effectiveRole === "doctor" ? licenseNumber : null,
      status: effectiveRole === "doctor" ? "pending" : "active",
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    if (effectiveRole !== "doctor") {
      await createSession({
        id: result.insertedId.toString(),
        name,
        email,
        role: effectiveRole,
      });
    }

    return NextResponse.json({ ok: true, pending: effectiveRole === "doctor" }, { status: 201 });
  } catch (error) {
    if (error instanceof MongoServerError && error.code === 11000) {
      return NextResponse.json({ message: "An account with this email already exists." }, { status: 409 });
    }

    return NextResponse.json({ message: "Account creation is temporarily unavailable." }, { status: 500 });
  }
}

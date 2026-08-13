import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { createSession, UserRole } from "@/lib/auth";
import { getDatabase } from "@/lib/mongodb";
import { checkAuthRateLimit, clearAuthRateLimit } from "@/lib/rate-limit";
import { loginSchema } from "@/lib/validation";

export async function POST(request: Request) {
  const parsed = loginSchema.safeParse(await request.json().catch(() => null));

  if (!parsed.success) {
    return NextResponse.json({ message: "Enter a valid email and password." }, { status: 400 });
  }

  const allowed = await checkAuthRateLimit(request, parsed.data.email);

  if (!allowed) {
    return NextResponse.json({ message: "Too many sign-in attempts. Try again in 15 minutes." }, { status: 429 });
  }

  const db = await getDatabase();
  const user = await db.collection("users").findOne({ email: parsed.data.email });
  const isConfiguredAdmin = process.env.ADMIN_EMAIL?.trim().toLowerCase() === parsed.data.email;

  if (user?.status === "pending" && !isConfiguredAdmin) {
    return NextResponse.json({ message: "Your doctor account is awaiting administrator approval." }, { status: 403 });
  }

  if (!user || (user.status !== "active" && !isConfiguredAdmin)) {
    return NextResponse.json({ message: "Email or password is incorrect." }, { status: 401 });
  }

  const validPassword = await bcrypt.compare(parsed.data.password, user.passwordHash);

  if (!validPassword) {
    return NextResponse.json({ message: "Email or password is incorrect." }, { status: 401 });
  }

  await clearAuthRateLimit(request, parsed.data.email);
  const sessionRole = isConfiguredAdmin ? "admin" : user.role as UserRole;

  if (isConfiguredAdmin && user.role !== "admin") {
    await db.collection("users").updateOne(
      { _id: user._id },
      { $set: { role: "admin", status: "active", updatedAt: new Date() } },
    );
  }

  await createSession({
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: sessionRole,
  });

  return NextResponse.json({ ok: true });
}

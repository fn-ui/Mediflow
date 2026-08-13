import bcrypt from "bcryptjs";
import { ObjectId } from "mongodb";
import { NextResponse } from "next/server";
import { writeAuditLog } from "@/lib/audit";
import { getSession } from "@/lib/auth";
import { getDatabase } from "@/lib/mongodb";
import { profileSchema } from "@/lib/validation";

export async function GET() {
  const user = await getSession();

  if (!user || !ObjectId.isValid(user.id)) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const db = await getDatabase();
  const profile = await db.collection("users").findOne(
    { _id: new ObjectId(user.id) },
    { projection: { passwordHash: 0 } },
  );

  return NextResponse.json(profile);
}

export async function PATCH(request: Request) {
  const user = await getSession();

  if (!user || !ObjectId.isValid(user.id)) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const parsed = profileSchema.safeParse(await request.json().catch(() => null));

  if (!parsed.success) {
    return NextResponse.json({ message: "Please check your profile information." }, { status: 400 });
  }

  const db = await getDatabase();
  const { currentPassword, newPassword, ...profile } = parsed.data;
  const update: Record<string, unknown> = {
    ...profile,
    updatedAt: new Date(),
  };

  if (newPassword) {
    const existing = await db.collection("users").findOne({ _id: new ObjectId(user.id) });
    const passwordMatches = Boolean(currentPassword && existing && await bcrypt.compare(currentPassword, existing.passwordHash));

    if (!passwordMatches) {
      return NextResponse.json({ message: "Your current password is incorrect." }, { status: 400 });
    }

    update.passwordHash = await bcrypt.hash(newPassword, 12);
  }

  await db.collection("users").updateOne(
    { _id: new ObjectId(user.id) },
    { $set: update },
  );

  if (newPassword) {
    await writeAuditLog(user, "account.password.changed", user.id);
  }

  return NextResponse.json({ ok: true });
}

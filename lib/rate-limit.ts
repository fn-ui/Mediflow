import { createHash } from "crypto";
import { getDatabase } from "./mongodb";

export async function checkAuthRateLimit(request: Request, identifier: string, limit = 7) {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const key = createHash("sha256").update(`${forwarded}:${identifier.toLowerCase()}`).digest("hex");
  const db = await getDatabase();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + 15 * 60 * 1000);
  const result = await db.collection("authAttempts").findOneAndUpdate(
    { key, expiresAt: { $gt: now } },
    {
      $inc: { count: 1 },
      $setOnInsert: { key, expiresAt, createdAt: now },
    },
    { upsert: true, returnDocument: "after" },
  );

  return Number(result?.count || 1) <= limit;
}

export async function clearAuthRateLimit(request: Request, identifier: string) {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const key = createHash("sha256").update(`${forwarded}:${identifier.toLowerCase()}`).digest("hex");
  const db = await getDatabase();

  await db.collection("authAttempts").deleteOne({ key });
}

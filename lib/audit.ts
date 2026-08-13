import { SessionUser } from "./auth";
import { getDatabase } from "./mongodb";

export async function writeAuditLog(user: SessionUser, action: string, targetId?: string, details?: Record<string, unknown>) {
  const db = await getDatabase();

  await db.collection("auditLogs").insertOne({
    actorId: user.id,
    actorName: user.name,
    actorRole: user.role,
    action,
    targetId: targetId || null,
    details: details || {},
    createdAt: new Date(),
  });
}

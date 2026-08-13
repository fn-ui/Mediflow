import { getDatabase } from "./mongodb";

let initialized = false;

export async function ensureIndexes() {
  if (initialized) {
    return;
  }

  const db = await getDatabase();

  await Promise.all([
    db.collection("users").createIndex({ email: 1 }, { unique: true }),
    db.collection("appointments").createIndex({ patientId: 1, date: -1 }),
    db.collection("appointments").createIndex({ doctorId: 1, date: -1 }),
    db.collection("medicalRecords").createIndex({ patientId: 1, createdAt: -1 }),
    db.collection("prescriptions").createIndex({ patientId: 1, createdAt: -1 }),
    db.collection("messages").createIndex({ recipientId: 1, createdAt: -1 }),
    db.collection("messages").createIndex({ senderId: 1, createdAt: -1 }),
    db.collection("bills").createIndex({ patientId: 1, issuedAt: -1 }),
    db.collection("auditLogs").createIndex({ createdAt: -1 }),
    db.collection("authAttempts").createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
  ]);

  initialized = true;
}

import { ObjectId } from "mongodb";
import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getDatabase } from "@/lib/mongodb";
import { messageSchema } from "@/lib/validation";

export async function GET() {
  const user = await getSession();

  if (!user) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const db = await getDatabase();
  const messages = await db.collection("messages").find({
    $or: [
      { senderId: user.id },
      { recipientId: user.id },
    ],
  }).sort({ createdAt: -1 }).limit(100).toArray();

  return NextResponse.json(messages);
}

export async function POST(request: Request) {
  const user = await getSession();

  if (!user) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const parsed = messageSchema.safeParse(await request.json().catch(() => null));

  if (!parsed.success || !ObjectId.isValid(parsed.data.recipientId)) {
    return NextResponse.json({ message: "Please check the message." }, { status: 400 });
  }

  const db = await getDatabase();
  const recipient = await db.collection("users").findOne({
    _id: new ObjectId(parsed.data.recipientId),
    status: "active",
  });

  if (!recipient || recipient.role === user.role) {
    return NextResponse.json({ message: "Recipient not found." }, { status: 404 });
  }

  const result = await db.collection("messages").insertOne({
    senderId: user.id,
    senderName: user.name,
    recipientId: parsed.data.recipientId,
    recipientName: recipient.name,
    body: parsed.data.body,
    readAt: null,
    createdAt: new Date(),
  });

  return NextResponse.json({ id: result.insertedId.toString() }, { status: 201 });
}

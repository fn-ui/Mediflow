import { Db, MongoClient, ServerApiVersion } from "mongodb";

const globalForMongo = globalThis as typeof globalThis & {
  mongoClient?: Promise<MongoClient>;
};

function connect() {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    throw new Error("MONGODB_URI is not configured.");
  }

  const client = new MongoClient(uri, {
    serverApi: {
      version: ServerApiVersion.v1,
      strict: true,
      deprecationErrors: true,
    },
  });

  return client.connect();
}

export async function getDatabase(): Promise<Db> {
  const clientPromise = globalForMongo.mongoClient ?? connect();

  if (process.env.NODE_ENV !== "production") {
    globalForMongo.mongoClient = clientPromise;
  }

  const client = await clientPromise;

  return client.db(process.env.MONGODB_DB || "mediflow");
}

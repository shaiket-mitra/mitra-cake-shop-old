import { MongoClient, Db, Collection, ServerApiVersion } from "mongodb";

const uri = process.env.MONGODB_URI!;
if (!uri) throw new Error("MONGODB_URI is not defined in .env");

// Cached variables for hot reloads (Next.js)
let cachedClient: MongoClient | null = null;
let cachedDb: Db | null = null;

let usersCollection: Collection | null = null;
let cakesCollection: Collection | null = null;
let ordersCollection: Collection | null = null;

export interface DbCollections {
  client: MongoClient;
  db: Db;
  usersCollection: Collection;
  cakesCollection: Collection;
  ordersCollection: Collection;
}

export default async function connectDb(): Promise<DbCollections> {
  if (cachedClient && cachedDb) {
    return {
      client: cachedClient,
      db: cachedDb,
      usersCollection: usersCollection!,
      cakesCollection: cakesCollection!,
      ordersCollection: ordersCollection!,
    };
  }

  const client = new MongoClient(uri, {
    serverApi: {
      version: ServerApiVersion.v1,
      strict: true,
      deprecationErrors: true,
    },
    // Optional settings to prevent timeout issues
    connectTimeoutMS: 10000,
    socketTimeoutMS: 45000,
  });

  try {
    await client.connect();
    console.log("✅ Connected to MongoDB successfully!");

    const db = client.db(); // db name already in URI

    usersCollection = db.collection("users");
    cakesCollection = db.collection("cakes");
    ordersCollection = db.collection("orders");

    cachedClient = client;
    cachedDb = db;

    return { client, db, usersCollection, cakesCollection, ordersCollection };
  } catch (error) {
    console.error("❌ Error connecting to MongoDB:", error);
    throw error;
  }
}
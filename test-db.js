import { MongoClient } from "mongodb";

const MONGODB_URI =
  process.env.MONGODB_URI ||
  "mongodb+srv://mustafahuawei66_db_user:yiYw4QS335iXwfpc@cluster0.44rb306.mongodb.net/?appName=Cluster0";

const client = new MongoClient(MONGODB_URI, {
  serverSelectionTimeoutMS: 5000,
});

async function run() {
  console.log("Connecting...");
  try {
    await client.connect();
    console.log("Connected!");
    await client.db().command({ ping: 1 });
    console.log("Pinged!");
  } catch (e) {
    console.error("Error:", e);
  } finally {
    await client.close();
  }
}

run();

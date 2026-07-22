import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { MongoClient } from "mongodb";
import mongoose from "mongoose";
import { dash } from "@better-auth/infra";

const MONGODB_URI = process.env.MONGODB_URI;
const BETTER_AUTH_SECRET = process.env.BETTER_AUTH_SECRET;

// We MUST rely on the explicit BETTER_AUTH_URL because Vercel uses multiple alias domains
// (e.g. branch URLs, commit URLs, production URLs). If we use VERCEL_URL, it will be the deployment URL,
// which will NOT match the production URL when the user visits it, causing a 403 CSRF origin mismatch.
const getBaseURL = () => {
  if (process.env.BETTER_AUTH_URL) return process.env.BETTER_AUTH_URL;
  return "https://nexus-one-wine-84.vercel.app"; // Default to the known production domain
};

const BETTER_AUTH_URL = getBaseURL();

if (!MONGODB_URI) {
  throw new Error("Please define MONGODB_URI in .env");
}

// ─── MongoClient for Better Auth (native driver, not mongoose) ────────────────
const client = new MongoClient(MONGODB_URI, {
  serverSelectionTimeoutMS: 15000,
  connectTimeoutMS: 15000,
  socketTimeoutMS: 15000,
});

client.connect().catch((e) => {
  console.error(
    "\n⛔ [better-auth] MongoDB connection FAILED:\n   " + (e?.message ?? String(e)) + "\n",
  );
});

// ─── Better Auth Instance ────────────────────────────────────────────────────
export const auth = betterAuth({
  secret: BETTER_AUTH_SECRET,
  baseURL: BETTER_AUTH_URL,
  database: mongodbAdapter(client.db()),
  trustedOrigins: [
    BETTER_AUTH_URL,
    "https://nexus-one-wine-84.vercel.app",
    "https://nexus-one-wine-84-*.vercel.app",
    "http://localhost:8080",
    "http://localhost:8081",
    "http://localhost:8082",
    "http://localhost:8083",
    "http://localhost:3000",
    "http://localhost:5173",
    "http://127.0.0.1:8080",
    "http://127.0.0.1:8081",
    "http://127.0.0.1:8082",
    "http://127.0.0.1:8083",
    "http://127.0.0.1:3000",
    "http://127.0.0.1:5173",
  ],
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: false, // set to true in production
  },
  plugins: [
    dash(),
  ],

  // ─── Auto-create Organization on first signup ───────────────────────────
  databaseHooks: {
    user: {
      create: {
        after: async (user) => {
          try {
            // Use mongoose for org creation (same connection via MONGODB_URI)
            if (!mongoose.connection.readyState) {
              await mongoose.connect(MONGODB_URI!, { bufferCommands: false });
            }

            // Dynamic import to avoid circular dependencies at module load time
            const { Organization, OrgMember, Branch } = await import("../core/db/schemas/orgs");

            // Generate a URL-safe slug from the user's email
            const slug = user.email
              .split("@")[0]
              .toLowerCase()
              .replace(/[^a-z0-9]/g, "-")
              .replace(/-+/g, "-")
              .substring(0, 30);

            // Ensure slug uniqueness
            const existingOrg = await Organization.findOne({ slug });
            const finalSlug = existingOrg ? `${slug}-${Date.now()}` : slug;

            // Extract a display name from the email
            const displayName = user.name || user.email.split("@")[0];

            // Create the Organization
            const org = await Organization.create({
              name: `${displayName}'s Company`,
              slug: finalSlug,
              ownerId: user.id,
              currency: "IQD",
              language: "ar",
              timezone: "Asia/Baghdad",
            });

            // Create the default Main Branch
            await Branch.create({
              organizationId: org._id.toString(),
              name: "Main Branch",
              code: "HQ",
              isDefault: true,
              isActive: true,
            });

            // Add the user as Owner of the org
            await OrgMember.create({
              organizationId: org._id.toString(),
              userId: user.id,
              role: "owner",
              isActive: true,
            });

            console.log(`[Auth] Created org "${org.name}" (${org._id}) for user ${user.email}`);
          } catch (err) {
            // Don't block signup if org creation fails — log it instead
            console.error("[Auth] Failed to create org for new user:", err);
          }
        },
      },
    },
  },
});

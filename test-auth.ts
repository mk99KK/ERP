import { auth } from "./src/lib/auth.server.js";

async function run() {
  try {
    console.log("Testing auth initialization...");

    // Simulate a get-session call
    const res = await auth.api.getSession({
      headers: new Headers({
        cookie: "better-auth.session_token=fake-token",
      }),
    });
    console.log("Result:", res);
  } catch (e) {
    console.error("Error:", e);
  }
}

run()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error("Fatal:", e);
    process.exit(1);
  });

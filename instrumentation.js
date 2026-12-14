// Runs once when the server starts: warns if the database still needs a SQL file run.
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { checkSchema } = await import("./lib/db.js");
    await checkSchema().catch(() => {});
  }
}

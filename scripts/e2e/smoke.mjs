// Installs the plugin on an isolated scratch BB and checks that BB loads it.
// No browser and no provider credentials needed; the Codex CLI must be on PATH.
import assert from "node:assert/strict";
import { startScratchServer } from "./server.mjs";

// BB drops the "bb-plugin-" prefix of the package name to form the runtime ID.
const RUNTIME_ID = "claude-auth-mode";
const server = await startScratchServer();
try {
  const listing = JSON.parse((await server.cli(["plugin", "list", "--json"])).stdout);
  const plugin = listing.plugins.find((entry) => entry.id === RUNTIME_ID);
  assert.ok(plugin, "the plugin must be installed");
  assert.equal(plugin.status, "running", "the plugin must load and run");

  await server.checkIsolation("complete");
  console.log("PASS: the plugin loads on a scratch BB");
} catch (error) {
  await server.diagnostics();
  throw error;
} finally {
  await server.cleanup();
}

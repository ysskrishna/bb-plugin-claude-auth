// Claude Auth: chooses subscription or a named API key for Claude Code threads.
// The feature logic arrives in later slices; this entry only proves the plugin loads.
import type { BbPluginApi } from "@get-bb/plugin-sdk";

export default async function plugin(bb: BbPluginApi) {
  bb.log.info("Claude Auth loaded");
}

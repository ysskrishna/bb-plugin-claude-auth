// Claude Auth frontend: a pill in the thread composer and the plugin's settings page.
import { definePluginApp } from "@get-bb/plugin-sdk/app";
import { ClaudeAuthChip } from "./src/ClaudeAuthChip";
import { SettingsPage } from "./src/SettingsPage";

export default definePluginApp((app) => {
  app.composer.customize({
    id: "claude-auth",
    scopes: ["thread", "new-thread"],
    actions: [{ id: "billing", component: ClaudeAuthChip }],
  });
  app.slots.settingsSection({ id: "settings", component: SettingsPage });
});

// Claude Auth Mode frontend: a pill in the thread composer and the plugin's settings page.
import { definePluginApp } from "@get-bb/plugin-sdk/app";
import { ClaudeAuthModeChip } from "./src/ClaudeAuthModeChip";
import { SettingsPage } from "./src/SettingsPage";

export default definePluginApp((app) => {
  app.composer.customize({
    id: "claude-auth-mode",
    scopes: ["thread", "new-thread"],
    actions: [{ id: "billing", component: ClaudeAuthModeChip }],
  });
  app.slots.settingsSection({ id: "settings", component: SettingsPage });
});

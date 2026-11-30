// RPC contract shared by the server and app. The app imports its types only,
// so zod stays out of the browser bundle.
import { defineRpcContract } from "@get-bb/plugin-sdk";
import { z } from "zod";
import { ChoiceSchema, LevelSchema, StateSchema } from "./state";

/** The stored `value` is accepted here only and is never returned by any method. */
const NewKeySourceSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("command"), command: z.string().min(1) }),
  z.object({ kind: z.literal("stored"), value: z.string().trim().min(1) }),
]);

export const rpcContract = defineRpcContract({
  getState: {
    input: z.object({ threadId: z.string().optional(), projectId: z.string().optional() }),
    output: z.object({
      state: StateSchema,
      /** Pending choice for a new-thread draft in the requested project; null when none. */
      draftChoice: ChoiceSchema.nullable(),
      /** Project of the requested thread; null when no thread was given or it cannot be read. */
      threadProjectId: z.string().nullable(),
      warnings: z.object({
        /** Claude Code settings define apiKeyHelper, so Subscription cannot win. */
        apiKeyHelper: z.boolean(),
        /** Last failure per key id. */
        keyFailures: z.record(z.string(), z.string()),
      }),
    }),
  },
  addKey: { input: z.object({ name: z.string(), source: NewKeySourceSchema }), output: StateSchema },
  renameKey: { input: z.object({ id: z.string(), name: z.string() }), output: StateSchema },
  deleteKey: { input: z.object({ id: z.string() }), output: StateSchema },
  setDraftChoice: { input: z.object({ projectId: z.string(), choice: ChoiceSchema.nullable() }), output: z.null() },
  setChoice: { input: z.object({ level: LevelSchema, choice: ChoiceSchema.nullable() }), output: StateSchema },
});

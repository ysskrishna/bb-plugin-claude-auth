// RPC contract shared by the server and app. The app imports its types only,
// so zod stays out of the browser bundle.
import { defineRpcContract } from "@get-bb/plugin-sdk";
import { z } from "zod";
import { ChoiceSchema, StateSchema } from "./state";

const LevelSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("global") }),
  z.object({ kind: z.literal("project"), id: z.string() }),
  z.object({ kind: z.literal("thread"), id: z.string() }),
]);
/** The stored `value` is accepted here only and is never returned by any method. */
const NewKeySourceSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("command"), command: z.string().min(1) }),
  z.object({ kind: z.literal("stored"), value: z.string().min(1) }),
]);

const empty = z.object({});

export const rpcContract = defineRpcContract({
  getState: {
    input: empty,
    output: z.object({
      state: StateSchema,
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
  setChoice: { input: z.object({ level: LevelSchema, choice: ChoiceSchema.nullable() }), output: StateSchema },
});

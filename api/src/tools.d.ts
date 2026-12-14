import type { MyLearnQ } from "./index.js";

export interface Tool {
  name: string;
  description: string;
  /** JSON schema van de invoer */
  inputSchema: { type: "object"; properties: Record<string, unknown>; required: string[]; additionalProperties: false };
  run(args: Record<string, unknown>): Promise<unknown>;
}

/** De gereedschappen voor een AI agent. Alles leest alleen. */
export function createTools(client: MyLearnQ): Tool[];

/** Voert een gereedschap uit en geeft altijd tekst terug (JSON bij succes, een foutmelding anders). */
export function runTool(tools: Tool[], name: string, args?: Record<string, unknown>): Promise<{ ok: boolean; text: string }>;

/** Maakt een waarde klein genoeg voor een model. */
export function compact(value: unknown): unknown;

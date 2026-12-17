import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { INTAKE_SYSTEM_PROMPT } from "../prompt";

describe("PROMPTS.md", () => {
  it("quotes the system prompt exactly as the code sends it", () => {
    const doc = readFileSync(join(process.cwd(), "PROMPTS.md"), "utf8");
    expect(doc).toContain(INTAKE_SYSTEM_PROMPT);
  });
});

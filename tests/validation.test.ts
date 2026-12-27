
import { describe, it, expect } from "vitest";
import { createRequestSchema } from "../lib/validation";

const validRequest = {
  title: "Fix API error",
  priority: 1,
  skill: "api",
  effortPoints: 2,
};

describe("Request validation", () => {
  it("accepts a valid request", () => {
    const result = createRequestSchema.safeParse(validRequest);

    expect(result.success).toBe(true);
  });

  it("rejects a short title", () => {
    const result = createRequestSchema.safeParse({
      ...validRequest,
      title: "Hi",
    });

    expect(result.success).toBe(false);
  });

  it("rejects a title longer than 120 characters", () => {
    const result = createRequestSchema.safeParse({
      ...validRequest,
      title: "a".repeat(121),
    });

    expect(result.success).toBe(false);
  });

  it("rejects an invalid priority", () => {
    const result = createRequestSchema.safeParse({
      ...validRequest,
      priority: 4,
    });

    expect(result.success).toBe(false);
  });

  it("rejects an unsupported skill", () => {
    const result = createRequestSchema.safeParse({
      ...validRequest,
      skill: "java",
    });

    expect(result.success).toBe(false);
  });

  it("rejects invalid effort points", () => {
    const result = createRequestSchema.safeParse({
      ...validRequest,
      effortPoints: 6,
    });

    expect(result.success).toBe(false);
  });

  it("rejects missing fields", () => {
    const result = createRequestSchema.safeParse({});

    expect(result.success).toBe(false);
  });

  it("rejects client-provided IDs", () => {
    const result = createRequestSchema.safeParse({
      ...validRequest,
      id: "R999",
    });

    expect(result.success).toBe(false);
  });
});

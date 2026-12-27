
import { z } from "zod";

export const createRequestSchema = z.object({
  title: z.string().trim().min(3).max(120),
  priority: z.number().int().min(1).max(3),
  skill: z.enum(["api", "ui", "data", "security"]),
  effortPoints: z.number().int().min(1).max(5),
}).strict();

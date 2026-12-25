const { z } = require("zod");

const isoDate = z
  .string()
  .refine((val) => !Number.isNaN(Date.parse(val)), "dueDate must be a valid date")
  .optional()
  .nullable();

const createTaskSchema = z.object({
  title: z.string().trim().min(2, "Title must be at least 2 characters").max(200),
  description: z.string().trim().max(4000).optional().nullable(),
  priority: z.enum(["LOW", "MEDIUM", "HIGH"]).optional().default("MEDIUM"),
  dueDate: isoDate,
  assigneeId: z.string().uuid("assigneeId must be a valid id").optional().nullable(),
});

const updateTaskSchema = z.object({
  title: z.string().trim().min(2).max(200).optional(),
  description: z.string().trim().max(4000).optional().nullable(),
  priority: z.enum(["LOW", "MEDIUM", "HIGH"]).optional(),
  dueDate: isoDate,
  assigneeId: z.string().uuid().optional().nullable(),
  status: z.enum(["TODO", "IN_PROGRESS", "DONE"]).optional(),
});

const updateStatusSchema = z.object({
  status: z.enum(["TODO", "IN_PROGRESS", "DONE"]),
});

module.exports = { createTaskSchema, updateTaskSchema, updateStatusSchema };

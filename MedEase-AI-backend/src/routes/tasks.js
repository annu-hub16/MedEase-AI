import { Router } from "express";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { pool } from "../db.js";
import { toTask } from "../utils/formatters.js";

const router = Router();
const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;
const datePattern = /^\d{4}-\d{2}-\d{2}$/;
const validDateSchema = z.string().regex(datePattern).refine((value) => {
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}, "Date must be a valid calendar date.");

const createSchema = z.object({
  title: z.string().trim().min(1).max(160),
  description: z.string().trim().max(2000).optional().default(""),
  dueDate: z.union([validDateSchema, z.null()]).optional().default(null),
  dueTime: z.union([z.string().regex(timePattern), z.null()]).optional().default(null),
});

const updateSchema = z.object({
  title: z.string().trim().min(1).max(160).optional(),
  description: z.string().trim().max(2000).optional(),
  dueDate: z.union([validDateSchema, z.null()]).optional(),
  dueTime: z.union([z.string().regex(timePattern), z.null()]).optional(),
  done: z.boolean().optional(),
}).strict().refine((value) => Object.keys(value).length > 0, {
  message: "Provide at least one field to update.",
});

router.get("/", async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT id, title, description, due_date, due_time, done, completed_at,
              source_excerpt, source_document_id, created_at, updated_at
       FROM public.tasks
       WHERE user_id = $1
       ORDER BY done ASC, due_date ASC NULLS LAST, due_time ASC NULLS LAST, created_at DESC`,
      [req.session.userId],
    );
    res.json({ tasks: result.rows.map(toTask) });
  } catch (error) {
    next(error);
  }
});

router.post("/", async (req, res, next) => {
  const parsed = createSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid task data.", details: parsed.error.issues });
  }

  try {
    const { title, description, dueDate, dueTime } = parsed.data;
    const result = await pool.query(
      `INSERT INTO public.tasks (id, user_id, title, description, due_date, due_time)
       VALUES ($1, $2, $3, $4, $5::date, $6::time)
       RETURNING id, title, description, due_date, due_time, done, completed_at,
                 source_excerpt, source_document_id, created_at, updated_at`,
      [randomUUID(), req.session.userId, title, description, dueDate, dueTime],
    );
    res.status(201).json({ task: toTask(result.rows[0]) });
  } catch (error) {
    next(error);
  }
});

router.patch("/:id", async (req, res, next) => {
  const parsed = updateSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid task update.", details: parsed.error.issues });
  }

  try {
    const updates = parsed.data;
    const values = [req.params.id, req.session.userId];
    const assignments = [];
    const add = (column, value, cast = "") => {
      values.push(value);
      assignments.push(`${column} = $${values.length}${cast}`);
    };

    if (updates.title !== undefined) add("title", updates.title);
    if (updates.description !== undefined) add("description", updates.description);
    if (updates.dueDate !== undefined) add("due_date", updates.dueDate, "::date");
    if (updates.dueTime !== undefined) add("due_time", updates.dueTime, "::time");
    if (updates.done !== undefined) {
      add("done", updates.done);
      values.push(updates.done);
      assignments.push(`completed_at = CASE WHEN $${values.length} THEN NOW() ELSE NULL END`);
    }
    assignments.push("updated_at = NOW()");

    const result = await pool.query(
      `UPDATE public.tasks SET ${assignments.join(", ")}
       WHERE id = $1 AND user_id = $2
       RETURNING id, title, description, due_date, due_time, done, completed_at,
                 source_excerpt, source_document_id, created_at, updated_at`,
      values,
    );

    if (!result.rowCount) return res.status(404).json({ error: "Task not found." });
    res.json({ task: toTask(result.rows[0]) });
  } catch (error) {
    next(error);
  }
});

router.delete("/:id", async (req, res, next) => {
  try {
    const result = await pool.query(
      "DELETE FROM public.tasks WHERE id = $1 AND user_id = $2 RETURNING id",
      [req.params.id, req.session.userId],
    );
    if (!result.rowCount) return res.status(404).json({ error: "Task not found." });
    res.status(204).end();
  } catch (error) {
    next(error);
  }
});

export default router;

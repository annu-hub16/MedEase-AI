import { Router } from "express";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { pool } from "../db.js";
import { validate } from "../utils/validation.js";
import { toReminder } from "../utils/formatters.js";

const router = Router();
const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;

const createSchema = z.object({
  name: z.string().trim().min(1).max(120),
  time: z.string().regex(timePattern, "Time must use HH:mm format."),
});

const updateSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  time: z.string().regex(timePattern, "Time must use HH:mm format.").optional(),
  done: z.boolean().optional(),
}).refine((body) => Object.keys(body).length > 0, "Provide at least one field to update.");

router.get("/", async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT id, name, reminder_time, done, completed_at, created_at
       FROM reminders WHERE user_id = $1
       ORDER BY reminder_time ASC, created_at ASC`,
      [req.session.userId],
    );
    res.json({ reminders: result.rows.map(toReminder) });
  } catch (error) {
    next(error);
  }
});

router.post("/", validate(createSchema), async (req, res, next) => {
  try {
    const { name, time } = req.validatedBody;
    const result = await pool.query(
      `INSERT INTO reminders (id, user_id, name, reminder_time)
       VALUES ($1, $2, $3, $4::time)
       RETURNING id, name, reminder_time, done, completed_at, created_at`,
      [randomUUID(), req.session.userId, name, time],
    );
    res.status(201).json({ reminder: toReminder(result.rows[0]) });
  } catch (error) {
    next(error);
  }
});

router.patch("/:id", validate(updateSchema), async (req, res, next) => {
  try {
    const { name, time, done } = req.validatedBody;
    const result = await pool.query(
      `UPDATE reminders
       SET name = COALESCE($3, name),
           reminder_time = COALESCE($4::time, reminder_time),
           done = COALESCE($5, done),
           completed_at = CASE
             WHEN $5 IS NULL THEN completed_at
             WHEN $5 = TRUE THEN NOW()
             ELSE NULL
           END,
           updated_at = NOW()
       WHERE id = $1 AND user_id = $2
       RETURNING id, name, reminder_time, done, completed_at, created_at`,
      [req.params.id, req.session.userId, name ?? null, time ?? null, done ?? null],
    );

    if (!result.rowCount) return res.status(404).json({ error: "Reminder not found." });
    res.json({ reminder: toReminder(result.rows[0]) });
  } catch (error) {
    next(error);
  }
});

router.delete("/:id", async (req, res, next) => {
  try {
    const result = await pool.query(
      "DELETE FROM reminders WHERE id = $1 AND user_id = $2 RETURNING id",
      [req.params.id, req.session.userId],
    );
    if (!result.rowCount) return res.status(404).json({ error: "Reminder not found." });
    res.status(204).end();
  } catch (error) {
    next(error);
  }
});

export default router;

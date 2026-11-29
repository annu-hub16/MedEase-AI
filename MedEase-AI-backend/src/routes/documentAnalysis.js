import { Router } from "express";
import { randomUUID } from "node:crypto";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";
import { pool } from "../db.js";
import { loadOwnedDocument } from "../middleware/loadOwnedDocument.js";
import { analyzeStoredDocument } from "../services/geminiDocumentAnalyzer.js";
import { toReminder, toTask } from "../utils/formatters.js";

const router = Router();
const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;
const datePattern = /^\d{4}-\d{2}-\d{2}$/;
const validDateSchema = z.string().regex(datePattern).refine((value) => {
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}, "Date must be a valid calendar date.");

const analysisLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: Number.parseInt(process.env.GEMINI_ANALYSIS_LIMIT_PER_HOUR || "10", 10),
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { error: "You've reached the document-analysis limit. Try again later." },
});

const acceptedSuggestionsSchema = z.object({
  reminders: z.array(z.object({
    name: z.string().trim().min(1).max(120),
    time: z.string().regex(timePattern, "Choose a valid reminder time (HH:mm)."),
    scheduleText: z.string().trim().max(500).optional().default(""),
    evidence: z.string().trim().max(800).optional().default(""),
  }).strict()).max(30).default([]),
  tasks: z.array(z.object({
    title: z.string().trim().min(1).max(160),
    description: z.string().trim().max(2000).optional().default(""),
    dueDate: z.union([validDateSchema, z.null()]).optional().default(null),
    dueTime: z.union([z.string().regex(timePattern), z.null()]).optional().default(null),
    evidence: z.string().trim().max(800).optional().default(""),
  }).strict()).max(30).default([]),
}).strict().refine((value) => value.reminders.length + value.tasks.length > 0, {
  message: "Select at least one reminder or task to save.",
});

router.post("/:id/analyze", analysisLimiter, loadOwnedDocument, async (req, res, next) => {
  try {
    const document = req.ownedDocument;
    const suggestions = await analyzeStoredDocument({
      filePath: document.filePath,
      mimeType: document.mime_type,
      originalName: document.original_name,
    });

    res.json({
      document: { id: document.id, name: document.original_name },
      suggestions,
      requiresConfirmation: true,
    });
  } catch (error) {
    console.error("Document analysis failed:", error.message);
    const status = Number.isInteger(error.status) ? error.status : 502;
    res.status(status).json({
      error: status === 503
        ? error.message
        : "Gemini could not analyze this document. Check the backend logs and try again.",
    });
  }
});

/**
 * Persist only the suggestions explicitly selected/edited by the user.
 * This endpoint intentionally does not accept raw Gemini output automatically.
 */
router.post("/:id/accept-suggestions", loadOwnedDocument, async (req, res, next) => {
  const parsed = acceptedSuggestionsSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: "Review the suggestions and correct the highlighted fields before saving.",
      details: parsed.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      })),
    });
  }

  const client = await pool.connect();
  try {
    const { reminders, tasks } = parsed.data;
    const userId = req.session.userId;
    const documentId = req.ownedDocument.id;
    const savedReminders = [];
    const savedTasks = [];

    await client.query("BEGIN");

    for (const reminder of reminders) {
      const result = await client.query(
        `INSERT INTO public.reminders
           (id, user_id, name, reminder_time, schedule_text, source_excerpt, source_document_id)
         VALUES ($1, $2, $3, $4::time, $5, $6, $7)
         RETURNING id, name, reminder_time, done, completed_at, created_at`,
        [randomUUID(), userId, reminder.name, reminder.time, reminder.scheduleText, reminder.evidence, documentId],
      );
      savedReminders.push(toReminder(result.rows[0]));
    }

    for (const task of tasks) {
      const result = await client.query(
        `INSERT INTO public.tasks
           (id, user_id, title, description, due_date, due_time, source_excerpt, source_document_id)
         VALUES ($1, $2, $3, $4, $5::date, $6::time, $7, $8)
         RETURNING id, title, description, due_date, due_time, done, completed_at,
                   source_excerpt, source_document_id, created_at, updated_at`,
        [randomUUID(), userId, task.title, task.description, task.dueDate, task.dueTime, task.evidence, documentId],
      );
      savedTasks.push(toTask(result.rows[0]));
    }

    await client.query("COMMIT");
    res.status(201).json({
      message: "Selected suggestions saved.",
      reminders: savedReminders,
      tasks: savedTasks,
    });
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    next(error);
  } finally {
    client.release();
  }
});

export default router;

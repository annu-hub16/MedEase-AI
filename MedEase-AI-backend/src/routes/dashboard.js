import { Router } from "express";
import { pool } from "../db.js";
import { toDocument, toReminder } from "../utils/formatters.js";

const router = Router();

router.get("/", async (req, res, next) => {
  try {
    const userId = req.session.userId;
    const [documentsResult, remindersResult, preferencesResult] = await Promise.all([
      pool.query(
        `SELECT id, original_name, storage_name, mime_type, size_bytes, created_at
         FROM documents WHERE user_id = $1 ORDER BY created_at DESC`,
        [userId],
      ),
      pool.query(
        `SELECT id, name, reminder_time, done, completed_at, created_at
         FROM reminders WHERE user_id = $1
         ORDER BY reminder_time ASC, created_at ASC`,
        [userId],
      ),
      pool.query(
        "SELECT language, notifications_enabled FROM preferences WHERE user_id = $1",
        [userId],
      ),
    ]);

    const preference = preferencesResult.rows[0];
    const reminders = remindersResult.rows.map(toReminder);
    res.json({
      documents: documentsResult.rows.map(toDocument),
      reminders,
      preferences: {
        language: preference?.language || "English",
        notificationsEnabled: preference?.notifications_enabled ?? true,
      },
      counts: {
        documents: documentsResult.rowCount,
        reminders: reminders.length,
        completedToday: remindersResult.rows.filter((row) => {
          if (!row.completed_at) return false;
          return new Date(row.completed_at).toDateString() === new Date().toDateString();
        }).length,
      },
    });
  } catch (error) {
    next(error);
  }
});

export default router;

import { Router } from "express";
import { z } from "zod";
import { pool } from "../db.js";
import { validate } from "../utils/validation.js";

const router = Router();
const languages = ["English", "Hindi", "Odia", "Bengali", "Tamil", "Telugu"];

const updateSchema = z.object({
  language: z.enum(languages).optional(),
  notificationsEnabled: z.boolean().optional(),
}).refine((body) => Object.keys(body).length > 0, "Provide at least one preference to update.");

router.get("/", async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT language, notifications_enabled, updated_at
       FROM preferences WHERE user_id = $1`,
      [req.session.userId],
    );
    const row = result.rows[0];
    res.json({
      preferences: {
        language: row?.language || "English",
        notificationsEnabled: row?.notifications_enabled ?? true,
        updatedAt: row?.updated_at ?? null,
      },
    });
  } catch (error) {
    next(error);
  }
});

router.patch("/", validate(updateSchema), async (req, res, next) => {
  try {
    const { language, notificationsEnabled } = req.validatedBody;
    const result = await pool.query(
      `INSERT INTO preferences (user_id, language, notifications_enabled)
       VALUES ($1, COALESCE($2, 'English'), COALESCE($3, TRUE))
       ON CONFLICT (user_id) DO UPDATE SET
         language = COALESCE($2, preferences.language),
         notifications_enabled = COALESCE($3, preferences.notifications_enabled),
         updated_at = NOW()
       RETURNING language, notifications_enabled, updated_at`,
      [req.session.userId, language ?? null, notificationsEnabled ?? null],
    );
    const row = result.rows[0];
    res.json({
      preferences: {
        language: row.language,
        notificationsEnabled: row.notifications_enabled,
        updatedAt: row.updated_at,
      },
    });
  } catch (error) {
    next(error);
  }
});

export default router;

import { Router } from "express";
import bcrypt from "bcryptjs";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { pool } from "../db.js";
import { validate } from "../utils/validation.js";

const router = Router();

const registerSchema = z.object({
  email: z.string().trim().email().max(254).transform((value) => value.toLowerCase()),
  password: z.string().min(10, "Password must contain at least 10 characters.").max(128),
  displayName: z.string().trim().min(1).max(80).optional(),
});

const loginSchema = z.object({
  email: z.string().trim().email().max(254).transform((value) => value.toLowerCase()),
  password: z.string().min(1).max(128),
});

function publicUser(row) {
  return {
    id: row.id,
    email: row.email,
    displayName: row.display_name,
    createdAt: row.created_at,
  };
}

function startSession(req, userId) {
  return new Promise((resolve, reject) => {
    req.session.regenerate((error) => {
      if (error) return reject(error);
      req.session.userId = userId;
      req.session.save((saveError) => saveError ? reject(saveError) : resolve());
    });
  });
}

router.post("/register", validate(registerSchema), async (req, res, next) => {
  const { email, password, displayName } = req.validatedBody;

  try {
    const passwordHash = await bcrypt.hash(password, 12);
    const client = await pool.connect();
    let user;

    try {
      await client.query("BEGIN");
      const result = await client.query(
        `INSERT INTO users (id, email, display_name, password_hash)
         VALUES ($1, $2, $3, $4)
         RETURNING id, email, display_name, created_at`,
        [randomUUID(), email, displayName || "Patient", passwordHash],
      );
      user = result.rows[0];
      await client.query("INSERT INTO preferences (user_id) VALUES ($1)", [user.id]);
      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }

    await startSession(req, user.id);
    res.status(201).json({ user: publicUser(user) });
  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({ error: "An account with this email already exists." });
    }
    next(error);
  }
});

router.post("/login", validate(loginSchema), async (req, res, next) => {
  try {
    const { email, password } = req.validatedBody;
    const result = await pool.query(
      "SELECT id, email, display_name, password_hash, created_at FROM users WHERE email = $1",
      [email],
    );
    const user = result.rows[0];

    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
      return res.status(401).json({ error: "Incorrect email or password." });
    }

    await startSession(req, user.id);
    res.json({ user: publicUser(user) });
  } catch (error) {
    next(error);
  }
});

router.post("/logout", async (req, res, next) => {
  if (!req.session) return res.status(204).end();

  req.session.destroy((error) => {
    if (error) return next(error);
    res.clearCookie(process.env.SESSION_COOKIE_NAME || "medease.sid", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: process.env.SESSION_SAME_SITE || "lax",
      path: "/",
    });
    res.status(204).end();
  });
});

router.get("/me", async (req, res, next) => {
  if (!req.session?.userId) {
    return res.status(401).json({ error: "Not authenticated." });
  }

  try {
    const result = await pool.query(
      "SELECT id, email, display_name, created_at FROM users WHERE id = $1",
      [req.session.userId],
    );
    if (!result.rowCount) return res.status(401).json({ error: "Account no longer exists." });
    res.json({ user: publicUser(result.rows[0]) });
  } catch (error) {
    next(error);
  }
});

export default router;

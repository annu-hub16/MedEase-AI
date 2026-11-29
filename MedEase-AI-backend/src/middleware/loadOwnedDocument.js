import { access } from "node:fs/promises";
import path from "node:path";
import { pool } from "../db.js";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const allowedMimeTypes = new Set(["application/pdf", "image/jpeg", "image/png"]);

/** Load a document only when it belongs to the currently authenticated user. */
export async function loadOwnedDocument(req, res, next) {
  try {
    if (!UUID_PATTERN.test(req.params.id || "")) {
      return res.status(404).json({ error: "Document not found." });
    }

    const result = await pool.query(
      `SELECT id, user_id, original_name, storage_name, mime_type, size_bytes
       FROM public.documents
       WHERE id = $1 AND user_id = $2`,
      [req.params.id, req.session.userId],
    );

    if (!result.rowCount) {
      return res.status(404).json({ error: "Document not found." });
    }

    const document = result.rows[0];
    if (!allowedMimeTypes.has(document.mime_type)) {
      return res.status(415).json({ error: "This document type cannot be analyzed." });
    }

    const uploadDirectory = path.resolve(process.cwd(), process.env.UPLOAD_DIR || "./storage/uploads");
    const filePath = path.join(uploadDirectory, path.basename(document.storage_name));

    try {
      await access(filePath);
    } catch {
      return res.status(410).json({ error: "The stored document file is unavailable. Upload it again." });
    }

    req.ownedDocument = { ...document, filePath };
    next();
  } catch (error) {
    next(error);
  }
}

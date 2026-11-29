import { Router } from "express";
import multer from "multer";
import { randomUUID } from "node:crypto";
import { mkdir, rename, unlink } from "node:fs/promises";
import path from "node:path";
import { fileTypeFromFile } from "file-type";
import { pool } from "../db.js";
import { toDocument } from "../utils/formatters.js";

const router = Router();
const uploadDirectory = path.resolve(process.cwd(), process.env.UPLOAD_DIR || "./storage/uploads");
const maxUploadMb = Number.parseInt(process.env.MAX_UPLOAD_MB || "10", 10);
const maxUploadBytes = (Number.isFinite(maxUploadMb) && maxUploadMb > 0 ? maxUploadMb : 10) * 1024 * 1024;
const allowedMimeTypes = new Set(["application/pdf", "image/jpeg", "image/png"]);

await mkdir(uploadDirectory, { recursive: true });

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, callback) => callback(null, uploadDirectory),
    filename: (_req, _file, callback) => callback(null, `${randomUUID()}.tmp`),
  }),
  limits: { fileSize: maxUploadBytes, files: 1 },
  fileFilter: (_req, file, callback) => {
    const acceptableClaim = allowedMimeTypes.has(file.mimetype);
    callback(acceptableClaim ? null : new Error("Only PDF, JPG, JPEG and PNG documents are accepted."), acceptableClaim);
  },
});

async function removeFile(filePath) {
  if (!filePath) return;
  try { await unlink(filePath); } catch (error) {
    if (error.code !== "ENOENT") console.error("Unable to remove uploaded file:", error);
  }
}

router.get("/", async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT id, original_name, storage_name, mime_type, size_bytes, created_at
       FROM documents WHERE user_id = $1 ORDER BY created_at DESC`,
      [req.session.userId],
    );
    res.json({ documents: result.rows.map(toDocument) });
  } catch (error) {
    next(error);
  }
});

router.post("/", (req, res, next) => {
  upload.single("file")(req, res, (error) => {
    if (error) {
      if (error instanceof multer.MulterError && error.code === "LIMIT_FILE_SIZE") {
        return res.status(413).json({ error: `File is too large. Maximum size is ${maxUploadMb} MB.` });
      }
      return res.status(400).json({ error: error.message || "File upload failed." });
    }
    next();
  });
}, async (req, res, next) => {
  if (!req.file) return res.status(400).json({ error: "Choose a file to upload." });

  let storedPath;
  try {
    // Do not trust the browser-supplied MIME type or filename.
    const detected = await fileTypeFromFile(req.file.path);
    if (!detected || !allowedMimeTypes.has(detected.mime)) {
      await removeFile(req.file.path);
      return res.status(400).json({ error: "The file content is not a supported PDF or image." });
    }

    const storageName = `${path.basename(req.file.filename, ".tmp")}.${detected.ext}`;
    storedPath = path.join(uploadDirectory, storageName);
    await rename(req.file.path, storedPath);

    const result = await pool.query(
      `INSERT INTO documents (id, user_id, original_name, storage_name, mime_type, size_bytes)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, original_name, storage_name, mime_type, size_bytes, created_at`,
      [randomUUID(), req.session.userId, path.basename(req.file.originalname).slice(0, 255), storageName, detected.mime, req.file.size],
    );

    res.status(201).json({ document: toDocument(result.rows[0]) });
  } catch (error) {
    await removeFile(storedPath || req.file.path);
    next(error);
  }
});

router.get("/:id/download", async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT original_name, storage_name, mime_type
       FROM documents WHERE id = $1 AND user_id = $2`,
      [req.params.id, req.session.userId],
    );
    if (!result.rowCount) return res.status(404).json({ error: "Document not found." });

    const document = result.rows[0];
    const filePath = path.join(uploadDirectory, path.basename(document.storage_name));
    res.type(document.mime_type);
    res.download(filePath, document.original_name, (error) => {
      if (error && !res.headersSent) next(error);
    });
  } catch (error) {
    next(error);
  }
});

router.delete("/:id", async (req, res, next) => {
  try {
    const result = await pool.query(
      `DELETE FROM documents WHERE id = $1 AND user_id = $2
       RETURNING storage_name`,
      [req.params.id, req.session.userId],
    );
    if (!result.rowCount) return res.status(404).json({ error: "Document not found." });

    await removeFile(path.join(uploadDirectory, path.basename(result.rows[0].storage_name)));
    res.status(204).end();
  } catch (error) {
    next(error);
  }
});

export default router;

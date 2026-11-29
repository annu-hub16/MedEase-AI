export function formatTime(timeValue) {
  const value = String(timeValue).slice(0, 5);
  const [hours, minutes] = value.split(":").map(Number);
  const suffix = hours >= 12 ? "PM" : "AM";
  const hour12 = hours % 12 || 12;
  return `${hour12}:${String(minutes).padStart(2, "0")} ${suffix}`;
}

export function formatDate(dateValue) {
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(dateValue));
}

export function toReminder(row) {
  const time24 = String(row.reminder_time).slice(0, 5);
  return {
    id: row.id,
    name: row.name,
    time: formatTime(time24),
    time24,
    done: row.done,
    createdAt: row.created_at,
    completedAt: row.completed_at,
  };
}

export function toDocument(row) {
  return {
    id: row.id,
    name: row.original_name,
    date: formatDate(row.created_at),
    type: row.mime_type,
    sizeBytes: Number(row.size_bytes),
    uploadedAt: row.created_at,
  };
}

export function toTask(row) {
  return {
    id: row.id,
    title: row.title,
    description: row.description || "",
    dueDate: row.due_date ? String(row.due_date).slice(0, 10) : null,
    dueTime: row.due_time ? String(row.due_time).slice(0, 5) : null,
    done: row.done,
    completedAt: row.completed_at,
    sourceExcerpt: row.source_excerpt || "",
    sourceDocumentId: row.source_document_id || null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

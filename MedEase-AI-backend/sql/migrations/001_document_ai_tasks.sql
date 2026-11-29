-- Run once in Supabase SQL Editor for an existing MedEase database.
-- All statements are safe to re-run.

ALTER TABLE public.reminders
    ADD COLUMN IF NOT EXISTS schedule_text TEXT,
    ADD COLUMN IF NOT EXISTS source_excerpt TEXT,
    ADD COLUMN IF NOT EXISTS source_document_id UUID
        REFERENCES public.documents(id) ON DELETE SET NULL;

CREATE TABLE IF NOT EXISTS public.tasks (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    title VARCHAR(160) NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    due_date DATE,
    due_time TIME WITHOUT TIME ZONE,
    done BOOLEAN NOT NULL DEFAULT FALSE,
    completed_at TIMESTAMPTZ,
    source_excerpt TEXT,
    source_document_id UUID REFERENCES public.documents(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS tasks_user_due_idx
    ON public.tasks(user_id, done, due_date, due_time);

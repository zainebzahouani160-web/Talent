-- Add soft delete columns to candidates and jobs tables
ALTER TABLE public.candidates 
ADD COLUMN deleted_at TIMESTAMP WITH TIME ZONE DEFAULT NULL;

ALTER TABLE public.jobs 
ADD COLUMN deleted_at TIMESTAMP WITH TIME ZONE DEFAULT NULL;

-- Create indexes for better performance on soft delete queries
CREATE INDEX idx_candidates_deleted_at ON public.candidates(deleted_at);
CREATE INDEX idx_jobs_deleted_at ON public.jobs(deleted_at);

-- Add comments explaining the soft delete system
COMMENT ON COLUMN public.candidates.deleted_at IS 'Timestamp when the candidate was moved to trash. NULL means not deleted.';
COMMENT ON COLUMN public.jobs.deleted_at IS 'Timestamp when the job was moved to trash. NULL means not deleted.';
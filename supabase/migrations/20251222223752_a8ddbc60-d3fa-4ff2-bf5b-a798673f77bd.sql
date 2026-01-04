-- Create scorecard history table
CREATE TABLE public.scorecard_history (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  scorecard_id UUID NOT NULL REFERENCES public.scorecards(id) ON DELETE CASCADE,
  candidate_id UUID NOT NULL REFERENCES public.candidates(id) ON DELETE CASCADE,
  action TEXT NOT NULL, -- 'created', 'updated'
  old_technical_score INTEGER,
  new_technical_score INTEGER,
  old_culture_fit_score INTEGER,
  new_culture_fit_score INTEGER,
  old_motivation_score INTEGER,
  new_motivation_score INTEGER,
  old_average_score NUMERIC,
  new_average_score NUMERIC,
  old_comment TEXT,
  new_comment TEXT,
  changed_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.scorecard_history ENABLE ROW LEVEL SECURITY;

-- RLS policies
CREATE POLICY "Authenticated users can view scorecard history"
ON public.scorecard_history
FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Authenticated users can insert scorecard history"
ON public.scorecard_history
FOR INSERT
TO authenticated
WITH CHECK (true);

-- Create function to log scorecard changes
CREATE OR REPLACE FUNCTION public.log_scorecard_changes()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.scorecard_history (
      scorecard_id,
      candidate_id,
      action,
      new_technical_score,
      new_culture_fit_score,
      new_motivation_score,
      new_average_score,
      new_comment,
      changed_by
    ) VALUES (
      NEW.id,
      NEW.candidate_id,
      'created',
      NEW.technical_score,
      NEW.culture_fit_score,
      NEW.motivation_score,
      NEW.average_score,
      NEW.comment,
      auth.uid()
    );
    RETURN NEW;
  ELSIF TG_OP = 'UPDATE' THEN
    -- Only log if there are actual changes
    IF OLD.technical_score IS DISTINCT FROM NEW.technical_score
       OR OLD.culture_fit_score IS DISTINCT FROM NEW.culture_fit_score
       OR OLD.motivation_score IS DISTINCT FROM NEW.motivation_score
       OR OLD.comment IS DISTINCT FROM NEW.comment THEN
      INSERT INTO public.scorecard_history (
        scorecard_id,
        candidate_id,
        action,
        old_technical_score,
        new_technical_score,
        old_culture_fit_score,
        new_culture_fit_score,
        old_motivation_score,
        new_motivation_score,
        old_average_score,
        new_average_score,
        old_comment,
        new_comment,
        changed_by
      ) VALUES (
        NEW.id,
        NEW.candidate_id,
        'updated',
        OLD.technical_score,
        NEW.technical_score,
        OLD.culture_fit_score,
        NEW.culture_fit_score,
        OLD.motivation_score,
        NEW.motivation_score,
        OLD.average_score,
        NEW.average_score,
        OLD.comment,
        NEW.comment,
        auth.uid()
      );
    END IF;
    RETURN NEW;
  END IF;
  RETURN NULL;
END;
$$;

-- Create trigger
CREATE TRIGGER on_scorecard_change
AFTER INSERT OR UPDATE ON public.scorecards
FOR EACH ROW
EXECUTE FUNCTION public.log_scorecard_changes();
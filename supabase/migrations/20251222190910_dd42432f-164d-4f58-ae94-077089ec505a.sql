-- Table des offres d'emploi
CREATE TABLE public.jobs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  department TEXT NOT NULL,
  location TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active',
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Table des candidats
CREATE TABLE public.candidates (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  job_id UUID REFERENCES public.jobs(id) ON DELETE CASCADE NOT NULL,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  linkedin_url TEXT,
  source TEXT NOT NULL DEFAULT 'Direct',
  stage TEXT NOT NULL DEFAULT 'À trier',
  matching_score INTEGER DEFAULT 0,
  cv_url TEXT,
  cv_analysis TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Table des scorecards (évaluations)
CREATE TABLE public.scorecards (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  candidate_id UUID REFERENCES public.candidates(id) ON DELETE CASCADE NOT NULL,
  technical_score INTEGER CHECK (technical_score >= 1 AND technical_score <= 5),
  culture_fit_score INTEGER CHECK (culture_fit_score >= 1 AND culture_fit_score <= 5),
  motivation_score INTEGER CHECK (motivation_score >= 1 AND motivation_score <= 5),
  average_score NUMERIC(3,2) GENERATED ALWAYS AS (
    (COALESCE(technical_score, 0) + COALESCE(culture_fit_score, 0) + COALESCE(motivation_score, 0))::NUMERIC / 3
  ) STORED,
  comment TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Table historique des activités
CREATE TABLE public.activity_logs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  candidate_id UUID REFERENCES public.candidates(id) ON DELETE CASCADE NOT NULL,
  action TEXT NOT NULL,
  details TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS (pas de restriction pour le moment car pas d'auth)
ALTER TABLE public.jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.candidates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scorecards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;

-- Policies publiques temporaires (à sécuriser avec auth plus tard)
CREATE POLICY "Allow all access to jobs" ON public.jobs FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all access to candidates" ON public.candidates FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all access to scorecards" ON public.scorecards FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all access to activity_logs" ON public.activity_logs FOR ALL USING (true) WITH CHECK (true);

-- Trigger pour updated_at
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_jobs_updated_at BEFORE UPDATE ON public.jobs FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_candidates_updated_at BEFORE UPDATE ON public.candidates FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_scorecards_updated_at BEFORE UPDATE ON public.scorecards FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Insérer des données de test
INSERT INTO public.jobs (id, title, department, location, status) VALUES
  ('11111111-1111-1111-1111-111111111111', 'Développeur Fullstack Senior', 'Tech', 'Paris', 'active'),
  ('22222222-2222-2222-2222-222222222222', 'Product Manager', 'Produit', 'Lyon', 'active'),
  ('33333333-3333-3333-3333-333333333333', 'UX Designer', 'Design', 'Remote', 'active'),
  ('44444444-4444-4444-4444-444444444444', 'Data Analyst', 'Data', 'Paris', 'paused');

INSERT INTO public.candidates (job_id, first_name, last_name, email, phone, linkedin_url, source, stage, matching_score) VALUES
  ('11111111-1111-1111-1111-111111111111', 'Marie', 'Dupont', 'marie.dupont@email.com', '+33 6 12 34 56 78', 'https://linkedin.com/in/mariedupont', 'LinkedIn', 'Entretien RH', 92),
  ('11111111-1111-1111-1111-111111111111', 'Thomas', 'Martin', 'thomas.martin@email.com', '+33 6 98 76 54 32', 'https://linkedin.com/in/thomasmartin', 'Direct', 'À trier', 78),
  ('11111111-1111-1111-1111-111111111111', 'Sophie', 'Bernard', 'sophie.bernard@email.com', '+33 6 11 22 33 44', 'https://linkedin.com/in/sophiebernard', 'Indeed', 'Test Technique', 85),
  ('11111111-1111-1111-1111-111111111111', 'Lucas', 'Petit', 'lucas.petit@email.com', '+33 6 55 66 77 88', NULL, 'Cooptation', 'À trier', 45),
  ('11111111-1111-1111-1111-111111111111', 'Emma', 'Leroy', 'emma.leroy@email.com', '+33 6 99 88 77 66', 'https://linkedin.com/in/emmaleroy', 'LinkedIn', 'Entretien Manager', 88),
  ('22222222-2222-2222-2222-222222222222', 'Antoine', 'Moreau', 'antoine.moreau@email.com', '+33 6 44 55 66 77', 'https://linkedin.com/in/antoinemoreau', 'Direct', 'À trier', 72),
  ('33333333-3333-3333-3333-333333333333', 'Julie', 'Roux', 'julie.roux@email.com', '+33 6 33 22 11 00', NULL, 'Indeed', 'Entretien RH', 68);
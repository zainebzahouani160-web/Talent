import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, 
  Mail, 
  Phone, 
  Linkedin, 
  FileText, 
  Star, 
  User,
  Sparkles,
  Sprout,
  Code2,
  Heart,
  Loader2,
  CheckCircle,
  AlertTriangle,
  Calendar,
  Briefcase,
  Save,
  Send,
  Info
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import { Header } from '@/components/layout/Header';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { useCandidateWithJob } from '@/hooks/useCandidate';
import { useScorecard, useSaveScorecard } from '@/hooks/useScorecard';
import { useAnalyzeCandidate, parseCandidateAnalysis } from '@/hooks/useCandidates';
import { toast } from 'sonner';
import { markCandidateAsEvaluated } from '@/hooks/useEvaluatedCandidates';
import { CVDownloadCard } from '@/components/candidates/CVDownloadCard';
import { ScorecardHistory } from '@/components/candidates/ScorecardHistory';
import { AntiBiasRejectDialog } from '@/components/candidates/AntiBiasRejectDialog';
import { supabase } from '@/integrations/supabase/client';

const stageConfig: Record<string, { label: string; color: string; step: number }> = {
  'À trier': { label: 'À trier', color: 'bg-muted text-muted-foreground', step: 1 },
  'Entretien RH': { label: 'Entretien RH', color: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300', step: 2 },
  'Test Technique': { label: 'Test Technique', color: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300', step: 3 },
  'Entretien Manager': { label: 'Entretien Manager', color: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300', step: 4 },
  'Offre faite': { label: 'Offre faite', color: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300', step: 5 },
  'Recruté': { label: 'Recruté', color: 'bg-success text-success-foreground', step: 6 },
};

const allStages = ['À trier', 'Entretien RH', 'Test Technique', 'Entretien Manager', 'Offre faite', 'Recruté'];

function StarRating({ 
  value, 
  onChange, 
  readonly = false,
  size = 'md'
}: { 
  value: number; 
  onChange?: (v: number) => void; 
  readonly?: boolean;
  size?: 'sm' | 'md' | 'lg';
}) {
  const sizeClasses = {
    sm: 'h-4 w-4',
    md: 'h-6 w-6',
    lg: 'h-8 w-8',
  };

  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          disabled={readonly}
          className={`transition-all duration-200 ${readonly ? 'cursor-default' : 'cursor-pointer hover:scale-125'}`}
          onClick={() => onChange?.(star)}
        >
          <Star 
            className={`${sizeClasses[size]} transition-colors ${
              star <= value 
                ? 'fill-warning text-warning drop-shadow-sm' 
                : 'text-border hover:text-warning/50'
            }`} 
          />
        </button>
      ))}
    </div>
  );
}

function Timeline({ currentStage }: { currentStage: string }) {
  const currentStep = stageConfig[currentStage]?.step || 1;

  return (
    <div className="relative">
      {allStages.map((stage, index) => {
        const step = index + 1;
        const isCompleted = step < currentStep;
        const isCurrent = step === currentStep;
        const isPending = step > currentStep;

        return (
          <div key={stage} className="flex items-start gap-4 pb-6 last:pb-0">
            {/* Line */}
            <div className="relative flex flex-col items-center">
              <div className={`w-4 h-4 rounded-full border-2 z-10 transition-all ${
                isCompleted 
                  ? 'bg-success border-success' 
                  : isCurrent 
                    ? 'bg-primary border-primary ring-4 ring-primary/20' 
                    : 'bg-background border-border'
              }`}>
                {isCompleted && (
                  <CheckCircle className="h-3 w-3 text-success-foreground absolute top-0.5 left-0.5" />
                )}
              </div>
              {index < allStages.length - 1 && (
                <div className={`w-0.5 h-8 ${
                  isCompleted ? 'bg-success' : 'bg-border'
                }`} />
              )}
            </div>
            
            {/* Content */}
            <div className={`flex-1 ${isPending ? 'opacity-50' : ''}`}>
              <p className={`text-sm font-medium ${isCurrent ? 'text-primary' : 'text-foreground'}`}>
                {stageConfig[stage]?.label || stage}
              </p>
              {isCurrent && (
                <p className="text-xs text-muted-foreground mt-0.5">Étape actuelle</p>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default function CandidateDetail() {
  const { candidateId } = useParams();
  const navigate = useNavigate();
  
  const { data, isLoading, error } = useCandidateWithJob(candidateId);
  const { data: existingScorecard } = useScorecard(candidateId);
  const saveScorecard = useSaveScorecard();
  const analyzeCandidate = useAnalyzeCandidate();

  const [scorecard, setScorecard] = useState({
    techSkills: 0,
    cultureFit: 0,
    softSkills: 0,
    feedback: '',
  });
  const [isSaving, setIsSaving] = useState(false);
  const [isGeneratingFeedback, setIsGeneratingFeedback] = useState(false);
  const [isSendingEmail, setIsSendingEmail] = useState(false);

  // Sync with existing scorecard
  useEffect(() => {
    if (existingScorecard) {
      setScorecard({
        techSkills: existingScorecard.technical_score || 0,
        cultureFit: existingScorecard.culture_fit_score || 0,
        softSkills: existingScorecard.motivation_score || 0,
        feedback: existingScorecard.comment || '',
      });
    }
  }, [existingScorecard]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="flex items-center justify-center h-[calc(100vh-4rem)]">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="flex flex-col items-center justify-center h-[calc(100vh-4rem)] gap-4">
          <p className="text-destructive">Candidat introuvable</p>
          <Button variant="outline" onClick={() => navigate(-1)}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Retour
          </Button>
        </div>
      </div>
    );
  }

  const { candidate, job } = data;
  const analysis = parseCandidateAnalysis(candidate.cv_analysis);
  const stageInfo = stageConfig[candidate.stage] || stageConfig['À trier'];

  const average = scorecard.techSkills && scorecard.cultureFit && scorecard.softSkills
    ? ((scorecard.techSkills + scorecard.cultureFit + scorecard.softSkills) / 3).toFixed(1)
    : null;

  const handleScoreChange = (field: keyof typeof scorecard, value: number | string) => {
    setScorecard(prev => ({ ...prev, [field]: value }));
  };

  const handleSaveScorecard = async () => {
    if (!data) return;
    
    setIsSaving(true);
    
    try {
      await saveScorecard.mutateAsync({
        candidateId: candidate.id,
        technicalScore: scorecard.techSkills || null,
        cultureFitScore: scorecard.cultureFit || null,
        motivationScore: scorecard.softSkills || null,
        comment: scorecard.feedback || null,
      });
      
      // Mark candidate as evaluated in localStorage
      markCandidateAsEvaluated(candidate.id);
    } catch (error) {
      console.error('Error saving scorecard:', error);
    } finally {
      setIsSaving(false);
    }
  };

  const handleAnalyze = () => {
    analyzeCandidate.mutate({
      candidateId: candidate.id,
      jobTitle: job.title,
      jobDescription: job.description || undefined,
    });
  };

  const handleGenerateFeedback = async () => {
    if (!data) return;
    
    setIsGeneratingFeedback(true);
    try {
      const { data: feedbackData, error } = await supabase.functions.invoke('generate-feedback', {
        body: {
          candidateName: `${candidate.first_name} ${candidate.last_name}`,
          jobTitle: job.title,
          scores: {
            technical: scorecard.techSkills,
            cultureFit: scorecard.cultureFit,
            softSkills: scorecard.softSkills,
          },
          existingNotes: scorecard.feedback,
        },
      });

      if (error) {
        if (error.message?.includes('429')) {
          toast.error('Trop de requêtes, réessayez plus tard');
        } else if (error.message?.includes('402')) {
          toast.error('Crédits IA insuffisants');
        } else {
          toast.error('Erreur lors de la génération du feedback');
        }
        return;
      }

      if (feedbackData?.feedback) {
        setScorecard(prev => ({ ...prev, feedback: feedbackData.feedback }));
        toast.success('Feedback constructif généré avec succès !');
      }
    } catch (error) {
      console.error('Error generating feedback:', error);
      toast.error('Erreur lors de la génération du feedback');
    } finally {
      setIsGeneratingFeedback(false);
    }
  };

  const handleSendFeedbackEmail = async () => {
    if (!data || !scorecard.feedback.trim()) {
      toast.error('Veuillez d\'abord rédiger un feedback');
      return;
    }

    setIsSendingEmail(true);
    try {
      const { data: emailData, error } = await supabase.functions.invoke('send-feedback-email', {
        body: {
          candidateEmail: candidate.email,
          candidateName: `${candidate.first_name} ${candidate.last_name}`,
          jobTitle: job.title,
          feedback: scorecard.feedback,
        },
      });

      if (error) {
        console.error('Email error:', error);
        toast.error('Erreur lors de l\'envoi de l\'email');
        return;
      }

      if (emailData?.success) {
        toast.success(`Email envoyé à ${candidate.email}`);
      } else {
        toast.error(emailData?.error || 'Erreur lors de l\'envoi');
      }
    } catch (error) {
      console.error('Error sending email:', error);
      toast.error('Erreur lors de l\'envoi de l\'email');
    } finally {
      setIsSendingEmail(false);
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-success';
    if (score >= 50) return 'text-warning';
    return 'text-destructive';
  };

  const initials = `${candidate.first_name[0]}${candidate.last_name[0]}`.toUpperCase();

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <main className="container mx-auto px-6 py-8 max-w-7xl animate-fade-in">
        {/* Back Button */}
        <Button 
          variant="ghost" 
          onClick={() => navigate(-1)}
          className="mb-6 gap-2 text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Retour
        </Button>

        <div className="grid lg:grid-cols-5 gap-8">
          {/* Left Column - Profile */}
          <div className="lg:col-span-2 space-y-6">
            {/* Profile Card */}
            <Card className="overflow-hidden">
              <div className="bg-gradient-to-br from-primary/10 via-primary/5 to-transparent p-8 pb-4">
                <div className="flex flex-col items-center text-center">
                  <Avatar className="h-28 w-28 border-4 border-background shadow-xl">
                    <AvatarFallback className="text-3xl font-bold bg-primary text-primary-foreground">
                      {initials}
                    </AvatarFallback>
                  </Avatar>
                  <h1 className="mt-4 text-2xl font-bold text-foreground">
                    {candidate.first_name} {candidate.last_name}
                  </h1>
                  <Badge className={`mt-2 ${stageInfo.color}`}>
                    {stageInfo.label}
                  </Badge>
                </div>
              </div>
              
              <CardContent className="pt-4 space-y-4">
                {/* Job Info */}
                <div className="flex items-center gap-3 text-sm">
                  <Briefcase className="h-4 w-4 text-muted-foreground shrink-0" />
                  <span className="text-muted-foreground">Candidat pour</span>
                  <span className="font-medium truncate">{job.title}</span>
                </div>

                <Separator />
                
                {/* Contact Info */}
                <div className="space-y-3">
                  <a 
                    href={`mailto:${candidate.email}`}
                    className="flex items-center gap-3 text-sm hover:text-primary transition-colors"
                  >
                    <Mail className="h-4 w-4 text-muted-foreground shrink-0" />
                    <span className="truncate">{candidate.email}</span>
                  </a>
                  
                  {candidate.phone && (
                    <a 
                      href={`tel:${candidate.phone}`}
                      className="flex items-center gap-3 text-sm hover:text-primary transition-colors"
                    >
                      <Phone className="h-4 w-4 text-muted-foreground shrink-0" />
                      <span>{candidate.phone}</span>
                    </a>
                  )}
                  
                  {candidate.linkedin_url && (
                    <a 
                      href={candidate.linkedin_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-3 text-sm text-blue-600 hover:underline"
                    >
                      <Linkedin className="h-4 w-4 shrink-0" />
                      <span>Voir le profil LinkedIn</span>
                    </a>
                  )}

                  <div className="flex items-center gap-3 text-sm text-muted-foreground">
                    <Calendar className="h-4 w-4 shrink-0" />
                    <span>Candidature le {new Date(candidate.created_at).toLocaleDateString('fr-FR', {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric'
                    })}</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Timeline */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base font-semibold flex items-center gap-2">
                  <User className="h-4 w-4 text-primary" />
                  Parcours candidat
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Timeline currentStage={candidate.stage} />
              </CardContent>
            </Card>

            {/* CV Summary */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base font-semibold flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-primary" />
                    Résumé IA
                  </CardTitle>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={handleAnalyze}
                    disabled={analyzeCandidate.isPending}
                    className="gap-2"
                  >
                    {analyzeCandidate.isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Sparkles className="h-4 w-4" />
                    )}
                    {analysis ? 'Ré-analyser' : 'Analyser'}
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {analysis ? (
                  <div className="space-y-4">
                    {/* Matching Score */}
                    <div className={`flex items-center gap-4 p-4 rounded-xl ${
                      analysis.matchingScore >= 80 ? 'bg-success/10' : 
                      analysis.matchingScore >= 50 ? 'bg-warning/10' : 'bg-destructive/10'
                    }`}>
                      <div className={`text-4xl font-bold ${getScoreColor(analysis.matchingScore)}`}>
                        {Math.round(analysis.matchingScore)}%
                      </div>
                      <div className="flex-1">
                        <p className="font-medium text-sm">Score de matching</p>
                        <p className="text-xs text-muted-foreground line-clamp-2">{analysis.summary}</p>
                      </div>
                    </div>

                    {/* Strengths & Concerns */}
                    <div className="grid gap-4">
                      <div className="space-y-2">
                        <h4 className="text-sm font-medium flex items-center gap-2 text-success">
                          <CheckCircle className="h-4 w-4" />
                          Points forts
                        </h4>
                        <ul className="space-y-1">
                          {analysis.strengths.slice(0, 3).map((strength, i) => (
                            <li key={i} className="text-sm text-muted-foreground flex items-start gap-2">
                              <span className="text-success mt-0.5">•</span>
                              <span className="line-clamp-1">{strength}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="space-y-2">
                        <h4 className="text-sm font-medium flex items-center gap-2 text-warning">
                          <AlertTriangle className="h-4 w-4" />
                          À vérifier
                        </h4>
                        <ul className="space-y-1">
                          {analysis.concerns.slice(0, 3).map((concern, i) => (
                            <li key={i} className="text-sm text-muted-foreground flex items-start gap-2">
                              <span className="text-warning mt-0.5">•</span>
                              <span className="line-clamp-1">{concern}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center py-8 rounded-xl border border-dashed border-border bg-muted/30">
                    <Sparkles className="h-10 w-10 text-muted-foreground/50 mb-3" />
                    <p className="text-sm text-muted-foreground text-center">
                      Cliquez sur "Analyser" pour obtenir<br />un résumé IA du profil
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* CV Link */}
            {candidate.cv_url && (
              <CVDownloadCard 
                cvPath={candidate.cv_url} 
                candidateFirstName={candidate.first_name}
                candidateLastName={candidate.last_name}
              />
            )}
          </div>

          {/* Right Column - Scorecard */}
          <div className="lg:col-span-3">
            <Card className="sticky top-24">
              <CardHeader className="border-b bg-card">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-xl font-bold flex items-center gap-3">
                    <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center">
                      <Star className="h-5 w-5 text-primary" />
                    </div>
                    Scorecard d'évaluation
                  </CardTitle>
                  {average && (
                    <div className="flex items-center gap-2 rounded-full bg-primary/10 px-4 py-2">
                      <Star className="h-5 w-5 fill-primary text-primary" />
                      <span className="text-xl font-bold text-primary">{average}</span>
                      <span className="text-sm text-muted-foreground">/ 5</span>
                    </div>
                  )}
                </div>
              </CardHeader>
              <CardContent className="p-8 space-y-8">
                {/* Scoring Criteria */}
                <div className="space-y-4">
                  {/* Tech Skills */}
                  <div className="p-4 rounded-lg border border-border bg-background">
                    <div className="flex items-center justify-between">
                      <div className="space-y-1">
                        <h3 className="font-medium text-foreground flex items-center gap-2">
                          <Code2 className="h-4 w-4 text-primary" />
                          Compétences Techniques
                        </h3>
                        <p className="text-sm text-muted-foreground">Maîtrise des technologies requises</p>
                      </div>
                      <StarRating 
                        value={scorecard.techSkills} 
                        onChange={(v) => handleScoreChange('techSkills', v)}
                        size="lg"
                      />
                    </div>
                  </div>

                  {/* Visual Separation */}
                  <div className="py-2">
                    <div className="flex items-center gap-3">
                      <Separator className="flex-1" />
                      <span className="text-xs text-muted-foreground font-medium uppercase tracking-wider">
                        Évaluez chaque dimension indépendamment
                      </span>
                      <Separator className="flex-1" />
                    </div>
                  </div>

                  {/* Culture Add */}
                  <div className="p-4 rounded-lg border border-border bg-background">
                    <div className="flex items-center justify-between">
                      <div className="space-y-1">
                        <h3 className="font-medium text-foreground flex items-center gap-2">
                          <Sprout className="h-4 w-4 text-success" />
                          Culture Add (+)
                        </h3>
                        <p className="text-sm text-muted-foreground">Capacité à enrichir l'équipe, pas juste à s'y fondre.</p>
                      </div>
                      <StarRating 
                        value={scorecard.cultureFit} 
                        onChange={(v) => handleScoreChange('cultureFit', v)}
                        size="lg"
                      />
                    </div>
                  </div>

                  {/* Soft Skills */}
                  <div className="p-4 rounded-lg border border-border bg-background">
                    <div className="flex items-center justify-between">
                      <div className="space-y-1">
                        <h3 className="font-medium text-foreground flex items-center gap-2">
                          <Heart className="h-4 w-4 text-pink-500" />
                          Soft Skills
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Info className="h-4 w-4 text-muted-foreground cursor-help hover:text-foreground transition-colors" />
                              </TooltipTrigger>
                              <TooltipContent side="top" className="max-w-xs text-sm">
                                <p className="font-medium text-warning mb-1">⚠️ Effet de Halo</p>
                                <p>Ne laissez pas une bonne impression générale masquer les lacunes spécifiques.</p>
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        </h3>
                        <p className="text-sm text-muted-foreground">Communication, leadership, adaptabilité</p>
                      </div>
                      <StarRating 
                        value={scorecard.softSkills} 
                        onChange={(v) => handleScoreChange('softSkills', v)}
                        size="lg"
                      />
                    </div>
                  </div>
                </div>

                <Separator />

                {/* Feedback */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="text-sm font-medium text-foreground">
                      Feedback et commentaires
                    </label>
                    <Button
                      variant="outline"
                      size="sm"
                      className="gap-2 text-primary border-primary/30 hover:bg-primary/10"
                      onClick={handleGenerateFeedback}
                      disabled={isGeneratingFeedback}
                    >
                      {isGeneratingFeedback ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Sparkles className="h-4 w-4" />
                      )}
                      Générer Feedback Constructif
                    </Button>
                  </div>
                  <Textarea
                    placeholder="Ajoutez vos observations, notes d'entretien, points à approfondir..."
                    value={scorecard.feedback}
                    onChange={(e) => handleScoreChange('feedback', e.target.value)}
                    className="min-h-[160px] resize-none text-base leading-relaxed"
                  />
                  
                  {/* Send Email Button */}
                  {scorecard.feedback.trim() && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="gap-2 mt-2"
                      onClick={handleSendFeedbackEmail}
                      disabled={isSendingEmail}
                    >
                      {isSendingEmail ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Send className="h-4 w-4" />
                      )}
                      Envoyer par email au candidat
                    </Button>
                  )}
                </div>

                {/* Save Button */}
                <Button 
                  onClick={handleSaveScorecard} 
                  className="w-full h-12 text-base font-semibold gap-2"
                  disabled={isSaving || saveScorecard.isPending}
                >
                  {(isSaving || saveScorecard.isPending) ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    <Save className="h-5 w-5" />
                  )}
                  {isSaving ? 'Enregistrement...' : 'Enregistrer l\'évaluation'}
                </Button>

                {/* Scorecard History */}
                <div className="pt-4 border-t border-border">
                  <ScorecardHistory candidateId={candidate.id} />
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}

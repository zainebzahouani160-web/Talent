import { useState } from 'react';
import { Mail, Phone, Linkedin, FileText, Star, Clock, User, Sparkles, Loader2, CheckCircle, AlertTriangle, Sprout, Code2, Heart, Info } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { type Candidate, useAnalyzeCandidate, parseCandidateAnalysis } from '@/hooks/useCandidates';
import { AntiBiasRejectDialog } from '@/components/candidates/AntiBiasRejectDialog';

interface CandidateModalProps {
  candidate: Candidate | null;
  jobTitle: string;
  jobDescription: string | null;
  onClose: () => void;
  onUpdate: (candidateId: string, updates: Partial<Candidate>) => void;
}

const stageLabels: Record<string, string> = {
  'À trier': 'À trier',
  'Entretien RH': 'Entretien RH',
  'Test Technique': 'Test Technique',
  'Entretien Manager': 'Entretien Manager',
  'Offre faite': 'Offre faite',
  'Recruté': 'Recruté',
};

function StarRating({ 
  value, 
  onChange, 
  readonly = false 
}: { 
  value: number; 
  onChange?: (v: number) => void; 
  readonly?: boolean;
}) {
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          disabled={readonly}
          className={`transition-colors ${readonly ? 'cursor-default' : 'cursor-pointer hover:scale-110'}`}
          onClick={() => onChange?.(star)}
        >
          <Star 
            className={`h-5 w-5 ${
              star <= value 
                ? 'fill-warning text-warning' 
                : 'text-border'
            }`} 
          />
        </button>
      ))}
    </div>
  );
}

export function CandidateModal({ candidate, jobTitle, jobDescription, onClose, onUpdate }: CandidateModalProps) {
  const [scorecard, setScorecard] = useState({
    techSkills: 0,
    cultureFit: 0,
    motivation: 0,
    comment: '',
  });
  const [showRejectDialog, setShowRejectDialog] = useState(false);

  const analyzeCandidate = useAnalyzeCandidate();

  if (!candidate) return null;

  const analysis = parseCandidateAnalysis(candidate.cv_analysis);
  const currentStageLabel = stageLabels[candidate.stage] || candidate.stage;

  const average = scorecard.techSkills && scorecard.cultureFit && scorecard.motivation
    ? ((scorecard.techSkills + scorecard.cultureFit + scorecard.motivation) / 3).toFixed(2)
    : null;

  const handleScoreChange = (field: keyof typeof scorecard, value: number | string) => {
    setScorecard(prev => ({ ...prev, [field]: value }));
  };

  const handleSaveScorecard = () => {
    // In a full implementation, this would save to the scorecards table
    console.log('Saving scorecard:', scorecard);
  };

  const handleRejectClick = () => {
    setShowRejectDialog(true);
  };

  const handleConfirmReject = () => {
    setShowRejectDialog(false);
    onUpdate(candidate.id, { stage: 'À trier' });
    onClose();
  };

  const handleAnalyze = () => {
    analyzeCandidate.mutate({
      candidateId: candidate.id,
      jobTitle,
      jobDescription: jobDescription || undefined,
    });
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-success';
    if (score >= 50) return 'text-warning';
    return 'text-destructive';
  };

  const getScoreBg = (score: number) => {
    if (score >= 80) return 'bg-success/10';
    if (score >= 50) return 'bg-warning/10';
    return 'bg-destructive/10';
  };

  return (
    <Dialog open={!!candidate} onOpenChange={() => onClose()}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader className="pb-4">
          <div className="flex items-start justify-between">
            <div>
              <DialogTitle className="text-xl">
                {candidate.first_name} {candidate.last_name}
              </DialogTitle>
              <div className="flex items-center gap-2 mt-2">
                <Badge variant="outline">
                  {currentStageLabel}
                </Badge>
                <span className="text-sm text-muted-foreground">
                  Candidature reçue le {new Date(candidate.created_at).toLocaleDateString('fr-FR')}
                </span>
              </div>
            </div>
          </div>
        </DialogHeader>

        <div className="grid gap-6">
          {/* AI Analysis Section */}
          <div className="grid gap-4">
            <div className="flex items-center justify-between">
              <h3 className="font-medium text-sm text-muted-foreground uppercase tracking-wide flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-primary" />
                Analyse IA
              </h3>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={handleAnalyze}
                disabled={analyzeCandidate.isPending}
                className="gap-2"
              >
                {analyzeCandidate.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Analyse en cours...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    {analysis ? 'Ré-analyser' : 'Analyser le profil'}
                  </>
                )}
              </Button>
            </div>

            {analysis ? (
              <div className="space-y-4">
                <div className={`flex items-center gap-4 p-4 rounded-lg ${getScoreBg(analysis.matchingScore)}`}>
                  <div className={`text-4xl font-bold ${getScoreColor(analysis.matchingScore)}`}>
                    {analysis.matchingScore}%
                  </div>
                  <div>
                    <p className="font-medium">Score de matching</p>
                    <p className="text-sm text-muted-foreground">{analysis.summary}</p>
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <h4 className="font-medium text-sm flex items-center gap-2 text-success">
                      <CheckCircle className="h-4 w-4" />
                      Points forts
                    </h4>
                    <ul className="space-y-1">
                      {analysis.strengths.map((strength, i) => (
                        <li key={i} className="text-sm text-muted-foreground flex items-start gap-2">
                          <span className="text-success mt-1">•</span>
                          {strength}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-2">
                    <h4 className="font-medium text-sm flex items-center gap-2 text-warning">
                      <AlertTriangle className="h-4 w-4" />
                      À vérifier
                    </h4>
                    <ul className="space-y-1">
                      {analysis.concerns.map((concern, i) => (
                        <li key={i} className="text-sm text-muted-foreground flex items-start gap-2">
                          <span className="text-warning mt-1">•</span>
                          {concern}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-8 rounded-lg border border-dashed border-border bg-muted/30">
                <Sparkles className="h-8 w-8 text-muted-foreground mb-3" />
                <p className="text-sm text-muted-foreground text-center">
                  Cliquez sur "Analyser le profil" pour obtenir<br />un score de matching IA automatique
                </p>
              </div>
            )}
          </div>

          <Separator />

          {/* Contact Info */}
          <div className="grid gap-3">
            <h3 className="font-medium text-sm text-muted-foreground uppercase tracking-wide">
              Coordonnées
            </h3>
            <div className="grid gap-2">
              <a 
                href={`mailto:${candidate.email}`}
                className="flex items-center gap-3 text-sm hover:text-primary transition-colors"
              >
                <Mail className="h-4 w-4 text-muted-foreground" />
                {candidate.email}
              </a>
              {candidate.phone && (
                <a 
                  href={`tel:${candidate.phone}`}
                  className="flex items-center gap-3 text-sm hover:text-primary transition-colors"
                >
                  <Phone className="h-4 w-4 text-muted-foreground" />
                  {candidate.phone}
                </a>
              )}
              {candidate.linkedin_url && (
                <a 
                  href={candidate.linkedin_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-3 text-sm text-blue-600 hover:underline"
                >
                  <Linkedin className="h-4 w-4" />
                  Profil LinkedIn
                </a>
              )}
            </div>
          </div>

          <Separator />

          {/* CV */}
          <div className="grid gap-3">
            <h3 className="font-medium text-sm text-muted-foreground uppercase tracking-wide">
              CV
            </h3>
            {candidate.cv_url ? (
              <a 
                href={candidate.cv_url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 rounded-lg border border-dashed border-border p-4 hover:bg-secondary/50 transition-colors"
              >
                <FileText className="h-8 w-8 text-primary" />
                <div>
                  <p className="font-medium">CV_{candidate.last_name}_{candidate.first_name}.pdf</p>
                  <p className="text-xs text-muted-foreground">Cliquer pour ouvrir</p>
                </div>
              </a>
            ) : (
              <div className="flex items-center gap-3 rounded-lg border border-dashed border-border p-4 text-muted-foreground">
                <FileText className="h-8 w-8" />
                <p className="text-sm">Aucun CV uploadé</p>
              </div>
            )}
          </div>

          <Separator />

          {/* Scorecard */}
          <div className="grid gap-4">
            <div className="flex items-center justify-between">
              <h3 className="font-medium text-sm text-muted-foreground uppercase tracking-wide">
                Scorecard RH
              </h3>
              {average && (
                <div className="flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1">
                  <Star className="h-4 w-4 fill-primary text-primary" />
                  <span className="font-semibold text-primary">{average}</span>
                </div>
              )}
            </div>
            
            <div className="grid gap-4">
              <div className="flex items-center justify-between">
                <span className="text-sm flex items-center gap-1.5">
                  <Code2 className="h-3.5 w-3.5 text-blue-600" />
                  Compétences techniques
                </span>
                <StarRating 
                  value={scorecard.techSkills} 
                  onChange={(v) => handleScoreChange('techSkills', v)} 
                />
              </div>

              {/* Visual Separation */}
              <div className="py-1">
                <div className="flex items-center gap-2">
                  <Separator className="flex-1" />
                  <span className="text-[10px] text-muted-foreground font-medium uppercase tracking-wider whitespace-nowrap">
                    Évaluez chaque dimension indépendamment
                  </span>
                  <Separator className="flex-1" />
                </div>
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <span className="text-sm flex items-center gap-1.5">
                    <Sprout className="h-3.5 w-3.5 text-emerald-600" />
                    Culture Add (+)
                  </span>
                  <p className="text-xs text-muted-foreground">Capacité à enrichir l'équipe, pas juste à s'y fondre.</p>
                </div>
                <StarRating 
                  value={scorecard.cultureFit} 
                  onChange={(v) => handleScoreChange('cultureFit', v)} 
                />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm flex items-center gap-1.5">
                  <Heart className="h-3.5 w-3.5 text-purple-600" />
                  Motivation
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Info className="h-3.5 w-3.5 text-muted-foreground cursor-help hover:text-foreground transition-colors" />
                      </TooltipTrigger>
                      <TooltipContent side="top" className="max-w-xs text-sm">
                        <p className="font-medium text-warning mb-1">⚠️ Effet de Halo</p>
                        <p>Ne laissez pas une bonne impression générale masquer les lacunes spécifiques.</p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </span>
                <StarRating 
                  value={scorecard.motivation} 
                  onChange={(v) => handleScoreChange('motivation', v)} 
                />
              </div>
            </div>

            <Textarea
              placeholder="Ajouter un commentaire..."
              value={scorecard.comment}
              onChange={(e) => handleScoreChange('comment', e.target.value)}
              className="min-h-[80px] resize-none"
            />

            <Button onClick={handleSaveScorecard} className="w-full">
              Enregistrer l'évaluation
            </Button>
          </div>

          <Separator />

          {/* Actions */}
          <div className="flex gap-3">
            <Button variant="destructive" onClick={handleRejectClick} className="flex-1">
              Rejeter
            </Button>
            <Button variant="outline" onClick={onClose} className="flex-1">
              Fermer
            </Button>
          </div>
        </div>

        {/* Anti-Bias Rejection Dialog */}
        <AntiBiasRejectDialog
          open={showRejectDialog}
          onOpenChange={setShowRejectDialog}
          onConfirm={handleConfirmReject}
          candidateName={`${candidate.first_name} ${candidate.last_name}`}
        />
      </DialogContent>
    </Dialog>
  );
}

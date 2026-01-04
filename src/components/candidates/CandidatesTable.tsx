import { useState } from 'react';
import { Sparkles, ChevronUp, ChevronDown, ExternalLink, Mail, Phone, ThumbsDown, ArrowRight, CheckCircle, Trash2 } from 'lucide-react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { type Candidate, useUpdateCandidate } from '@/hooks/useCandidates';
import { toast } from 'sonner';
import { isCandidateEvaluated } from '@/hooks/useEvaluatedCandidates';

interface CandidatesTableProps {
  candidates: Candidate[];
  onCandidateClick: (candidate: Candidate) => void;
  onDeleteCandidate?: (candidateId: string) => void;
}

type SortField = 'matching_score' | 'name' | 'stage' | 'source' | 'created_at';
type SortDirection = 'asc' | 'desc';

const stageOrder = [
  'À trier',
  'Entretien RH',
  'Test Technique',
  'Entretien Manager',
  'Offre faite',
  'Recruté',
];

const stageLabels: Record<string, string> = {
  'À trier': 'À trier',
  'Entretien RH': 'Entretien RH',
  'Test Technique': 'Test Technique',
  'Entretien Manager': 'Entretien Manager',
  'Offre faite': 'Offre faite',
  'Recruté': 'Recruté',
  'Rejeté': 'Rejeté',
};

const stageColors: Record<string, string> = {
  'À trier': 'bg-muted text-muted-foreground border-border',
  'Entretien RH': 'bg-blue-500/15 text-blue-600 border-blue-500/30',
  'Test Technique': 'bg-amber-500/15 text-amber-600 border-amber-500/30',
  'Entretien Manager': 'bg-cyan-500/15 text-cyan-600 border-cyan-500/30',
  'Offre faite': 'bg-violet-500/15 text-violet-600 border-violet-500/30',
  'Recruté': 'bg-success/15 text-success border-success/30',
  'Rejeté': 'bg-destructive/15 text-destructive border-destructive/30',
};

const getScoreTooltip = (score: number) => {
  if (score >= 80) {
    return 'Matching fort : Compétences clés et expérience alignées avec le poste';
  } else if (score >= 50) {
    return 'Matching moyen : Quelques compétences correspondent, à vérifier';
  }
  return 'Matching faible : Peu de correspondance avec les critères du poste';
};

export function CandidatesTable({ candidates, onCandidateClick, onDeleteCandidate }: CandidatesTableProps) {
  const [sortField, setSortField] = useState<SortField>('matching_score');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');
  const updateCandidate = useUpdateCandidate();

  const getNextStage = (currentStage: string): string | null => {
    const currentIndex = stageOrder.indexOf(currentStage);
    if (currentIndex === -1 || currentIndex >= stageOrder.length - 1) {
      return null;
    }
    return stageOrder[currentIndex + 1];
  };

  const getMatchingBadge = (score: number) => {
    if (score >= 80) {
      return (
        <Badge className="bg-success/15 text-success border-success/30 hover:bg-success/20 gap-1.5">
          <Sparkles className="h-3 w-3" />
          Top Profil
        </Badge>
      );
    } else if (score >= 50) {
      return (
        <Badge className="bg-warning/15 text-warning border-warning/30 hover:bg-warning/20">
          À vérifier
        </Badge>
      );
    } else {
      return (
        <Badge className="bg-destructive/15 text-destructive border-destructive/30 hover:bg-destructive/20">
          Faible
        </Badge>
      );
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-success font-semibold';
    if (score >= 50) return 'text-warning font-semibold';
    return 'text-destructive font-semibold';
  };

  const getStageBadge = (stage: string) => {
    const label = stageLabels[stage] || stage;
    const colorClasses = stageColors[stage] || stageColors['À trier'];
    return (
      <Badge variant="outline" className={colorClasses}>
        {label}
      </Badge>
    );
  };

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection(field === 'matching_score' ? 'desc' : 'asc');
    }
  };

  const sortedCandidates = [...candidates].sort((a, b) => {
    let comparison = 0;
    
    switch (sortField) {
      case 'matching_score':
        comparison = a.matching_score - b.matching_score;
        break;
      case 'name':
        comparison = `${a.last_name} ${a.first_name}`.localeCompare(`${b.last_name} ${b.first_name}`);
        break;
      case 'stage':
        comparison = a.stage.localeCompare(b.stage);
        break;
      case 'source':
        comparison = a.source.localeCompare(b.source);
        break;
      case 'created_at':
        comparison = new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
        break;
    }
    
    return sortDirection === 'asc' ? comparison : -comparison;
  });

  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortField !== field) return null;
    return sortDirection === 'asc' ? 
      <ChevronUp className="h-4 w-4" /> : 
      <ChevronDown className="h-4 w-4" />;
  };

  const getInitials = (firstName: string, lastName: string) => {
    return `${firstName[0]}${lastName[0]}`.toUpperCase();
  };

  const handleEmailClick = (e: React.MouseEvent, email: string) => {
    e.stopPropagation();
    window.location.href = `mailto:${email}`;
  };

  const handleRejectClick = (e: React.MouseEvent, candidate: Candidate) => {
    e.stopPropagation();
    updateCandidate.mutate(
      { candidateId: candidate.id, updates: { stage: 'Rejeté' } },
      {
        onSuccess: () => {
          toast.success(`${candidate.first_name} ${candidate.last_name} rejeté`);
        },
      }
    );
  };

  const handleNextStepClick = (e: React.MouseEvent, candidate: Candidate) => {
    e.stopPropagation();
    const nextStage = getNextStage(candidate.stage);
    if (!nextStage) {
      toast.info('Ce candidat est déjà à la dernière étape');
      return;
    }
    updateCandidate.mutate(
      { candidateId: candidate.id, updates: { stage: nextStage } },
      {
        onSuccess: () => {
          toast.success(`${candidate.first_name} ${candidate.last_name} → ${nextStage}`);
        },
      }
    );
  };

  const handleDeleteClick = (e: React.MouseEvent, candidate: Candidate) => {
    e.stopPropagation();
    onDeleteCandidate?.(candidate.id);
  };

  return (
    <TooltipProvider>
      <div className="rounded-lg border border-border bg-card overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50 hover:bg-muted/50">
              <TableHead 
                className="cursor-pointer hover:bg-muted transition-colors"
                onClick={() => handleSort('matching_score')}
              >
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-primary" />
                  IA Rank
                  <SortIcon field="matching_score" />
                </div>
              </TableHead>
              <TableHead 
                className="cursor-pointer hover:bg-muted transition-colors"
                onClick={() => handleSort('name')}
              >
                <div className="flex items-center gap-2">
                  Candidat
                  <SortIcon field="name" />
                </div>
              </TableHead>
              <TableHead>Contact</TableHead>
              <TableHead 
                className="cursor-pointer hover:bg-muted transition-colors"
                onClick={() => handleSort('source')}
              >
                <div className="flex items-center gap-2">
                  Source
                  <SortIcon field="source" />
                </div>
              </TableHead>
              <TableHead 
                className="cursor-pointer hover:bg-muted transition-colors"
                onClick={() => handleSort('stage')}
              >
                <div className="flex items-center gap-2">
                  Étape
                  <SortIcon field="stage" />
                </div>
              </TableHead>
              <TableHead>Statut IA</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sortedCandidates.map((candidate, index) => (
              <TableRow 
                key={candidate.id}
                className="cursor-pointer hover:bg-muted/50 transition-colors group"
                onClick={() => onCandidateClick(candidate)}
              >
                <TableCell>
                  <div className="flex items-center gap-3">
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <div className={`text-2xl font-bold ${getScoreColor(candidate.matching_score)} cursor-help`}>
                          {candidate.matching_score}%
                        </div>
                      </TooltipTrigger>
                      <TooltipContent side="right" className="max-w-[250px]">
                        <p className="text-sm">{getScoreTooltip(candidate.matching_score)}</p>
                      </TooltipContent>
                    </Tooltip>
                    {index === 0 && sortField === 'matching_score' && sortDirection === 'desc' && (
                      <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full font-medium">
                        #1
                      </span>
                    )}
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-3">
                    <div className="relative">
                      <Avatar className="h-10 w-10 bg-primary/10">
                        <AvatarFallback className="bg-primary/10 text-primary font-medium">
                          {getInitials(candidate.first_name, candidate.last_name)}
                        </AvatarFallback>
                      </Avatar>
                      {isCandidateEvaluated(candidate.id) && (
                        <div className="absolute -bottom-0.5 -right-0.5 h-4 w-4 rounded-full bg-success flex items-center justify-center ring-2 ring-background">
                          <CheckCircle className="h-3 w-3 text-success-foreground" />
                        </div>
                      )}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-foreground">
                          {candidate.first_name} {candidate.last_name}
                        </span>
                        {isCandidateEvaluated(candidate.id) && (
                          <Badge className="bg-success/15 text-success border-success/30 text-[10px] px-1.5 py-0 gap-1">
                            <CheckCircle className="h-2.5 w-2.5" />
                            Évalué
                          </Badge>
                        )}
                      </div>
                      {candidate.linkedin_url && (
                        <a 
                          href={candidate.linkedin_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="text-xs text-primary hover:underline flex items-center gap-1"
                        >
                          LinkedIn
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex flex-col gap-1 text-sm text-muted-foreground">
                    <span className="flex items-center gap-1.5">
                      <Mail className="h-3.5 w-3.5" />
                      {candidate.email}
                    </span>
                    {candidate.phone && (
                      <span className="flex items-center gap-1.5">
                        <Phone className="h-3.5 w-3.5" />
                        {candidate.phone}
                      </span>
                    )}
                  </div>
                </TableCell>
                <TableCell>
                  <span className="text-sm text-muted-foreground">
                    {candidate.source}
                  </span>
                </TableCell>
                <TableCell>
                  {getStageBadge(candidate.stage)}
                </TableCell>
                <TableCell>
                  {getMatchingBadge(candidate.matching_score)}
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex items-center justify-end gap-1">
                    {/* Hover actions */}
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button 
                            variant="ghost" 
                            size="icon"
                            className="h-8 w-8 text-muted-foreground hover:text-primary"
                            onClick={(e) => handleEmailClick(e, candidate.email)}
                          >
                            <Mail className="h-4 w-4" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>Envoyer un email</TooltipContent>
                      </Tooltip>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button 
                            variant="ghost" 
                            size="icon"
                            className="h-8 w-8 text-muted-foreground hover:text-destructive"
                            onClick={(e) => handleRejectClick(e, candidate)}
                          >
                            <ThumbsDown className="h-4 w-4" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>Rejet rapide</TooltipContent>
                      </Tooltip>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button 
                            variant="ghost" 
                            size="icon"
                            className="h-8 w-8 text-muted-foreground hover:text-success"
                            onClick={(e) => handleNextStepClick(e, candidate)}
                          >
                            <ArrowRight className="h-4 w-4" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>Étape suivante</TooltipContent>
                      </Tooltip>
                      {onDeleteCandidate && (
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button 
                              variant="ghost" 
                              size="icon"
                              className="h-8 w-8 text-muted-foreground hover:text-destructive"
                              onClick={(e) => handleDeleteClick(e, candidate)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>Supprimer</TooltipContent>
                        </Tooltip>
                      )}
                    </div>
                    <Button 
                      variant="ghost" 
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        onCandidateClick(candidate);
                      }}
                    >
                      Voir
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        
        {sortedCandidates.length === 0 && (
          <div className="py-12 text-center text-muted-foreground">
            Aucun candidat trouvé
          </div>
        )}
      </div>
    </TooltipProvider>
  );
}

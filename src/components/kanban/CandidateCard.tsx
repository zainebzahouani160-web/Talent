import { Sparkles, Linkedin, GripVertical, CheckCircle, Trash2 } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { type Candidate } from '@/hooks/useCandidates';
import { isCandidateEvaluated } from '@/hooks/useEvaluatedCandidates';

interface CandidateCardProps {
  candidate: Candidate;
  onDragStart: () => void;
  onDragEnd: () => void;
  onClick?: () => void;
  onDelete?: () => void;
}

const sourceColors: Record<string, string> = {
  'LinkedIn': 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
  'Cooptation': 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300',
  'Direct': 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300',
  'Indeed': 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300',
};

export function CandidateCard({ candidate, onDragStart, onDragEnd, onClick, onDelete }: CandidateCardProps) {
  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-success';
    if (score >= 50) return 'text-warning';
    return 'text-destructive';
  };

  const isEvaluated = isCandidateEvaluated(candidate.id);

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    onDelete?.();
  };

  return (
    <Card 
      className={`group cursor-pointer border-border/50 bg-card shadow-sm transition-all duration-200 hover:border-primary/30 hover:shadow-md ${
        isEvaluated ? 'ring-2 ring-success/30' : ''
      }`}
      draggable
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onClick={onClick}
    >
      <CardContent className="p-3">
        <div className="flex items-start gap-2">
          <div className="mt-1 cursor-grab text-muted-foreground/40 opacity-0 group-hover:opacity-100 transition-opacity">
            <GripVertical className="h-4 w-4" />
          </div>
          
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <h4 className="font-medium text-sm truncate">
                {candidate.first_name} {candidate.last_name}
              </h4>
              <div className="flex items-center gap-1.5">
                {onDelete && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-destructive"
                    onClick={handleDelete}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                )}
                {isEvaluated && (
                  <Badge className="bg-success/15 text-success border-success/30 text-[10px] px-1.5 py-0 gap-1">
                    <CheckCircle className="h-2.5 w-2.5" />
                    Évalué
                  </Badge>
                )}
                {candidate.linkedin_url && (
                  <Linkedin className="h-3.5 w-3.5 flex-shrink-0 text-blue-600" />
                )}
              </div>
            </div>
            
            <p className="text-xs text-muted-foreground truncate mb-2">
              {candidate.email}
            </p>
            
            <div className="flex items-center justify-between gap-2">
              <Badge 
                variant="secondary" 
                className={`${sourceColors[candidate.source] || 'bg-secondary'} border-0 text-[10px] font-medium px-1.5 py-0`}
              >
                {candidate.source}
              </Badge>
              
              <div className={`flex items-center gap-1 ${getScoreColor(candidate.matching_score)}`}>
                <Sparkles className="h-3 w-3" />
                <span className="text-xs font-semibold">{candidate.matching_score}%</span>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

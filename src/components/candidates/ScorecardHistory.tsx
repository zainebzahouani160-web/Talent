import { Clock, Star, TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useScorecardHistory, ScorecardHistoryEntry } from '@/hooks/useScorecardHistory';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

interface ScorecardHistoryProps {
  candidateId: string;
}

function ScoreChange({ 
  label, 
  oldValue, 
  newValue 
}: { 
  label: string; 
  oldValue: number | null; 
  newValue: number | null;
}) {
  if (oldValue === null && newValue === null) return null;
  
  const diff = (newValue ?? 0) - (oldValue ?? 0);
  const isIncrease = diff > 0;
  const isDecrease = diff < 0;
  
  return (
    <div className="flex items-center gap-2 text-xs">
      <span className="text-muted-foreground w-20 truncate">{label}:</span>
      {oldValue !== null && (
        <>
          <span className="text-muted-foreground">{oldValue}</span>
          <span className="text-muted-foreground">→</span>
        </>
      )}
      <span className="font-medium">{newValue ?? '-'}</span>
      {oldValue !== null && newValue !== null && diff !== 0 && (
        <span className={`flex items-center gap-0.5 ${
          isIncrease ? 'text-success' : isDecrease ? 'text-destructive' : ''
        }`}>
          {isIncrease ? (
            <TrendingUp className="h-3 w-3" />
          ) : isDecrease ? (
            <TrendingDown className="h-3 w-3" />
          ) : (
            <Minus className="h-3 w-3" />
          )}
          <span>{isIncrease ? '+' : ''}{diff}</span>
        </span>
      )}
    </div>
  );
}

function HistoryEntry({ entry }: { entry: ScorecardHistoryEntry }) {
  const isCreation = entry.action === 'created';
  
  return (
    <div className="relative pl-6 pb-4 last:pb-0">
      {/* Timeline dot and line */}
      <div className="absolute left-0 top-1.5 w-3 h-3 rounded-full border-2 border-primary bg-background z-10" />
      <div className="absolute left-1.5 top-4 w-px h-full bg-border -translate-x-1/2 last:hidden" />
      
      <div className="space-y-2">
        <div className="flex items-center gap-2 flex-wrap">
          <Badge variant={isCreation ? 'default' : 'secondary'} className="text-xs">
            {isCreation ? 'Création' : 'Modification'}
          </Badge>
          <span className="text-xs text-muted-foreground">
            {format(new Date(entry.created_at), "d MMM yyyy 'à' HH:mm", { locale: fr })}
          </span>
        </div>
        
        <div className="bg-muted/30 rounded-lg p-3 space-y-1.5">
          <ScoreChange 
            label="Technique" 
            oldValue={entry.old_technical_score} 
            newValue={entry.new_technical_score} 
          />
          <ScoreChange 
            label="Culture" 
            oldValue={entry.old_culture_fit_score} 
            newValue={entry.new_culture_fit_score} 
          />
          <ScoreChange 
            label="Motivation" 
            oldValue={entry.old_motivation_score} 
            newValue={entry.new_motivation_score} 
          />
          
          {(entry.old_comment !== entry.new_comment) && entry.new_comment && (
            <div className="pt-2 border-t border-border/50">
              <p className="text-xs text-muted-foreground line-clamp-2">
                {entry.new_comment}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function ScorecardHistory({ candidateId }: ScorecardHistoryProps) {
  const { data: history, isLoading } = useScorecardHistory(candidateId);
  
  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-base font-semibold flex items-center gap-2">
            <Clock className="h-4 w-4 text-primary" />
            Historique des évaluations
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-4">
            <div className="animate-spin h-5 w-5 border-2 border-primary border-t-transparent rounded-full" />
          </div>
        </CardContent>
      </Card>
    );
  }
  
  if (!history || history.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-base font-semibold flex items-center gap-2">
            <Clock className="h-4 w-4 text-primary" />
            Historique des évaluations
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground text-center py-4">
            Aucun historique disponible
          </p>
        </CardContent>
      </Card>
    );
  }
  
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base font-semibold flex items-center gap-2">
          <Clock className="h-4 w-4 text-primary" />
          Historique des évaluations
          <Badge variant="outline" className="ml-auto text-xs">
            {history.length} {history.length === 1 ? 'entrée' : 'entrées'}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="max-h-64 overflow-y-auto scrollbar-thin pr-2">
          {history.map((entry) => (
            <HistoryEntry key={entry.id} entry={entry} />
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

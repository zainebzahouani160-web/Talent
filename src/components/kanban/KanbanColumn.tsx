import { useState } from 'react';
import { CandidateCard } from './CandidateCard';
import { type Candidate } from '@/hooks/useCandidates';
import { type PipelineStage } from './KanbanBoard';

interface KanbanColumnProps {
  stage: { id: PipelineStage; label: string; color: string };
  candidates: Candidate[];
  onDragStart: (candidate: Candidate) => void;
  onDragEnd: () => void;
  onDrop: (stage: PipelineStage) => void;
  isDragging: boolean;
  onCandidateClick?: (candidate: Candidate) => void;
  onDeleteCandidate?: (candidateId: string) => void;
}

export function KanbanColumn({ 
  stage, 
  candidates, 
  onDragStart,
  onDragEnd,
  onDrop,
  isDragging,
  onCandidateClick,
  onDeleteCandidate,
}: KanbanColumnProps) {
  const [isOver, setIsOver] = useState(false);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsOver(true);
  };

  const handleDragLeave = () => {
    setIsOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsOver(false);
    onDrop(stage.id);
  };

  return (
    <div 
      className={`flex w-72 flex-shrink-0 flex-col rounded-xl transition-colors duration-200 ${
        isOver && isDragging ? 'bg-primary/5 ring-2 ring-primary/20' : ''
      }`}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <div className="mb-3 flex items-center justify-between px-1">
        <div className="flex items-center gap-2">
          <div className={`h-2.5 w-2.5 rounded-full ${stage.color}`} />
          <h3 className="text-sm font-medium text-foreground">{stage.label}</h3>
        </div>
        <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-secondary px-1.5 text-xs font-medium text-muted-foreground">
          {candidates.length}
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-2 rounded-lg bg-secondary/30 p-2 min-h-[400px]">
        {candidates.map((candidate, index) => (
          <div
            key={candidate.id}
            className="animate-fade-in"
            style={{ animationDelay: `${index * 50}ms` }}
          >
            <CandidateCard
              candidate={candidate}
              onDragStart={() => onDragStart(candidate)}
              onDragEnd={onDragEnd}
              onClick={() => onCandidateClick?.(candidate)}
              onDelete={onDeleteCandidate ? () => onDeleteCandidate(candidate.id) : undefined}
            />
          </div>
        ))}
        
        {candidates.length === 0 && (
          <div className="flex flex-1 items-center justify-center text-sm text-muted-foreground/60">
            Aucun candidat
          </div>
        )}
      </div>
    </div>
  );
}

import { useState } from 'react';
import { KanbanColumn } from './KanbanColumn';
import { type Candidate } from '@/hooks/useCandidates';

export type PipelineStage = 'À trier' | 'Entretien RH' | 'Test Technique' | 'Entretien Manager' | 'Offre faite' | 'Recruté';

export const pipelineStages: { id: PipelineStage; label: string; color: string }[] = [
  { id: 'À trier', label: 'À trier', color: 'bg-muted' },
  { id: 'Entretien RH', label: 'Entretien RH', color: 'bg-blue-100' },
  { id: 'Test Technique', label: 'Test Technique', color: 'bg-purple-100' },
  { id: 'Entretien Manager', label: 'Entretien Manager', color: 'bg-orange-100' },
  { id: 'Offre faite', label: 'Offre faite', color: 'bg-green-100' },
  { id: 'Recruté', label: 'Recruté', color: 'bg-success/20' },
];

interface KanbanBoardProps {
  candidates: Candidate[];
  onUpdateCandidate: (candidateId: string, updates: Partial<Candidate>) => void;
  onCandidateClick?: (candidate: Candidate) => void;
  onDeleteCandidate?: (candidateId: string) => void;
}

export function KanbanBoard({ candidates, onUpdateCandidate, onCandidateClick, onDeleteCandidate }: KanbanBoardProps) {
  const [draggedCandidate, setDraggedCandidate] = useState<Candidate | null>(null);

  const handleDragStart = (candidate: Candidate) => {
    setDraggedCandidate(candidate);
  };

  const handleDragEnd = () => {
    setDraggedCandidate(null);
  };

  const handleDrop = (stage: PipelineStage) => {
    if (draggedCandidate && draggedCandidate.stage !== stage) {
      onUpdateCandidate(draggedCandidate.id, { stage });
    }
    setDraggedCandidate(null);
  };

  const getCandidatesByStage = (stage: PipelineStage) => {
    return candidates.filter(c => c.stage === stage);
  };

  return (
    <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-thin">
      {pipelineStages.map((stage) => (
        <KanbanColumn
          key={stage.id}
          stage={stage}
          candidates={getCandidatesByStage(stage.id)}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
          onDrop={handleDrop}
          isDragging={!!draggedCandidate}
          onCandidateClick={onCandidateClick}
          onDeleteCandidate={onDeleteCandidate}
        />
      ))}
    </div>
  );
}

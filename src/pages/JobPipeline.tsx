import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Plus, Download, Search, LayoutGrid, TableIcon, Sparkles, Loader2 } from 'lucide-react';
import { Header } from '@/components/layout/Header';
import { KanbanBoard } from '@/components/kanban/KanbanBoard';
import { CandidatesTable } from '@/components/candidates/CandidatesTable';
import { CreateCandidateDialog } from '@/components/candidates/CreateCandidateDialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { useJob } from '@/hooks/useJobs';
import { useCandidates, useUpdateCandidate, type Candidate } from '@/hooks/useCandidates';
import { useTrash } from '@/hooks/useTrash';

type ViewMode = 'kanban' | 'table';

const statusLabels: Record<string, string> = {
  active: 'Ouvert',
  paused: 'En pause',
  closed: 'Fermé',
};

export default function JobPipeline() {
  const { jobId } = useParams<{ jobId: string }>();
  const navigate = useNavigate();
  
  const { data: job, isLoading: jobLoading } = useJob(jobId);
  const { data: candidates = [], isLoading: candidatesLoading } = useCandidates(jobId);
  const updateCandidate = useUpdateCandidate();
  const { moveToTrashCandidate } = useTrash();
  
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<ViewMode>('table');
  const [createDialogOpen, setCreateDialogOpen] = useState(false);

  if (jobLoading || candidatesLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!job) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <p className="text-muted-foreground mb-4">Offre non trouvée</p>
          <Button onClick={() => navigate('/')}>Retour au dashboard</Button>
        </div>
      </div>
    );
  }

  const filteredCandidates = candidates.filter(c => {
    const fullName = `${c.first_name} ${c.last_name}`.toLowerCase();
    return fullName.includes(searchQuery.toLowerCase()) ||
      c.email.toLowerCase().includes(searchQuery.toLowerCase());
  });

  const handleUpdateCandidate = (candidateId: string, updates: Partial<Candidate>) => {
    updateCandidate.mutate({ candidateId, updates });
  };

  const handleDeleteCandidate = (candidateId: string) => {
    moveToTrashCandidate.mutate(candidateId);
  };

  const handleExport = () => {
    const csvContent = [
      ['Nom', 'Prénom', 'Email', 'Téléphone', 'Source', 'Étape', 'Score IA'],
      ...candidates.map(c => [
        c.last_name,
        c.first_name,
        c.email,
        c.phone || '',
        c.source,
        c.stage,
        c.matching_score.toString(),
      ]),
    ].map(row => row.join(',')).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `candidats_${job.title.replace(/\s+/g, '_')}.csv`;
    a.click();
  };

  const statusColors: Record<string, string> = {
    'Ouvert': 'bg-success/10 text-success',
    'Fermé': 'bg-muted text-muted-foreground',
    'En pause': 'bg-warning/10 text-warning',
  };

  const topCandidates = filteredCandidates.filter(c => c.matching_score >= 80).length;
  const displayStatus = statusLabels[job.status] || job.status;

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <main className="px-6 py-6 animate-fade-in">
        <div className="mb-6">
          <Button 
            variant="ghost" 
            size="sm" 
            className="gap-2 mb-4"
            onClick={() => navigate('/')}
          >
            <ArrowLeft className="h-4 w-4" />
            Dashboard
          </Button>

          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <h1 className="text-2xl font-semibold tracking-tight">{job.title}</h1>
                <Badge className={`${statusColors[displayStatus]} border-0`}>
                  {displayStatus}
                </Badge>
              </div>
              <div className="flex items-center gap-4 text-sm text-muted-foreground">
                <span>{job.department}</span>
                <span>•</span>
                <span>{job.location}</span>
                <span>•</span>
                <span>{candidates.length} candidats</span>
                {topCandidates > 0 && (
                  <>
                    <span>•</span>
                    <span className="flex items-center gap-1.5 text-success">
                      <Sparkles className="h-3.5 w-3.5" />
                      {topCandidates} Top Profils
                    </span>
                  </>
                )}
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  type="search"
                  placeholder="Rechercher un candidat..."
                  className="h-9 w-64 bg-secondary/50 pl-9 text-sm"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
              
              <div className="flex items-center border border-border rounded-lg p-0.5 bg-muted/50">
                <Button
                  variant={viewMode === 'table' ? 'default' : 'ghost'}
                  size="sm"
                  className="gap-2 h-8"
                  onClick={() => setViewMode('table')}
                >
                  <TableIcon className="h-4 w-4" />
                  Tableau
                </Button>
                <Button
                  variant={viewMode === 'kanban' ? 'default' : 'ghost'}
                  size="sm"
                  className="gap-2 h-8"
                  onClick={() => setViewMode('kanban')}
                >
                  <LayoutGrid className="h-4 w-4" />
                  Kanban
                </Button>
              </div>

              <Button variant="outline" size="sm" className="gap-2" onClick={handleExport}>
                <Download className="h-4 w-4" />
                Exporter
              </Button>
              <Button size="sm" className="gap-2" onClick={() => setCreateDialogOpen(true)}>
                <Plus className="h-4 w-4" />
                Ajouter un candidat
              </Button>
            </div>
          </div>
        </div>

        {viewMode === 'table' ? (
          <CandidatesTable 
            candidates={filteredCandidates}
            onCandidateClick={(candidate) => navigate(`/candidates/${candidate.id}`)}
            onDeleteCandidate={handleDeleteCandidate}
          />
        ) : (
          <KanbanBoard 
            candidates={filteredCandidates} 
            onUpdateCandidate={handleUpdateCandidate}
            onCandidateClick={(candidate) => navigate(`/candidates/${candidate.id}`)}
            onDeleteCandidate={handleDeleteCandidate}
          />
        )}

        {jobId && (
          <CreateCandidateDialog
            jobId={jobId}
            open={createDialogOpen}
            onOpenChange={setCreateDialogOpen}
          />
        )}
      </main>
    </div>
  );
}

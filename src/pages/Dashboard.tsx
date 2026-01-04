import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Filter, Loader2, Trash2, RotateCcw } from 'lucide-react';
import { Header } from '@/components/layout/Header';
import { JobCard } from '@/components/dashboard/JobCard';
import { StatsBar } from '@/components/dashboard/StatsBar';
import { CreateJobDialog } from '@/components/jobs/CreateJobDialog';
import { EditJobDialog } from '@/components/jobs/EditJobDialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { useJobs, useArchivedJobs, useJobCandidatesCount, useRestoreJob, type Job } from '@/hooks/useJobs';
import { useAllCandidatesCount } from '@/hooks/useCandidates';
import { useTrash } from '@/hooks/useTrash';

type ViewMode = 'active' | 'trash';

export default function Dashboard() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string | null>(null);
  const [departmentFilter, setDepartmentFilter] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>('active');
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [editingJob, setEditingJob] = useState<Job | null>(null);

  const { data: jobs = [], isLoading: jobsLoading } = useJobs();
  const { data: archivedJobs = [], isLoading: archivedLoading } = useArchivedJobs();
  const { data: candidateCounts = {} } = useJobCandidatesCount();
  const { data: totalCandidates = 0 } = useAllCandidatesCount();
  const { moveToTrashJob } = useTrash();
  const restoreJob = useRestoreJob();

  const currentJobs = viewMode === 'active' ? jobs : archivedJobs;

  const filteredJobs = currentJobs.filter(job => {
    const matchesSearch = job.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      job.department.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = !statusFilter || job.status === statusFilter;
    const matchesDepartment = !departmentFilter || job.department === departmentFilter;
    return matchesSearch && matchesStatus && matchesDepartment;
  });

  const departments = [...new Set(jobs.map(j => j.department))];
  const statuses = ['active', 'paused', 'closed'];
  const statusLabels: Record<string, string> = {
    active: 'Ouvert',
    paused: 'En pause',
    closed: 'Fermé',
    archived: 'Archivée',
  };

  const handleDeleteJob = (job: Job) => {
    moveToTrashJob.mutate(job.id);
  };

  const handleRestore = (job: Job) => {
    restoreJob.mutate(job.id);
  };

  if (jobsLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header onSearch={setSearchQuery} />
      
      <main className="mx-auto max-w-6xl px-8 py-10 animate-fade-in">
        <div className="mb-10 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-display font-semibold tracking-tight">Dashboard</h1>
            <p className="text-muted-foreground mt-2">
              Gérez vos recrutements en un coup d'œil
            </p>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center border-0 rounded-xl p-1 bg-muted/50 shadow-sm">
              <Button
                variant={viewMode === 'active' ? 'default' : 'ghost'}
                size="sm"
                className="gap-2 h-8"
                onClick={() => setViewMode('active')}
              >
                Offres actives
                {jobs.length > 0 && (
                  <Badge variant="secondary" className="ml-1">{jobs.length}</Badge>
                )}
              </Button>
              <Button
                variant={viewMode === 'trash' ? 'default' : 'ghost'}
                size="sm"
                className="gap-2 h-8"
                onClick={() => setViewMode('trash')}
              >
                <Trash2 className="h-4 w-4" />
                Corbeille
                {archivedJobs.length > 0 && (
                  <Badge variant="secondary" className="ml-1">{archivedJobs.length}</Badge>
                )}
              </Button>
            </div>
            {viewMode === 'active' && (
              <Button className="gap-2" onClick={() => setCreateDialogOpen(true)}>
                <Plus className="h-4 w-4" />
                Créer une offre
              </Button>
            )}
          </div>
        </div>

        <CreateJobDialog open={createDialogOpen} onOpenChange={setCreateDialogOpen} />
        <EditJobDialog job={editingJob} open={!!editingJob} onOpenChange={(open) => !open && setEditingJob(null)} />

        {viewMode === 'active' && (
          <>
            <div className="mb-8">
              <StatsBar jobs={jobs} totalCandidates={totalCandidates} />
            </div>

            <div className="mb-6 flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Filter className="h-4 w-4" />
                Filtrer :
              </div>
              
              <div className="flex flex-wrap gap-2">
                {statuses.map((status) => (
                  <Badge
                    key={status}
                    variant={statusFilter === status ? 'default' : 'outline'}
                    className="cursor-pointer hover:bg-primary/10 transition-colors"
                    onClick={() => setStatusFilter(statusFilter === status ? null : status)}
                  >
                    {statusLabels[status]}
                  </Badge>
                ))}
              </div>

              <div className="h-4 w-px bg-border" />

              <div className="flex flex-wrap gap-2">
                {departments.map((dept) => (
                  <Badge
                    key={dept}
                    variant={departmentFilter === dept ? 'default' : 'outline'}
                    className="cursor-pointer hover:bg-primary/10 transition-colors"
                    onClick={() => setDepartmentFilter(departmentFilter === dept ? null : dept)}
                  >
                    {dept}
                  </Badge>
                ))}
              </div>

              {(statusFilter || departmentFilter) && (
                <Button 
                  variant="ghost" 
                  size="sm"
                  onClick={() => {
                    setStatusFilter(null);
                    setDepartmentFilter(null);
                  }}
                >
                  Réinitialiser
                </Button>
              )}
            </div>
          </>
        )}

        {viewMode === 'trash' && (
          <div className="mb-6 p-4 rounded-lg bg-muted/50 border border-border">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-warning/10 flex items-center justify-center">
                <Trash2 className="h-5 w-5 text-warning" />
              </div>
              <div>
                <h3 className="font-medium">Corbeille</h3>
                <p className="text-sm text-muted-foreground">
                  Les offres archivées sont conservées ici. Vous pouvez les restaurer à tout moment.
                </p>
              </div>
            </div>
          </div>
        )}

        {viewMode === 'active' ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredJobs.map((job, index) => (
              <div 
                key={job.id}
                className="animate-fade-in"
                style={{ animationDelay: `${index * 50}ms` }}
              >
                <JobCard 
                  job={{
                    id: job.id,
                    title: job.title,
                    department: job.department,
                    location: job.location,
                    status: statusLabels[job.status] || job.status,
                    createdAt: job.created_at,
                    candidateCount: candidateCounts[job.id] || 0,
                  }}
                  onClick={() => navigate(`/jobs/${job.id}`)}
                  onEdit={() => setEditingJob(job)}
                  onDelete={() => handleDeleteJob(job)}
                />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {archivedJobs.map((job, index) => (
              <Card 
                key={job.id}
                className="animate-fade-in group relative overflow-hidden"
                style={{ animationDelay: `${index * 50}ms` }}
              >
                <CardContent className="p-5">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <h3 className="font-semibold text-foreground line-through opacity-70">
                        {job.title}
                      </h3>
                      <p className="text-sm text-muted-foreground">
                        {job.department} • {job.location}
                      </p>
                    </div>
                    <Badge variant="outline" className="bg-muted text-muted-foreground">
                      Archivée
                    </Badge>
                  </div>
                  
                  <div className="flex items-center justify-between mt-4 pt-4 border-t border-border">
                    <span className="text-xs text-muted-foreground">
                      Archivée le {new Date(job.updated_at).toLocaleDateString('fr-FR')}
                    </span>
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="gap-2"
                      onClick={() => handleRestore(job)}
                      disabled={restoreJob.isPending}
                    >
                      <RotateCcw className="h-4 w-4" />
                      Restaurer
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {filteredJobs.length === 0 && viewMode === 'active' && (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <p className="text-muted-foreground">Aucune offre trouvée</p>
            <Button variant="link" onClick={() => {
              setSearchQuery('');
              setStatusFilter(null);
              setDepartmentFilter(null);
            }}>
              Réinitialiser les filtres
            </Button>
          </div>
        )}

        {archivedJobs.length === 0 && viewMode === 'trash' && (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <div className="h-16 w-16 rounded-full bg-muted flex items-center justify-center mb-4">
              <Trash2 className="h-8 w-8 text-muted-foreground" />
            </div>
            <p className="text-muted-foreground">La corbeille est vide</p>
            <p className="text-sm text-muted-foreground mt-1">
              Les offres archivées apparaîtront ici
            </p>
          </div>
        )}
      </main>
    </div>
  );
}

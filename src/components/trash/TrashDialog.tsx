import { useState } from 'react';
import { Trash2, RotateCcw, AlertTriangle, User, Briefcase } from 'lucide-react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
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
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useTrash } from '@/hooks/useTrash';

export function TrashDialog() {
  const [open, setOpen] = useState(false);
  const [confirmEmpty, setConfirmEmpty] = useState(false);
  const {
    trashedCandidates,
    trashedJobs,
    isLoading,
    totalTrashedItems,
    restoreCandidate,
    restoreJob,
    deleteCandidate,
    deleteJob,
    emptyTrash,
  } = useTrash();

  const handleEmptyTrash = () => {
    emptyTrash.mutate();
    setConfirmEmpty(false);
  };

  return (
    <>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <Button variant="ghost" size="icon" className="h-9 w-9 relative">
            <Trash2 className="h-4 w-4" />
            {totalTrashedItems > 0 && (
              <Badge 
                variant="destructive" 
                className="absolute -top-1 -right-1 h-5 w-5 p-0 flex items-center justify-center text-xs"
              >
                {totalTrashedItems}
              </Badge>
            )}
          </Button>
        </DialogTrigger>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Trash2 className="h-5 w-5" />
              Corbeille
            </DialogTitle>
            <DialogDescription>
              Les éléments supprimés restent ici pendant 30 jours avant d'être supprimés définitivement.
            </DialogDescription>
          </DialogHeader>

          <Tabs defaultValue="candidates" className="mt-4">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="candidates" className="flex items-center gap-2">
                <User className="h-4 w-4" />
                Candidats ({trashedCandidates.length})
              </TabsTrigger>
              <TabsTrigger value="jobs" className="flex items-center gap-2">
                <Briefcase className="h-4 w-4" />
                Offres ({trashedJobs.length})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="candidates" className="mt-4">
              <ScrollArea className="h-[300px]">
                {trashedCandidates.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
                    <User className="h-12 w-12 mb-2 opacity-20" />
                    <p>Aucun candidat dans la corbeille</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {trashedCandidates.map((candidate) => (
                      <div
                        key={candidate.id}
                        className="flex items-center justify-between p-3 rounded-lg border bg-card"
                      >
                        <div className="flex-1">
                          <p className="font-medium">
                            {candidate.first_name} {candidate.last_name}
                          </p>
                          <p className="text-sm text-muted-foreground">{candidate.email}</p>
                          <p className="text-xs text-muted-foreground">
                            Supprimé le {format(new Date(candidate.deleted_at), 'dd MMM yyyy', { locale: fr })}
                          </p>
                        </div>
                        <div className="flex gap-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => restoreCandidate.mutate(candidate.id)}
                            disabled={restoreCandidate.isPending}
                          >
                            <RotateCcw className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-destructive hover:text-destructive"
                            onClick={() => deleteCandidate.mutate(candidate.id)}
                            disabled={deleteCandidate.isPending}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </ScrollArea>
            </TabsContent>

            <TabsContent value="jobs" className="mt-4">
              <ScrollArea className="h-[300px]">
                {trashedJobs.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
                    <Briefcase className="h-12 w-12 mb-2 opacity-20" />
                    <p>Aucune offre dans la corbeille</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {trashedJobs.map((job) => (
                      <div
                        key={job.id}
                        className="flex items-center justify-between p-3 rounded-lg border bg-card"
                      >
                        <div className="flex-1">
                          <p className="font-medium">{job.title}</p>
                          <p className="text-sm text-muted-foreground">
                            {job.department} • {job.location}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Supprimé le {format(new Date(job.deleted_at), 'dd MMM yyyy', { locale: fr })}
                          </p>
                        </div>
                        <div className="flex gap-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => restoreJob.mutate(job.id)}
                            disabled={restoreJob.isPending}
                          >
                            <RotateCcw className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-destructive hover:text-destructive"
                            onClick={() => deleteJob.mutate(job.id)}
                            disabled={deleteJob.isPending}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </ScrollArea>
            </TabsContent>
          </Tabs>

          {totalTrashedItems > 0 && (
            <div className="flex justify-end mt-4 pt-4 border-t">
              <Button
                variant="destructive"
                onClick={() => setConfirmEmpty(true)}
                disabled={emptyTrash.isPending}
              >
                <Trash2 className="h-4 w-4 mr-2" />
                Vider la corbeille
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog open={confirmEmpty} onOpenChange={setConfirmEmpty}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-destructive" />
              Vider la corbeille ?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Cette action est irréversible. Tous les éléments dans la corbeille seront supprimés définitivement.
              <br /><br />
              <strong>{trashedCandidates.length}</strong> candidat(s) et <strong>{trashedJobs.length}</strong> offre(s) seront supprimés.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleEmptyTrash}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Vider définitivement
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

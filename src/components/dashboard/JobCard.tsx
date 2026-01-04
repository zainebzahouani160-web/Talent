import { MapPin, Users, Calendar, MoreHorizontal, Pencil, Trash2 } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

interface JobCardJob {
  id: string;
  title: string;
  department: string;
  location: string;
  status: string;
  createdAt: string;
  candidateCount: number;
}

interface JobCardProps {
  job: JobCardJob;
  onClick: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
}

const statusColors: Record<string, string> = {
  'Ouvert': 'bg-success/10 text-success',
  'Fermé': 'bg-muted text-muted-foreground',
  'En pause': 'bg-warning/10 text-warning',
};

const departmentColors: Record<string, string> = {
  'Tech': 'bg-primary/10 text-primary',
  'Design': 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300',
  'Sales': 'bg-warning/10 text-warning',
  'Marketing': 'bg-pink-100 text-pink-700 dark:bg-pink-900/30 dark:text-pink-300',
  'Produit': 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
  'Data': 'bg-cyan-100 text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-300',
};

export function JobCard({ job, onClick, onEdit, onDelete }: JobCardProps) {
  return (
    <Card 
      className="group cursor-pointer transition-all duration-150 hover:border-primary/30 hover:bg-accent/30"
      onClick={onClick}
    >
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 space-y-3">
            <div className="flex items-center gap-2">
              <Badge 
                variant="secondary" 
                className={`${departmentColors[job.department] || 'bg-secondary text-secondary-foreground'} border-0`}
              >
                {job.department}
              </Badge>
              <Badge 
                variant="outline" 
                className={`${statusColors[job.status] || statusColors['Ouvert']} border-0`}
              >
                {job.status}
              </Badge>
            </div>
            
            <h3 className="text-base font-semibold text-foreground group-hover:text-primary transition-colors">
              {job.title}
            </h3>
            
            <div className="flex items-center gap-4 text-sm text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5" />
                {job.location}
              </span>
              <span className="flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5" />
                {new Date(job.createdAt).toLocaleDateString('fr-FR', { 
                  day: 'numeric', 
                  month: 'short' 
                })}
              </span>
            </div>
          </div>
          
          <div className="flex flex-col items-end gap-2">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity"
                  onClick={(e) => e.stopPropagation()}
                >
                  <MoreHorizontal className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-40">
                <DropdownMenuItem 
                  onClick={(e) => {
                    e.stopPropagation();
                    onEdit?.();
                  }}
                >
                  <Pencil className="h-4 w-4 mr-2" />
                  Modifier
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem 
                  className="text-destructive focus:text-destructive"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDelete?.();
                  }}
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  Supprimer
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            
            <div className="flex items-center gap-1.5 rounded-md bg-secondary px-2.5 py-1">
              <Users className="h-3.5 w-3.5 text-muted-foreground" />
              <span className="text-sm font-medium">{job.candidateCount}</span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

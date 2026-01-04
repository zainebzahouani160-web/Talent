import { Briefcase, Users, Clock, CheckCircle } from 'lucide-react';
import { type Job } from '@/hooks/useJobs';

interface StatsBarProps {
  jobs: Job[];
  totalCandidates: number;
}

export function StatsBar({ jobs, totalCandidates }: StatsBarProps) {
  const openJobs = jobs.filter(j => j.status === 'active').length;
  const pausedJobs = jobs.filter(j => j.status === 'paused').length;

  const stats = [
    { 
      label: 'Postes ouverts', 
      value: openJobs, 
      icon: Briefcase, 
      color: 'text-primary' 
    },
    { 
      label: 'Candidats actifs', 
      value: totalCandidates, 
      icon: Users, 
      color: 'text-foreground' 
    },
    { 
      label: 'En pause', 
      value: pausedJobs, 
      icon: Clock, 
      color: 'text-warning' 
    },
    { 
      label: 'Recrutés ce mois', 
      value: 3, 
      icon: CheckCircle, 
      color: 'text-success' 
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {stats.map((stat) => (
        <div 
          key={stat.label}
          className="flex items-center gap-4 rounded-lg border border-border bg-card p-4"
        >
          <div className={`flex h-10 w-10 items-center justify-center rounded-lg bg-muted ${stat.color}`}>
            <stat.icon className="h-5 w-5" />
          </div>
          <div>
            <p className="text-2xl font-semibold tracking-tight">{stat.value}</p>
            <p className="text-sm text-muted-foreground">{stat.label}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

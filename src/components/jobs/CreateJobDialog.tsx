import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2 } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useCreateJob } from '@/hooks/useJobs';

const jobSchema = z.object({
  title: z.string().trim().min(1, 'Le titre est requis').max(100, 'Le titre doit faire moins de 100 caractères'),
  department: z.string().trim().min(1, 'Le département est requis').max(50, 'Le département doit faire moins de 50 caractères'),
  location: z.string().trim().min(1, 'La localisation est requise').max(100, 'La localisation doit faire moins de 100 caractères'),
  description: z.string().trim().max(5000, 'La description doit faire moins de 5000 caractères').optional(),
  status: z.enum(['active', 'paused', 'closed']),
});

type JobFormData = z.infer<typeof jobSchema>;

interface CreateJobDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const departments = [
  'Tech',
  'Product',
  'Design',
  'Marketing',
  'Sales',
  'RH',
  'Finance',
  'Autre',
];

export function CreateJobDialog({ open, onOpenChange }: CreateJobDialogProps) {
  const createJob = useCreateJob();
  
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors },
  } = useForm<JobFormData>({
    resolver: zodResolver(jobSchema),
    defaultValues: {
      title: '',
      department: '',
      location: '',
      description: '',
      status: 'active',
    },
  });

  const selectedDepartment = watch('department');
  const selectedStatus = watch('status');

  const onSubmit = (data: JobFormData) => {
    createJob.mutate(
      {
        title: data.title,
        department: data.department,
        location: data.location,
        description: data.description,
        status: data.status,
      },
      {
        onSuccess: () => {
          reset();
          onOpenChange(false);
        },
      }
    );
  };

  const handleClose = () => {
    reset();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Créer une offre d'emploi</DialogTitle>
          <DialogDescription>
            Remplissez les informations pour créer une nouvelle offre.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="title">Titre du poste *</Label>
            <Input
              id="title"
              placeholder="Ex: Développeur Full Stack Senior"
              {...register('title')}
              className={errors.title ? 'border-destructive' : ''}
            />
            {errors.title && (
              <p className="text-sm text-destructive">{errors.title.message}</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="department">Département *</Label>
              <Select
                value={selectedDepartment}
                onValueChange={(value) => setValue('department', value)}
              >
                <SelectTrigger className={errors.department ? 'border-destructive' : ''}>
                  <SelectValue placeholder="Sélectionner" />
                </SelectTrigger>
                <SelectContent>
                  {departments.map((dept) => (
                    <SelectItem key={dept} value={dept}>
                      {dept}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.department && (
                <p className="text-sm text-destructive">{errors.department.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="location">Localisation *</Label>
              <Input
                id="location"
                placeholder="Ex: Paris, Remote"
                {...register('location')}
                className={errors.location ? 'border-destructive' : ''}
              />
              {errors.location && (
                <p className="text-sm text-destructive">{errors.location.message}</p>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="status">Statut</Label>
            <Select
              value={selectedStatus}
              onValueChange={(value: 'active' | 'paused' | 'closed') => setValue('status', value)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="active">Ouvert</SelectItem>
                <SelectItem value="paused">En pause</SelectItem>
                <SelectItem value="closed">Fermé</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description du poste</Label>
            <Textarea
              id="description"
              placeholder="Décrivez les responsabilités, compétences requises, avantages..."
              rows={5}
              {...register('description')}
              className={errors.description ? 'border-destructive' : ''}
            />
            {errors.description && (
              <p className="text-sm text-destructive">{errors.description.message}</p>
            )}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={handleClose}>
              Annuler
            </Button>
            <Button type="submit" disabled={createJob.isPending}>
              {createJob.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Créer l'offre
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

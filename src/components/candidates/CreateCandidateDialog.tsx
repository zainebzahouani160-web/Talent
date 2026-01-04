import { useState, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2, Upload, X, FileText } from 'lucide-react';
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
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useCreateCandidate } from '@/hooks/useCandidates';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

const candidateSchema = z.object({
  first_name: z.string().trim().min(1, 'Le prénom est requis').max(50, 'Le prénom doit faire moins de 50 caractères'),
  last_name: z.string().trim().min(1, 'Le nom est requis').max(50, 'Le nom doit faire moins de 50 caractères'),
  email: z.string().trim().email('Email invalide').max(100, 'Email trop long'),
  phone: z.string().trim().max(20, 'Téléphone trop long').optional(),
  linkedin_url: z.string().trim().url('URL invalide').optional().or(z.literal('')),
  source: z.string().min(1, 'La source est requise'),
});

type CandidateFormData = z.infer<typeof candidateSchema>;

interface CreateCandidateDialogProps {
  jobId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const sources = [
  'LinkedIn',
  'Indeed',
  'Welcome to the Jungle',
  'Cooptation',
  'Site Carrières',
  'Cabinet',
  'Autre',
];

export function CreateCandidateDialog({ jobId, open, onOpenChange }: CreateCandidateDialogProps) {
  const createCandidate = useCreateCandidate();
  const [cvFile, setCvFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors },
  } = useForm<CandidateFormData>({
    resolver: zodResolver(candidateSchema),
    defaultValues: {
      first_name: '',
      last_name: '',
      email: '',
      phone: '',
      linkedin_url: '',
      source: '',
    },
  });

  const selectedSource = watch('source');

  const uploadCV = async (file: File): Promise<string | null> => {
    const fileExt = file.name.split('.').pop();
    const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
    const filePath = `${jobId}/${fileName}`;

    const { error } = await supabase.storage
      .from('cvs')
      .upload(filePath, file);

    if (error) {
      console.error('Upload error:', error);
      throw new Error('Erreur lors de l\'upload du CV');
    }

    // Store only the file path - we'll generate signed URLs on demand
    return filePath;
  };

  const onSubmit = async (data: CandidateFormData) => {
    setIsUploading(true);
    try {
      let cvUrl: string | undefined;

      if (cvFile) {
        cvUrl = (await uploadCV(cvFile)) || undefined;
      }

      createCandidate.mutate(
        {
          job_id: jobId,
          first_name: data.first_name,
          last_name: data.last_name,
          email: data.email,
          phone: data.phone,
          linkedin_url: data.linkedin_url || undefined,
          source: data.source,
          cv_url: cvUrl,
        },
        {
          onSuccess: () => {
            reset();
            setCvFile(null);
            onOpenChange(false);
          },
        }
      );
    } catch (error) {
      console.error('Submit error:', error);
      toast.error('Erreur lors de l\'ajout du candidat');
    } finally {
      setIsUploading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        toast.error('Le fichier ne doit pas dépasser 10 Mo');
        return;
      }
      const allowedTypes = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
      if (!allowedTypes.includes(file.type)) {
        toast.error('Format accepté : PDF ou Word');
        return;
      }
      setCvFile(file);
    }
  };

  const handleClose = () => {
    reset();
    setCvFile(null);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Ajouter un candidat</DialogTitle>
          <DialogDescription>
            Renseignez les informations du candidat et importez son CV.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="first_name">Prénom *</Label>
              <Input
                id="first_name"
                placeholder="Jean"
                {...register('first_name')}
                className={errors.first_name ? 'border-destructive' : ''}
              />
              {errors.first_name && (
                <p className="text-sm text-destructive">{errors.first_name.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="last_name">Nom *</Label>
              <Input
                id="last_name"
                placeholder="Dupont"
                {...register('last_name')}
                className={errors.last_name ? 'border-destructive' : ''}
              />
              {errors.last_name && (
                <p className="text-sm text-destructive">{errors.last_name.message}</p>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">Email *</Label>
            <Input
              id="email"
              type="email"
              placeholder="jean.dupont@email.com"
              {...register('email')}
              className={errors.email ? 'border-destructive' : ''}
            />
            {errors.email && (
              <p className="text-sm text-destructive">{errors.email.message}</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="phone">Téléphone</Label>
              <Input
                id="phone"
                placeholder="+33 6 12 34 56 78"
                {...register('phone')}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="source">Source *</Label>
              <Select
                value={selectedSource}
                onValueChange={(value) => setValue('source', value)}
              >
                <SelectTrigger className={errors.source ? 'border-destructive' : ''}>
                  <SelectValue placeholder="Sélectionner" />
                </SelectTrigger>
                <SelectContent>
                  {sources.map((src) => (
                    <SelectItem key={src} value={src}>
                      {src}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.source && (
                <p className="text-sm text-destructive">{errors.source.message}</p>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="linkedin_url">Profil LinkedIn</Label>
            <Input
              id="linkedin_url"
              placeholder="https://linkedin.com/in/jean-dupont"
              {...register('linkedin_url')}
              className={errors.linkedin_url ? 'border-destructive' : ''}
            />
            {errors.linkedin_url && (
              <p className="text-sm text-destructive">{errors.linkedin_url.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label>CV (PDF ou Word)</Label>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.doc,.docx"
              onChange={handleFileChange}
              className="hidden"
            />
            
            {cvFile ? (
              <div className="flex items-center gap-3 p-3 rounded-lg border border-border bg-muted/50">
                <FileText className="h-8 w-8 text-primary" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{cvFile.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {(cvFile.size / 1024 / 1024).toFixed(2)} Mo
                  </p>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => setCvFile(null)}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            ) : (
              <Button
                type="button"
                variant="outline"
                className="w-full h-20 border-dashed"
                onClick={() => fileInputRef.current?.click()}
              >
                <div className="flex flex-col items-center gap-1">
                  <Upload className="h-5 w-5 text-muted-foreground" />
                  <span className="text-sm text-muted-foreground">
                    Cliquez pour importer un CV
                  </span>
                </div>
              </Button>
            )}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={handleClose}>
              Annuler
            </Button>
            <Button type="submit" disabled={createCandidate.isPending || isUploading}>
              {(createCandidate.isPending || isUploading) && (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              )}
              Ajouter
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

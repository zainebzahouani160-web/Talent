import { useState, useEffect } from 'react';
import { FileText, Loader2, AlertCircle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { supabase } from '@/integrations/supabase/client';

interface CVDownloadCardProps {
  cvPath: string;
  candidateFirstName: string;
  candidateLastName: string;
}

export function CVDownloadCard({ cvPath, candidateFirstName, candidateLastName }: CVDownloadCardProps) {
  const [signedUrl, setSignedUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function getSignedUrl() {
      setIsLoading(true);
      setError(null);
      
      try {
        // Check if cvPath is already a full URL (legacy data) or just a path
        if (cvPath.startsWith('http://') || cvPath.startsWith('https://')) {
          // Legacy public URL - extract the path from it
          const url = new URL(cvPath);
          const pathMatch = url.pathname.match(/\/cvs\/(.+)$/);
          if (pathMatch) {
            const path = decodeURIComponent(pathMatch[1]);
            const { data, error: signError } = await supabase.storage
              .from('cvs')
              .createSignedUrl(path, 3600); // 1 hour expiration
            
            if (signError) throw signError;
            setSignedUrl(data.signedUrl);
          } else {
            // Fallback to original URL if we can't parse it
            setSignedUrl(cvPath);
          }
        } else {
          // New format - just the path
          const { data, error: signError } = await supabase.storage
            .from('cvs')
            .createSignedUrl(cvPath, 3600); // 1 hour expiration
          
          if (signError) throw signError;
          setSignedUrl(data.signedUrl);
        }
      } catch (err) {
        console.error('Error generating signed URL:', err);
        setError('Impossible de charger le CV');
      } finally {
        setIsLoading(false);
      }
    }

    getSignedUrl();
  }, [cvPath]);

  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-base font-semibold flex items-center gap-2">
            <FileText className="h-4 w-4 text-primary" />
            Curriculum Vitae
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4 p-4 rounded-xl border border-dashed border-destructive/30 bg-destructive/5">
            <AlertCircle className="h-6 w-6 text-destructive" />
            <p className="text-sm text-muted-foreground">{error}</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base font-semibold flex items-center gap-2">
          <FileText className="h-4 w-4 text-primary" />
          Curriculum Vitae
        </CardTitle>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="flex items-center justify-center p-4">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        ) : signedUrl ? (
          <a 
            href={signedUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-4 p-4 rounded-xl border border-dashed border-border hover:bg-secondary/50 hover:border-primary/30 transition-all group"
          >
            <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center group-hover:bg-primary/20 transition-colors">
              <FileText className="h-6 w-6 text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-medium truncate">
                CV_{candidateLastName}_{candidateFirstName}.pdf
              </p>
              <p className="text-xs text-muted-foreground">Cliquer pour télécharger</p>
            </div>
          </a>
        ) : null}
      </CardContent>
    </Card>
  );
}

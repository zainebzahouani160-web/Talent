import { useState } from 'react';
import { Search, LogOut, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useAuth } from '@/hooks/useAuth';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import talentlyLogo from '@/assets/talently-logo.png';
import { TrashDialog } from '@/components/trash/TrashDialog';
import { NotificationDropdown } from '@/components/notifications/NotificationDropdown';

interface HeaderProps {
  onSearch?: (query: string) => void;
}

const roleLabels: Record<string, string> = {
  admin: 'Admin',
  rh: 'RH',
  manager: 'Manager',
};

const roleColors: Record<string, string> = {
  admin: 'bg-destructive/10 text-destructive',
  rh: 'bg-primary/10 text-primary',
  manager: 'bg-violet-500/10 text-violet-600',
};

export function Header({ onSearch }: HeaderProps) {
  const { user, profile, roles, signOut } = useAuth();
  const navigate = useNavigate();
  const [isSimulating, setIsSimulating] = useState(false);

  const handleSimulateCandidate = async () => {
    setIsSimulating(true);
    try {
      const { data, error } = await supabase.functions.invoke('simulate-candidate', {
        body: {},
      });

      if (error) {
        console.error('Simulation error:', error);
        toast.error('Erreur lors de la simulation');
        return;
      }

      if (data?.error) {
        toast.error(data.error);
        return;
      }

      toast.success(`Candidature simulée : ${data.candidate.name} pour ${data.candidate.job}`);
    } catch (err) {
      console.error('Simulation error:', err);
      toast.error('Erreur lors de la simulation');
    } finally {
      setIsSimulating(false);
    }
  };

  const getInitials = (name: string | null | undefined, email: string | undefined) => {
    if (name) {
      const parts = name.split(' ');
      return parts.length > 1 
        ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
        : name.substring(0, 2).toUpperCase();
    }
    return email?.substring(0, 2).toUpperCase() || 'U';
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/auth');
  };

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-card">
      <div className="flex h-16 items-center justify-between px-6">
        <div className="flex items-center gap-3 cursor-pointer">
          <img 
            src={talentlyLogo} 
            alt="TalentLy Logo" 
            className="h-8 w-8 object-contain" 
          />
          <span className="text-xl font-semibold tracking-tight">
            TalentLy<span className="text-primary">.</span>
          </span>
        </div>

        <div className="flex flex-1 items-center justify-center px-12">
          <div className="relative w-full max-w-md">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Rechercher candidats, postes..."
              className="h-9 w-full pl-10 text-sm"
              onChange={(e) => onSearch?.(e.target.value)}
            />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className="h-8 text-xs text-muted-foreground hover:text-foreground"
                onClick={handleSimulateCandidate}
                disabled={isSimulating}
              >
                <Zap className={`h-3.5 w-3.5 mr-1 ${isSimulating ? 'animate-pulse' : ''}`} />
                {isSimulating ? 'Simulation...' : '⚡ Simuler'}
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <p>Créer une candidature fictive pour tester les notifications</p>
            </TooltipContent>
          </Tooltip>
          <TrashDialog />
          <NotificationDropdown />
          
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="h-9 gap-2 px-2">
                <Avatar className="h-7 w-7">
                  <AvatarFallback className="bg-primary/10 text-primary text-xs font-medium">
                    {getInitials(profile?.full_name, user?.email)}
                  </AvatarFallback>
                </Avatar>
                <span className="text-sm font-medium hidden sm:inline">
                  {profile?.full_name || user?.email}
                </span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel>
                <div className="flex flex-col space-y-1">
                  <p className="text-sm font-medium">{profile?.full_name || 'Utilisateur'}</p>
                  <p className="text-xs text-muted-foreground">{user?.email}</p>
                  <div className="flex gap-1 mt-1">
                    {roles.map(role => (
                      <Badge key={role} variant="secondary" className={`text-xs ${roleColors[role]}`}>
                        {roleLabels[role]}
                      </Badge>
                    ))}
                  </div>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleSignOut} className="text-destructive focus:text-destructive">
                <LogOut className="h-4 w-4 mr-2" />
                Se déconnecter
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
}

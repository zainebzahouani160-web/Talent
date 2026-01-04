import { forwardRef } from "react";
import { cn } from "@/lib/utils";

interface LoadingScreenProps {
  message?: string;
  className?: string;
}

export const LoadingScreen = forwardRef<HTMLDivElement, LoadingScreenProps>(
  ({ message = "Chargement...", className }, ref) => {
    return (
      <div 
        ref={ref}
        className={cn(
          "min-h-screen bg-background flex flex-col items-center justify-center animate-fade-in",
          className
        )}
      >
        {/* Elegant spinner with pulsing ring */}
        <div className="relative">
          {/* Outer pulsing ring */}
          <div className="absolute inset-0 rounded-full border-2 border-primary/20 animate-ping" 
               style={{ animationDuration: '1.5s' }} />
          
          {/* Middle rotating ring */}
          <div className="relative w-12 h-12 rounded-full border-2 border-transparent border-t-primary border-r-primary/50 animate-spin"
               style={{ animationDuration: '0.8s' }} />
          
          {/* Center dot */}
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-2 h-2 rounded-full bg-primary animate-pulse" />
          </div>
        </div>
        
        {/* Loading text with fade animation */}
        <p className="mt-6 text-sm text-muted-foreground animate-pulse font-medium tracking-wide">
          {message}
        </p>
      </div>
    );
  }
);

LoadingScreen.displayName = "LoadingScreen";
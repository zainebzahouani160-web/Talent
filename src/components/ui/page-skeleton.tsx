import { Skeleton } from "@/components/ui/skeleton";

export function DashboardSkeleton() {
  return (
    <div className="min-h-screen bg-background animate-fade-in">
      {/* Header skeleton */}
      <div className="border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="flex h-16 items-center px-6 gap-4">
          <Skeleton className="h-8 w-32" />
          <div className="flex-1" />
          <Skeleton className="h-9 w-64" />
          <Skeleton className="h-9 w-9 rounded-full" />
        </div>
      </div>
      
      <main className="mx-auto max-w-6xl px-8 py-10">
        {/* Title skeleton */}
        <div className="mb-10 flex items-center justify-between">
          <div>
            <Skeleton className="h-9 w-40 mb-2" />
            <Skeleton className="h-5 w-64" />
          </div>
          <div className="flex items-center gap-4">
            <Skeleton className="h-9 w-48" />
            <Skeleton className="h-9 w-32" />
          </div>
        </div>

        {/* Stats skeleton */}
        <div className="mb-8 grid grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-24 rounded-xl" />
          ))}
        </div>

        {/* Filter skeleton */}
        <div className="mb-6 flex items-center gap-3">
          <Skeleton className="h-6 w-16" />
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-6 w-20" />
          ))}
        </div>

        {/* Cards skeleton */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Skeleton 
              key={i} 
              className="h-40 rounded-xl" 
              style={{ animationDelay: `${i * 50}ms` }}
            />
          ))}
        </div>
      </main>
    </div>
  );
}

export function JobPipelineSkeleton() {
  return (
    <div className="min-h-screen bg-background animate-fade-in">
      {/* Header skeleton */}
      <div className="border-b border-border bg-background/95 backdrop-blur">
        <div className="flex h-16 items-center px-6 gap-4">
          <Skeleton className="h-8 w-32" />
          <div className="flex-1" />
          <Skeleton className="h-9 w-9 rounded-full" />
        </div>
      </div>
      
      <main className="px-6 py-6">
        <Skeleton className="h-8 w-24 mb-4" />
        
        <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <Skeleton className="h-8 w-48" />
              <Skeleton className="h-6 w-16" />
            </div>
            <Skeleton className="h-5 w-64" />
          </div>
          
          <div className="flex items-center gap-3">
            <Skeleton className="h-9 w-64" />
            <Skeleton className="h-9 w-40" />
            <Skeleton className="h-9 w-24" />
            <Skeleton className="h-9 w-40" />
          </div>
        </div>

        {/* Table skeleton */}
        <div className="border rounded-lg">
          <div className="p-4 border-b">
            <Skeleton className="h-10 w-full" />
          </div>
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="p-4 border-b last:border-b-0">
              <Skeleton className="h-12 w-full" />
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}

export function CandidateDetailSkeleton() {
  return (
    <div className="min-h-screen bg-background animate-fade-in">
      {/* Header skeleton */}
      <div className="border-b border-border bg-background/95 backdrop-blur">
        <div className="flex h-16 items-center px-6 gap-4">
          <Skeleton className="h-8 w-32" />
          <div className="flex-1" />
          <Skeleton className="h-9 w-9 rounded-full" />
        </div>
      </div>
      
      <main className="container mx-auto px-6 py-8 max-w-7xl">
        <Skeleton className="h-8 w-24 mb-6" />
        
        <div className="grid lg:grid-cols-5 gap-8">
          {/* Left column */}
          <div className="lg:col-span-2 space-y-6">
            <div className="rounded-xl border bg-card p-8">
              <div className="flex flex-col items-center">
                <Skeleton className="h-28 w-28 rounded-full" />
                <Skeleton className="h-8 w-48 mt-4" />
                <Skeleton className="h-6 w-24 mt-2" />
              </div>
              <div className="mt-6 space-y-3">
                <Skeleton className="h-5 w-full" />
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-5 w-1/2" />
              </div>
            </div>
            
            <div className="rounded-xl border bg-card p-6">
              <Skeleton className="h-6 w-32 mb-4" />
              <div className="space-y-4">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="flex items-center gap-4">
                    <Skeleton className="h-4 w-4 rounded-full" />
                    <Skeleton className="h-4 w-32" />
                  </div>
                ))}
              </div>
            </div>
          </div>
          
          {/* Right column */}
          <div className="lg:col-span-3 space-y-6">
            <div className="rounded-xl border bg-card p-6">
              <Skeleton className="h-6 w-48 mb-4" />
              <div className="space-y-4">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="flex items-center justify-between">
                    <Skeleton className="h-5 w-32" />
                    <Skeleton className="h-6 w-32" />
                  </div>
                ))}
              </div>
            </div>
            
            <div className="rounded-xl border bg-card p-6">
              <Skeleton className="h-6 w-32 mb-4" />
              <Skeleton className="h-32 w-full" />
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

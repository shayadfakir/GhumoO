import React from 'react';

const PageSkeleton: React.FC = () => {
  return (
    <div className="min-h-[80vh] pt-24 pb-16 px-4 animate-pulse">
      <div className="container mx-auto max-w-6xl space-y-8">
        {/* Header Skeleton */}
        <div className="space-y-3">
          <div className="h-4 w-32 bg-white/10 rounded-full" />
          <div className="h-10 w-3/4 max-w-md bg-white/10 rounded-xl" />
          <div className="h-4 w-1/2 max-w-xs bg-white/5 rounded-lg" />
        </div>

        {/* Stats Row Skeleton */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-24 rounded-2xl bg-white/5 border border-white/5 p-4 space-y-2">
              <div className="w-8 h-8 rounded-lg bg-white/10" />
              <div className="h-4 w-20 bg-white/10 rounded" />
            </div>
          ))}
        </div>

        {/* Content Skeleton */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-2 h-96 rounded-2xl bg-white/5 border border-white/5 p-6 space-y-4">
            <div className="h-6 w-48 bg-white/10 rounded-lg" />
            <div className="h-48 w-full bg-white/5 rounded-xl" />
            <div className="h-4 w-3/4 bg-white/5 rounded" />
          </div>
          <div className="h-96 rounded-2xl bg-white/5 border border-white/5 p-6 space-y-4">
            <div className="h-6 w-32 bg-white/10 rounded-lg" />
            <div className="space-y-2">
              {[1, 2, 3, 4, 5].map((j) => (
                <div key={j} className="h-10 w-full bg-white/5 rounded-lg" />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PageSkeleton;

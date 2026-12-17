export function Skeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-4" aria-busy="true" aria-label="Loading">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="animate-pulse">
          <div className="aspect-[3/4] bg-graphite" />
          <div className="mt-3 h-3 w-2/3 bg-graphite" />
          <div className="mt-2 h-3 w-1/3 bg-graphite" />
        </div>
      ))}
    </div>
  );
}

export function EmptyState({ title, text }: { title: string; text?: string }) {
  return (
    <div className="border border-white/10 px-6 py-14 text-center">
      <p className="font-display text-2xl">{title}</p>
      {text && <p className="mt-2 text-sm text-ash">{text}</p>}
    </div>
  );
}

export function ErrorState({ message }: { message: string }) {
  return (
    <div role="alert" className="border border-red-400/30 px-6 py-8 text-center text-sm text-red-300">
      Could not load this section: {message}
    </div>
  );
}

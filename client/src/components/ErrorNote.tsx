import { Button } from './ui/button';

export function ErrorNote({ error, retry }: { error: Error; retry: () => void }) {
  return (
    <div role="alert" className="flex flex-wrap items-center gap-4 rounded-2xl border border-danger/40 bg-card p-5 text-sm">
      <p>{error.message}</p>
      <Button variant="outline" size="sm" onClick={retry}>Try again</Button>
    </div>
  );
}

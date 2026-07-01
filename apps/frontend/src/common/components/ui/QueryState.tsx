import { Button } from './Button';

type QueryErrorProps = {
  message?: string;
  onRetry: () => void;
};

export function QueryError({
  message = 'Something went wrong.',
  onRetry,
}: QueryErrorProps) {
  return (
    <div className="flex flex-col items-start gap-2 px-3 py-4">
      <p className="text-[12px] text-text-secondary">{message}</p>
      <Button variant="secondary" size="xs" onClick={onRetry}>
        Try again
      </Button>
    </div>
  );
}

type QueryErrorPaneProps = {
  message?: string;
  onRetry: () => void;
};

export function QueryErrorPane({
  message = 'Could not load this content.',
  onRetry,
}: QueryErrorPaneProps) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 p-10 text-center">
      <p className="text-[13px] text-text-secondary">{message}</p>
      <Button variant="secondary" size="sm" onClick={onRetry}>
        Try again
      </Button>
    </div>
  );
}

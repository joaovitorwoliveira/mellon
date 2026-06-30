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
      <p className="text-[12px] text-text-muted">{message}</p>
      <button
        type="button"
        onClick={onRetry}
        className="cursor-pointer rounded-[6px] border border-border-default bg-bg-surface px-2.5 py-1 text-[11.5px] text-text-secondary transition-colors hover:bg-bg-elevated hover:text-text-primary"
      >
        Try again
      </button>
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
      <p className="text-[13px] text-text-muted">{message}</p>
      <button
        type="button"
        onClick={onRetry}
        className="cursor-pointer rounded-[7px] border border-border-default bg-bg-surface px-3.5 py-1.5 text-[12.5px] text-text-secondary transition-colors hover:bg-bg-elevated hover:text-text-primary"
      >
        Try again
      </button>
    </div>
  );
}

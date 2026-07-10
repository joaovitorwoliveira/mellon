import { useTranslation } from '@/common/i18n';

import { Button } from './Button';

type QueryErrorProps = {
  message?: string;
  onRetry: () => void;
};

export function QueryError({ message, onRetry }: QueryErrorProps) {
  const { t } = useTranslation();

  return (
    <div className="flex flex-col items-start gap-2 px-3 py-4">
      <p className="text-[12px] text-text-secondary">{message ?? t('errors.generic')}</p>
      <Button variant="secondary" size="xs" onClick={onRetry}>
        {t('common.actions.retry')}
      </Button>
    </div>
  );
}

type QueryErrorPaneProps = {
  message?: string;
  onRetry: () => void;
};

export function QueryErrorPane({ message, onRetry }: QueryErrorPaneProps) {
  const { t } = useTranslation();

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 p-10 text-center">
      <p className="text-[13px] text-text-secondary">{message ?? t('common.loadContentFailed')}</p>
      <Button variant="secondary" size="sm" onClick={onRetry}>
        {t('common.actions.retry')}
      </Button>
    </div>
  );
}

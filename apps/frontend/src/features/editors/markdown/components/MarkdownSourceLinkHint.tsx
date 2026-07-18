import { Kbd } from '@/common/components/ui';
import { useTranslation } from '@/common/i18n';
import { modKeyLabel } from '@/common/utils/platform';

type MarkdownSourceLinkHintProps = {
  visible: boolean;
};

export function MarkdownSourceLinkHint({ visible }: MarkdownSourceLinkHintProps) {
  const { t } = useTranslation();

  if (!visible) return null;

  return (
    <div className="flex flex-none items-center gap-1.5 border-b border-border-subtle px-[22px] py-1.5 text-[11px] text-text-muted">
      <Kbd>{modKeyLabel()}</Kbd>
      <span aria-hidden>+</span>
      <span>{t('editors.markdown.fileLink.sourceClickHint')}</span>
    </div>
  );
}

import { DEV_DOC_TEMPLATES } from '@mellon/shared';

import { CanvasIcon, FileMdIcon, FileTxtIcon, NoteIcon } from '@/common/components/icons';
import { MellonLogo } from '@/common/components/MellonLogo';
import { Button } from '@/common/components/ui';
import { useTranslation, type TranslationKey } from '@/common/i18n';
import { userDisplayName } from '@/common/utils/user-display';
import { useAuth } from '@/features/auth/store/auth.store';
import { FileTypeIcon } from '@/features/explorer/components/FileTypeIcon';
import {
  useCreateFromTemplate,
  useCreateTreeNode,
  useTree,
} from '@/features/explorer/hooks/use-tree';
import { useNavigation } from '@/features/explorer/store/navigation.store';
import type { FileKind } from '@/features/explorer/types/tree.types';
import { devDocTemplateLabelKey } from '@/features/explorer/utils/dev-doc-template-i18n';
import { allFiles } from '@/features/explorer/utils/tree';
import { useAppPrefs } from '@/features/prefs/store/app-prefs.store';

const NEW_USER_WINDOW_MS = 24 * 60 * 60 * 1000;

const FILE_ACTIONS: {
  kind: FileKind;
  labelKey: TranslationKey;
  Icon: typeof FileMdIcon;
}[] = [
  { kind: 'md', labelKey: 'explorer.fileKind.markdown', Icon: FileMdIcon },
  { kind: 'note', labelKey: 'explorer.fileKind.note', Icon: NoteIcon },
  { kind: 'txt', labelKey: 'explorer.fileKind.text', Icon: FileTxtIcon },
  { kind: 'canvas', labelKey: 'explorer.fileKind.canvas', Icon: CanvasIcon },
];

export function EmptyState() {
  const { t } = useTranslation();
  const { data: tree = [] } = useTree();
  const createTreeNode = useCreateTreeNode();
  const createFromTemplate = useCreateFromTemplate();
  const select = useNavigation((s) => s.select);
  const theme = useAppPrefs((s) => s.theme);
  const user = useAuth((s) => s.user);

  const recents = allFiles(tree, t('explorer.tree.rootLabel'))
    .slice(0, 5)
    .map(({ node }) => node);

  const displayName = userDisplayName(user, t('common.fallbackName'));
  const isNewUser = user
    ? Date.now() - new Date(user.createdAt).getTime() < NEW_USER_WINDOW_MS
    : false;
  const greeting = isNewUser
    ? t('editors.emptyState.welcomeNew')
    : t('editors.emptyState.welcomeBack', { name: displayName });

  return (
    <div className="flex flex-1 flex-col items-center justify-center p-10 text-center">
      <div className="mb-[22px] flex h-[56px] w-[56px] items-center justify-center overflow-hidden rounded-[14px] border border-border-subtle bg-bg-surface">
        <MellonLogo size={56} theme={theme} />
      </div>
      <div className="mb-2 text-[19px] font-semibold tracking-[-0.02em]">{greeting}</div>
      <div className="mb-[30px] max-w-[340px] text-[13.5px] leading-relaxed text-text-secondary">
        {t('editors.emptyState.description')}
      </div>

      <div className="mb-10 flex w-[400px] max-w-full flex-col gap-5 text-left">
        <div>
          <div className="mb-2 pl-[2px] font-mono text-[10px] font-medium uppercase tracking-widest text-text-muted">
            {t('editors.emptyState.filesSection')}
          </div>
          <div className="grid grid-cols-2 gap-2">
            {FILE_ACTIONS.map(({ kind, labelKey, Icon }) => (
              <Button
                key={kind}
                variant="secondary"
                size="sm"
                onClick={() => void createTreeNode(kind)}
                className="justify-start gap-[7px]"
              >
                <Icon size={14} className="text-text-secondary" />
                {t(labelKey)}
              </Button>
            ))}
          </div>
        </div>

        <div>
          <div className="mb-2 pl-[2px] font-mono text-[10px] font-medium uppercase tracking-widest text-text-muted">
            {t('editors.emptyState.templatesSection')}
          </div>
          <div className="grid grid-cols-2 gap-2">
            {DEV_DOC_TEMPLATES.map((template) => (
              <Button
                key={template.id}
                variant="secondary"
                size="sm"
                onClick={() => void createFromTemplate(template.id)}
                className="justify-start gap-[7px]"
              >
                <FileMdIcon size={14} className="text-text-secondary" />
                {t(devDocTemplateLabelKey(template.id))}
              </Button>
            ))}
          </div>
        </div>
      </div>

      {recents.length > 0 && (
        <div className="w-[400px] max-w-full text-left">
          <div className="mb-2 pl-[2px] font-mono text-[10px] font-medium uppercase tracking-widest text-text-muted">
            {t('editors.emptyState.recentSection')}
          </div>
          {recents.map((node) => (
            <Button
              key={node.id}
              variant="ghost"
              onClick={() => select(node.id)}
              className="h-[36px] w-full justify-start gap-[10px] px-[10px]"
            >
              <span className="flex flex-none items-center text-text-muted">
                <FileTypeIcon type={node.type} />
              </span>
              <span className="flex-1 text-left text-[13px] text-text-secondary">{node.name}</span>
              <span className="text-[11px] font-normal text-text-muted">{node.edited}</span>
            </Button>
          ))}
        </div>
      )}
    </div>
  );
}

import { useRef, useState } from 'react';

import { MellonLogo } from '@/common/components/MellonLogo';
import { Button } from '@/common/components/ui';
import { useClickOutside } from '@/common/hooks/use-click-outside';
import { useErrorMessage } from '@/common/hooks/use-error-message';
import { useTranslation } from '@/common/i18n';
import { toast } from '@/common/store/toast.store';
import { useNavigation } from '@/features/explorer/store/navigation.store';
import { usePaidPlanInterestDialog } from '@/features/feedback/hooks/use-paid-plan-interest-dialog';
import { useAppPrefs } from '@/features/prefs/store/app-prefs.store';
import { useEntitlements } from '@/features/workspaces/hooks/use-entitlements';
import { useCreateWorkspace, useWorkspaces } from '@/features/workspaces/hooks/use-workspaces';
import { useActiveWorkspace } from '@/features/workspaces/store/active-workspace.store';
import { workspaceRoleLabelKey } from '@/features/workspaces/utils/workspace-role-label';

export function WorkspaceSwitcher() {
  const { t } = useTranslation();
  const errorMessage = useErrorMessage();
  const goHome = useNavigation((s) => s.goHome);
  const setPendingStarterReveal = useNavigation((s) => s.setPendingStarterReveal);
  const theme = useAppPrefs((s) => s.theme);
  const { activeWorkspace, setActiveWorkspace } = useActiveWorkspace();
  const { data: workspaces } = useWorkspaces();
  const createWorkspace = useCreateWorkspace();
  const { personal } = useEntitlements();
  const paidPlanDialog = usePaidPlanInterestDialog();
  const containerRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [createName, setCreateName] = useState('');
  const [creating, setCreating] = useState(false);

  const ownedCount = (workspaces ?? []).filter((ws) => ws.isOwner).length;
  const maxOwned = personal.maxOwnedWorkspaces;
  const canCreate = ownedCount < maxOwned;
  const canOpenDropdown =
    (workspaces?.length ?? 0) >= 1 && ((workspaces?.length ?? 0) > 1 || canCreate);

  useClickOutside([containerRef], () => setOpen(false), open);

  return (
    <>
      <div ref={containerRef} className="relative">
        <div className="flex items-center gap-[10px] py-[13px] pl-[14px] pr-3">
          <Button
            variant="ghost"
            onClick={() => {
              goHome();
              if (canOpenDropdown) setOpen((o) => !o);
            }}
            className="h-auto flex-1 justify-start gap-[10px] p-1"
          >
            <div className="flex h-[26px] w-[26px] flex-none items-center justify-center overflow-hidden rounded-[7px] border border-border-default bg-bg-elevated">
              <MellonLogo theme={theme} />
            </div>
            <div className="min-w-0 text-left">
              <div className="text-[13px] font-semibold leading-tight tracking-[-0.01em] text-text-primary">
                {activeWorkspace?.name ?? t('explorer.tree.rootLabel')}
              </div>
              <div className="text-[11px] font-normal leading-tight text-text-muted">
                {activeWorkspace
                  ? t(workspaceRoleLabelKey(activeWorkspace.role))
                  : t('workspaces.role.member')}
              </div>
            </div>
          </Button>
        </div>

        {open && canOpenDropdown && (
          <div className="absolute left-2 right-2 top-full z-50 rounded-[10px] border border-border-default bg-bg-surface shadow-[var(--shadow-md)]">
            {workspaces?.map((ws) => (
              <Button
                key={ws.id}
                variant="ghost"
                onClick={() => {
                  if (ws.id !== activeWorkspace?.id) goHome();
                  setActiveWorkspace(ws);
                  setOpen(false);
                }}
                className={`h-auto w-full justify-start gap-3 rounded-[8px] px-3 py-2 text-[13px] ${
                  ws.id === activeWorkspace?.id ? 'text-accent' : 'text-text-primary'
                }`}
              >
                <div className="flex h-5 w-5 flex-none items-center justify-center overflow-hidden rounded-[5px] border border-border-default bg-bg-elevated">
                  <MellonLogo size={20} theme={theme} />
                </div>
                <span className="truncate">{ws.name}</span>
                <span className="ml-auto text-[11px] text-text-muted">
                  {t(workspaceRoleLabelKey(ws.role))}
                </span>
              </Button>
            ))}
            <div className="border-t border-border-subtle px-2 py-2">
              {creating ? (
                <form
                  className="flex flex-col gap-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!createName.trim()) return;
                    void createWorkspace
                      .mutateAsync({ name: createName.trim() })
                      .then((workspace) => {
                        setPendingStarterReveal(true);
                        setActiveWorkspace(workspace);
                        setCreating(false);
                        setCreateName('');
                        setOpen(false);
                        goHome();
                      })
                      .catch((err) => {
                        toast.error(errorMessage(err) ?? t('workspaces.createFailed'));
                      });
                  }}
                >
                  <input
                    value={createName}
                    onChange={(e) => setCreateName(e.target.value)}
                    placeholder={t('workspaces.namePlaceholder')}
                    autoFocus
                    className="rounded-[8px] border border-border-default bg-bg-elevated px-2 py-1.5 text-[13px]"
                  />
                  {createWorkspace.error && (
                    <p className="text-[11px] text-danger-fg">
                      {errorMessage(createWorkspace.error)}
                    </p>
                  )}
                  <Button type="submit" size="sm" disabled={createWorkspace.isPending}>
                    {t('common.actions.create')}
                  </Button>
                </form>
              ) : canCreate ? (
                <Button
                  variant="ghost"
                  onClick={() => setCreating(true)}
                  className="h-auto w-full justify-start rounded-[8px] px-3 py-2 text-[13px] text-text-secondary"
                >
                  {t('workspaces.createWorkspace')}
                </Button>
              ) : (
                <div className="px-3 py-2 text-[12px] text-text-muted">
                  <p>{t('workspaces.ownedLimitReached', { count: maxOwned })}</p>
                  <button
                    type="button"
                    onClick={() => paidPlanDialog.show('owned workspaces')}
                    className="mt-1 text-accent hover:underline"
                  >
                    {t('explorer.tree.needMore')}
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
      {paidPlanDialog.dialog}
    </>
  );
}

import { useState } from 'react';

import { ConfirmDialog } from '@/common/components/ConfirmDialog';
import { Button, Field, FormError } from '@/common/components/ui';
import { useErrorMessage } from '@/common/hooks/use-error-message';
import { useTranslation } from '@/common/i18n';
import { toast } from '@/common/store/toast.store';
import { useNavigation } from '@/features/explorer/store/navigation.store';
import { usePaidPlanInterestDialog } from '@/features/feedback/hooks/use-paid-plan-interest-dialog';

import { useEntitlements } from '../hooks/use-entitlements';
import {
  useCreateWorkspace,
  useDeleteWorkspace,
  useLeaveWorkspace,
  useWorkspaces,
} from '../hooks/use-workspaces';
import { useActiveWorkspace } from '../store/active-workspace.store';
import { workspaceRoleLabelKey } from '../utils/workspace-role-label';

export function WorkspaceSection() {
  const { t } = useTranslation();
  const errorMessage = useErrorMessage();
  const { activeWorkspace, setActiveWorkspace } = useActiveWorkspace();
  const { data: workspaces } = useWorkspaces();
  const leaveWorkspace = useLeaveWorkspace();
  const deleteWorkspace = useDeleteWorkspace();
  const createWorkspace = useCreateWorkspace();
  const { personal } = useEntitlements();
  const paidPlanDialog = usePaidPlanInterestDialog();
  const goHome = useNavigation((s) => s.goHome);
  const setPendingStarterReveal = useNavigation((s) => s.setPendingStarterReveal);
  const [leaveOpen, setLeaveOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createName, setCreateName] = useState('');

  const isOwner = activeWorkspace?.isOwner ?? false;
  const ownedCount = (workspaces ?? []).filter((ws) => ws.isOwner).length;
  const maxOwned = personal.maxOwnedWorkspaces;
  const atCap = ownedCount >= maxOwned;

  const handleSwitch = (workspaceId: string) => {
    const target = workspaces?.find((ws) => ws.id === workspaceId);
    if (!target || target.id === activeWorkspace?.id) return;
    setActiveWorkspace(target);
    goHome();
  };

  const confirmLeave = async () => {
    setLeaveOpen(false);
    if (!activeWorkspace) return;
    try {
      await leaveWorkspace.mutateAsync(activeWorkspace.id);
      toast.success(t('workspaces.leftWorkspace', { name: activeWorkspace.name }));
    } catch (err) {
      toast.error(errorMessage(err) ?? t('workspaces.leaveFailed'));
    }
  };

  const confirmDelete = async () => {
    setDeleteOpen(false);
    if (!activeWorkspace) return;
    try {
      await deleteWorkspace.mutateAsync(activeWorkspace.id);
      toast.success(t('workspaces.deletedWorkspace', { name: activeWorkspace.name }));
      goHome();
    } catch (err) {
      toast.error(errorMessage(err) ?? t('workspaces.deleteFailed'));
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createName.trim()) return;
    try {
      const workspace = await createWorkspace.mutateAsync({ name: createName.trim() });
      setPendingStarterReveal(true);
      setActiveWorkspace(workspace);
      setCreating(false);
      setCreateName('');
      goHome();
    } catch (err) {
      toast.error(errorMessage(err) ?? t('workspaces.createFailed'));
    }
  };

  return (
    <>
      <div className="mb-1 text-[18px] font-semibold tracking-[-0.01em]">
        {t('workspaces.section.title')}
      </div>
      <div className="mb-[30px] text-[13px] text-text-secondary">
        {t('workspaces.section.description')}
      </div>

      <div className="mb-8">
        <div className="mb-1 text-[13px] font-medium">{t('workspaces.section.yourWorkspaces')}</div>
        <div className="mb-3 text-[12px] text-text-secondary">
          {t('workspaces.section.ownedCount', { count: ownedCount, max: maxOwned })}
        </div>
        <div className="overflow-hidden rounded-[10px] border border-border-subtle">
          {(workspaces ?? []).map((ws) => {
            const isActive = ws.id === activeWorkspace?.id;
            return (
              <div
                key={ws.id}
                className="flex items-center justify-between gap-3 border-b border-border-subtle bg-bg-surface px-4 py-3 last:border-b-0"
              >
                <div className="min-w-0">
                  <div className="truncate text-[13px] font-medium text-text-primary">
                    {ws.name}
                  </div>
                  <div className="text-[12px] text-text-muted">
                    {t(workspaceRoleLabelKey(ws.role))}
                    {isActive ? ` · ${t('workspaces.section.current')}` : ''}
                  </div>
                </div>
                {!isActive && (
                  <Button size="sm" variant="secondary" onClick={() => handleSwitch(ws.id)}>
                    {t('workspaces.section.switch')}
                  </Button>
                )}
              </div>
            );
          })}
        </div>

        <div className="mt-3">
          {creating ? (
            <form onSubmit={handleCreate} className="flex flex-col gap-2">
              <Field
                label={t('workspaces.namePlaceholder')}
                type="text"
                value={createName}
                onChange={(e) => setCreateName(e.target.value)}
                placeholder={t('workspaces.section.nameExample')}
                autoFocus
                required
              />
              {createWorkspace.error ? (
                <FormError>{errorMessage(createWorkspace.error)}</FormError>
              ) : null}
              <div className="flex gap-2">
                <Button type="submit" size="sm" disabled={createWorkspace.isPending}>
                  {createWorkspace.isPending
                    ? t('workspaces.section.creating')
                    : t('workspaces.createWorkspace')}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    setCreating(false);
                    setCreateName('');
                  }}
                >
                  {t('common.actions.cancel')}
                </Button>
              </div>
            </form>
          ) : atCap ? (
            <div className="text-[12px] text-text-muted">
              <p>{t('workspaces.ownedLimitReached', { count: maxOwned })}</p>
              <button
                type="button"
                onClick={() => paidPlanDialog.show('owned workspaces')}
                className="mt-1 text-accent hover:underline"
              >
                {t('explorer.tree.needMore')}
              </button>
            </div>
          ) : (
            <Button size="sm" variant="secondary" onClick={() => setCreating(true)}>
              {t('workspaces.createWorkspace')}
            </Button>
          )}
        </div>
      </div>

      {activeWorkspace && !isOwner && (
        <div>
          <div className="mb-3 text-[13px] font-medium">{t('workspaces.section.membership')}</div>
          <div className="flex items-start justify-between gap-4 rounded-[10px] border border-border-subtle bg-bg-surface px-4 py-3">
            <div className="min-w-0 flex-1 text-[13px] text-text-secondary">
              {t('workspaces.section.membershipPrefix', {
                role: t(workspaceRoleLabelKey(activeWorkspace.role)).toLowerCase(),
              })}{' '}
              <strong className="text-text-primary">{activeWorkspace.name}</strong>.{' '}
              {t('workspaces.section.membershipSuffix')}
            </div>
            <Button
              size="sm"
              variant="danger"
              className="shrink-0 whitespace-nowrap"
              onClick={() => setLeaveOpen(true)}
              disabled={leaveWorkspace.isPending}
            >
              {t('workspaces.section.leave')}
            </Button>
          </div>
        </div>
      )}

      {activeWorkspace && isOwner && (
        <div>
          <div className="mb-3 text-[13px] font-medium">{t('workspaces.section.danger')}</div>
          <div className="flex items-start justify-between gap-4 rounded-[10px] border border-border-subtle bg-bg-surface px-4 py-3">
            <div className="min-w-0 flex-1 text-[13px] text-text-secondary">
              {t('workspaces.section.deletePrefix')}{' '}
              <strong className="text-text-primary">{activeWorkspace.name}</strong>.{' '}
              {t('workspaces.section.deleteSuffix')}
            </div>
            <Button
              size="sm"
              variant="danger"
              className="shrink-0 whitespace-nowrap"
              onClick={() => setDeleteOpen(true)}
              disabled={deleteWorkspace.isPending}
            >
              {t('workspaces.section.delete')}
            </Button>
          </div>
        </div>
      )}

      {leaveOpen && activeWorkspace && (
        <ConfirmDialog
          title={t('workspaces.section.leaveTitle')}
          message={t('workspaces.section.leaveMessage', { name: activeWorkspace.name })}
          confirmLabel={t('workspaces.section.leave')}
          variant="danger"
          onConfirm={() => void confirmLeave()}
          onCancel={() => setLeaveOpen(false)}
        />
      )}
      {deleteOpen && activeWorkspace && (
        <ConfirmDialog
          title={t('workspaces.section.deleteTitle')}
          message={t('workspaces.section.deleteMessage', { name: activeWorkspace.name })}
          confirmLabel={t('workspaces.section.delete')}
          variant="danger"
          onConfirm={() => void confirmDelete()}
          onCancel={() => setDeleteOpen(false)}
        />
      )}
      {paidPlanDialog.dialog}
    </>
  );
}

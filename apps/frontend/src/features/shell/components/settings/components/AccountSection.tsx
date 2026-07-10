import { useEffect, useRef, useState } from 'react';

import { queryClient } from '@/common/api/query-client';
import { Button, Input, Label, ReadOnlyField } from '@/common/components/ui';
import { UserAvatar } from '@/common/components/UserAvatar';
import { toast } from '@/common/store/toast.store';
import { toErrorMessage } from '@/common/utils/error';
import { userDisplayName } from '@/common/utils/user-display';
import { uploadAvatarFile } from '@/features/auth/api/avatar.api';
import {
  useRequestEmailChange,
  useSetPassword,
  useUpdateProfile,
} from '@/features/auth/hooks/use-auth';
import { useAuth } from '@/features/auth/store/auth.store';
import { createAvatarPreviewUrl } from '@/features/auth/utils/avatar';
import { usePaidPlanInterestDialog } from '@/features/feedback/hooks/use-paid-plan-interest-dialog';

import { SectionTitle } from './SectionTitle';
import { SettingsSaveBar } from './SettingsSaveBar';

export function AccountSection() {
  const user = useAuth((s) => s.user);
  const setUser = useAuth((s) => s.setUser);
  const updateProfile = useUpdateProfile();
  const requestEmailChange = useRequestEmailChange();
  const setPassword = useSetPassword();
  const paidPlanDialog = usePaidPlanInterestDialog();
  const fileRef = useRef<HTMLInputElement>(null);
  const previewUrlRef = useRef<string | null>(null);
  const [draftName, setDraftName] = useState(user?.name ?? '');
  const [draftAvatarPreview, setDraftAvatarPreview] = useState<string | null>(
    user?.avatarUrl ?? null,
  );
  const [draftAvatarFile, setDraftAvatarFile] = useState<File | null>(null);
  const [avatarCleared, setAvatarCleared] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [emailFormOpen, setEmailFormOpen] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const [emailCurrentPassword, setEmailCurrentPassword] = useState('');
  const [emailSentTo, setEmailSentTo] = useState<string | null>(null);
  const [passwordCurrent, setPasswordCurrent] = useState('');
  const [passwordNew, setPasswordNew] = useState('');
  const [passwordError, setPasswordError] = useState<string | null>(null);

  const revokePreview = () => {
    if (previewUrlRef.current?.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrlRef.current);
    }
    previewUrlRef.current = null;
  };

  useEffect(() => {
    setDraftName(user?.name ?? '');
    revokePreview();
    setDraftAvatarPreview(user?.avatarUrl ?? null);
    setDraftAvatarFile(null);
    setAvatarCleared(false);
    setError(null);
    if (fileRef.current) fileRef.current.value = '';
  }, [user?.name, user?.avatarUrl]);

  useEffect(() => () => revokePreview(), []);

  const savedName = user?.name ?? '';
  const savedAvatarUrl = user?.avatarUrl ?? null;
  const nameDirty = draftName.trim() !== savedName.trim();
  const avatarDirty =
    draftAvatarFile !== null || avatarCleared || draftAvatarPreview !== savedAvatarUrl;
  const dirty = nameDirty || avatarDirty;

  const reset = () => {
    setDraftName(savedName);
    revokePreview();
    setDraftAvatarPreview(savedAvatarUrl);
    setDraftAvatarFile(null);
    setAvatarCleared(false);
    setError(null);
    if (fileRef.current) fileRef.current.value = '';
  };

  const save = async () => {
    if (!dirty) return;
    setError(null);
    try {
      if (draftAvatarFile) {
        const updated = await uploadAvatarFile(draftAvatarFile);
        setUser(updated);
        queryClient.setQueryData(['auth', 'me'], updated);
        revokePreview();
        setDraftAvatarFile(null);
        setAvatarCleared(false);
      } else if (avatarCleared) {
        await updateProfile.mutateAsync({ avatarKey: null });
        setAvatarCleared(false);
      }

      if (nameDirty) {
        await updateProfile.mutateAsync({ name: draftName.trim() });
      }

      toast.success('Profile updated');
    } catch (err) {
      setError(toErrorMessage(err));
    }
  };

  const onAvatarPick = (file: File | undefined) => {
    if (!file) return;
    setError(null);
    if (fileRef.current) fileRef.current.value = '';
    try {
      revokePreview();
      const preview = createAvatarPreviewUrl(file);
      previewUrlRef.current = preview;
      setDraftAvatarPreview(preview);
      setDraftAvatarFile(file);
      setAvatarCleared(false);
    } catch (err) {
      setError(toErrorMessage(err));
    }
  };

  const submitEmailChange = async () => {
    try {
      await requestEmailChange.mutateAsync({
        newEmail,
        currentPassword: user?.hasPassword ? emailCurrentPassword : undefined,
      });
      setEmailSentTo(newEmail);
      setEmailFormOpen(false);
      setNewEmail('');
      setEmailCurrentPassword('');
      toast.success('Verification link sent');
    } catch (err) {
      toast.error(toErrorMessage(err) ?? 'Could not request email change');
    }
  };

  const submitPassword = async () => {
    setPasswordError(null);
    try {
      await setPassword.mutateAsync({
        currentPassword: user?.hasPassword ? passwordCurrent : undefined,
        newPassword: passwordNew,
      });
      setPasswordCurrent('');
      setPasswordNew('');
      toast.success(user?.hasPassword ? 'Password updated' : 'Password set');
    } catch (err) {
      setPasswordError(toErrorMessage(err) ?? 'Could not update password');
    }
  };

  const email = user?.email ?? '';
  const plan = user?.plan === 'PAID' ? 'Paid plan' : 'Free plan';
  const previewUser = user
    ? { ...user, name: draftName || user.name, avatarUrl: draftAvatarPreview }
    : null;
  const githubLinked = user?.oauthProviders.includes('GITHUB') ?? false;

  return (
    <>
      <SectionTitle title="Account" subtitle="Update your profile, then save when you're ready." />
      <div className="mb-[30px] flex items-center gap-4">
        <UserAvatar user={previewUser} size={56} />
        <div className="flex flex-col gap-2">
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => void onAvatarPick(e.target.files?.[0])}
          />
          <Button
            variant="secondary"
            size="sm"
            onClick={() => fileRef.current?.click()}
            disabled={updateProfile.isPending}
          >
            Choose photo
          </Button>
          {(draftAvatarPreview || savedAvatarUrl) && (
            <Button
              variant="ghost"
              size="sm"
              className="h-auto justify-start p-0 text-[12px] text-text-muted hover:bg-transparent hover:text-text-secondary"
              onClick={() => {
                revokePreview();
                setDraftAvatarPreview(null);
                setDraftAvatarFile(null);
                setAvatarCleared(true);
              }}
              disabled={updateProfile.isPending}
            >
              Remove photo
            </Button>
          )}
        </div>
      </div>
      <div className="flex max-w-[380px] flex-col gap-[18px]">
        <div>
          <Label>Display name</Label>
          <Input
            inputSize="md"
            value={draftName}
            onChange={(e) => {
              setDraftName(e.target.value);
              setError(null);
            }}
            placeholder={userDisplayName(user)}
            maxLength={100}
          />
        </div>
        <div>
          <Label>Email</Label>
          {emailSentTo ? (
            <ReadOnlyField title="Verification sent">
              Check {emailSentTo} for a confirmation link.
            </ReadOnlyField>
          ) : emailFormOpen ? (
            <div className="space-y-3 rounded-[10px] border border-border-subtle bg-bg-surface p-4">
              <Input
                type="email"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="new@email.com"
              />
              {user?.hasPassword && (
                <Input
                  type="password"
                  value={emailCurrentPassword}
                  onChange={(e) => setEmailCurrentPassword(e.target.value)}
                  placeholder="Current password"
                />
              )}
              <div className="flex gap-2">
                <Button
                  size="sm"
                  onClick={() => void submitEmailChange()}
                  disabled={requestEmailChange.isPending}
                >
                  Send verification link
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setEmailFormOpen(false)}>
                  Cancel
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-3">
              <ReadOnlyField title="Email">{email}</ReadOnlyField>
              <Button size="sm" variant="secondary" onClick={() => setEmailFormOpen(true)}>
                Change email
              </Button>
            </div>
          )}
        </div>
        <div>
          <Label>{user?.hasPassword ? 'Password' : 'Set a password'}</Label>
          <div className="space-y-3 rounded-[10px] border border-border-subtle bg-bg-surface p-4">
            {user?.hasPassword && (
              <Input
                type="password"
                value={passwordCurrent}
                onChange={(e) => setPasswordCurrent(e.target.value)}
                placeholder="Current password"
              />
            )}
            <Input
              type="password"
              value={passwordNew}
              onChange={(e) => setPasswordNew(e.target.value)}
              placeholder={user?.hasPassword ? 'New password' : 'Password'}
            />
            {passwordError ? <p className="text-[12px] text-red-400">{passwordError}</p> : null}
            <Button
              size="sm"
              onClick={() => void submitPassword()}
              disabled={setPassword.isPending || passwordNew.length < 8}
            >
              {user?.hasPassword ? 'Update password' : 'Set password'}
            </Button>
          </div>
        </div>
        <div>
          <Label>Connected accounts</Label>
          <ReadOnlyField title="GitHub">
            {githubLinked ? 'Connected' : 'Not connected — sign in with GitHub to link'}
          </ReadOnlyField>
        </div>
        <div className="flex items-center justify-between rounded-[10px] border border-border-subtle bg-bg-surface p-4">
          <div>
            <div className="text-[13px] font-medium">{plan}</div>
            <div className="mt-[2px] text-[11.5px] text-text-muted">
              {user?.plan === 'PAID' ? 'Full access' : 'Basic access'}
            </div>
          </div>
          {user?.plan === 'FREE' && (
            <Button size="sm" onClick={() => paidPlanDialog.show('account upgrade')}>
              Upgrade
            </Button>
          )}
        </div>
      </div>
      <SettingsSaveBar
        dirty={dirty}
        saving={updateProfile.isPending}
        error={error}
        onSave={() => void save()}
        onReset={reset}
      />
      {paidPlanDialog.dialog}
    </>
  );
}

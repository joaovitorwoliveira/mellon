import { useEffect, useRef, useState } from 'react';

import { queryClient } from '@/common/api/query-client';
import { Button, Input, Label, ReadOnlyField } from '@/common/components/ui';
import { toast } from '@/common/store/toast.store';
import { toErrorMessage } from '@/common/utils/error';
import { userDisplayName } from '@/common/utils/user-display';
import { UserAvatar } from '@/common/components/UserAvatar';
import { uploadAvatarFile } from '@/features/auth/api/avatar.api';
import { useUpdateProfile } from '@/features/auth/hooks/use-auth';
import { useAuth } from '@/features/auth/store/auth.store';
import { createAvatarPreviewUrl } from '@/features/auth/utils/avatar';

import { SectionTitle } from './SectionTitle';
import { SettingsSaveBar } from './SettingsSaveBar';

export function AccountSection() {
  const user = useAuth((s) => s.user);
  const setUser = useAuth((s) => s.setUser);
  const updateProfile = useUpdateProfile();
  const fileRef = useRef<HTMLInputElement>(null);
  const previewUrlRef = useRef<string | null>(null);
  const [draftName, setDraftName] = useState(user?.name ?? '');
  const [draftAvatarPreview, setDraftAvatarPreview] = useState<string | null>(
    user?.avatarUrl ?? null,
  );
  const [draftAvatarFile, setDraftAvatarFile] = useState<File | null>(null);
  const [avatarCleared, setAvatarCleared] = useState(false);
  const [error, setError] = useState<string | null>(null);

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

  const email = user?.email ?? '';
  const plan = user?.plan === 'PAID' ? 'Paid plan' : 'Free plan';
  const previewUser = user
    ? { ...user, name: draftName || user.name, avatarUrl: draftAvatarPreview }
    : null;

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
          <ReadOnlyField title="Email changes are not available yet">{email}</ReadOnlyField>
        </div>
        <div className="flex items-center justify-between rounded-[10px] border border-border-subtle bg-bg-surface p-4">
          <div>
            <div className="text-[13px] font-medium">{plan}</div>
            <div className="mt-[2px] text-[11.5px] text-text-muted">
              {user?.plan === 'PAID' ? 'Full access' : 'Basic access'}
            </div>
          </div>
          {user?.plan === 'FREE' && (
            <Button size="sm">Upgrade</Button>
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
    </>
  );
}

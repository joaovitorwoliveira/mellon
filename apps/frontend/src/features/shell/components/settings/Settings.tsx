import { useEffect, useRef, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';

import { queryClient } from '@/common/api/query-client';
import { ConfirmDialog } from '@/common/components/ConfirmDialog';
import { ChevronLeftIcon, CloseIcon } from '@/common/components/icons';
import { MellonLogo } from '@/common/components/MellonLogo';
import { Kbd } from '@/common/components/ui/primitives';
import { Tooltip } from '@/common/components/ui/Tooltip';
import { UserAvatar } from '@/common/components/UserAvatar';
import { toast } from '@/common/store/toast.store';
import { toErrorMessage } from '@/common/utils/error';
import { modKeyLabel } from '@/common/utils/platform';
import { userDisplayName } from '@/common/utils/user-display';
import { uploadAvatarFile } from '@/features/auth/api/avatar.api';
import { useLogout, useUpdateProfile } from '@/features/auth/hooks/use-auth';
import { useAuth } from '@/features/auth/store/auth.store';
import { createAvatarPreviewUrl } from '@/features/auth/utils/avatar';
import { LINE_HEIGHT_RATIO } from '@/features/editors/shared/utils/editor-metrics';
import { accents } from '@/features/prefs/constants/accents';
import { about, getShortcutGroups, settingsNav } from '@/features/prefs/constants/settings';
import {
  MAX_EDITOR_SIZE,
  MIN_EDITOR_SIZE,
  useAppPrefs,
} from '@/features/prefs/store/app-prefs.store';
import type { AccentKey, SettingsSection, Theme } from '@/features/prefs/types/app-prefs.types';
import { useSettingsNavigation } from '@/features/shell/hooks/use-settings-navigation';
import {
  isBareSettingsPath,
  settingsPath,
  settingsSectionFromPath,
} from '@/common/utils/settings-path';
import { MembersSection } from '@/features/workspaces/components/MembersSection';
import { useActiveWorkspace } from '@/features/workspaces/store/active-workspace.store';

import { RoadmapSection } from './RoadmapSection';
import { SettingsSaveBar } from './SettingsSaveBar';

function SectionTitle({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <>
      <div className="mb-1 text-[18px] font-semibold tracking-[-0.01em]">{title}</div>
      <div className="mb-[30px] text-[13px] text-text-secondary">{subtitle}</div>
    </>
  );
}

function AccountSection() {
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
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={updateProfile.isPending}
            className="h-8 cursor-pointer rounded-[7px] border border-border-default bg-bg-surface px-[14px] text-[12.5px] font-medium text-text-primary transition-colors hover:bg-bg-elevated disabled:cursor-not-allowed disabled:opacity-60"
          >
            Choose photo
          </button>
          {(draftAvatarPreview || savedAvatarUrl) && (
            <button
              type="button"
              onClick={() => {
                revokePreview();
                setDraftAvatarPreview(null);
                setDraftAvatarFile(null);
                setAvatarCleared(true);
              }}
              disabled={updateProfile.isPending}
              className="cursor-pointer border-none bg-transparent p-0 text-left text-[12px] text-text-muted transition-colors hover:text-text-secondary disabled:opacity-60"
            >
              Remove photo
            </button>
          )}
        </div>
      </div>
      <div className="flex max-w-[380px] flex-col gap-[18px]">
        <div>
          <div className="mb-[7px] text-[12px] text-text-muted">Display name</div>
          <input
            value={draftName}
            onChange={(e) => {
              setDraftName(e.target.value);
              setError(null);
            }}
            placeholder={userDisplayName(user)}
            maxLength={100}
            className="h-[36px] w-full rounded-lg border border-border-default bg-bg-surface px-3 text-[13.5px] text-text-primary outline-none focus:border-accent-border"
          />
        </div>
        <div>
          <div className="mb-[7px] text-[12px] text-text-muted">Email</div>
          <div
            className="flex h-[36px] items-center rounded-lg border border-border-default bg-bg-elevated px-3 text-[13.5px] text-text-muted"
            title="Email changes are not available yet"
          >
            {email}
          </div>
        </div>
        <div className="flex items-center justify-between rounded-[10px] border border-border-subtle bg-bg-surface p-4">
          <div>
            <div className="text-[13px] font-medium">{plan}</div>
            <div className="mt-[2px] text-[11.5px] text-text-muted">
              {user?.plan === 'PAID' ? 'Full access' : 'Basic access'}
            </div>
          </div>
          {user?.plan === 'FREE' && (
            <button
              type="button"
              className="h-8 cursor-pointer rounded-[7px] border-none bg-accent px-[14px] text-[12.5px] font-medium text-accent-fg transition-colors hover:opacity-90"
            >
              Upgrade
            </button>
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

function AppearanceSection() {
  const savedTheme = useAppPrefs((s) => s.theme);
  const savedAccent = useAppPrefs((s) => s.accent);
  const setTheme = useAppPrefs((s) => s.setTheme);
  const setAccent = useAppPrefs((s) => s.setAccent);

  const [draftTheme, setDraftTheme] = useState<Theme>(savedTheme);
  const [draftAccent, setDraftAccent] = useState<AccentKey>(savedAccent);

  useEffect(() => {
    setDraftTheme(savedTheme);
    setDraftAccent(savedAccent);
  }, [savedTheme, savedAccent]);

  const dirty = draftTheme !== savedTheme || draftAccent !== savedAccent;

  const reset = () => {
    setDraftTheme(savedTheme);
    setDraftAccent(savedAccent);
  };

  const save = () => {
    setTheme(draftTheme);
    setAccent(draftAccent);
    toast.success('Appearance updated');
  };

  return (
    <>
      <SectionTitle
        title="Appearance"
        subtitle="Preview your choices below, then save to apply across Mellon."
      />
      <div
        data-theme={draftTheme}
        data-accent={draftAccent}
        className="mb-8 rounded-[11px] border border-border-subtle bg-bg-base p-5"
      >
        <div className="mb-3 text-[12px] font-medium text-text-muted">Preview</div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            className="h-8 cursor-default rounded-[7px] border-none bg-accent px-4 text-[12.5px] font-medium text-accent-fg"
          >
            Primary action
          </button>
          <span className="rounded-md bg-accent-subtle px-3 py-1.5 text-[12px] text-accent">
            Selected item
          </span>
          <span className="text-[13px] text-text-secondary">Body text sample</span>
        </div>
      </div>
      <div className="mb-8">
        <div className="mb-3 text-[13px] font-medium">Theme</div>
        <div className="inline-flex gap-1 rounded-[9px] border border-border-subtle bg-bg-surface p-1">
          {(['dark', 'light'] as const).map((value) => {
            const active = draftTheme === value;
            return (
              <button
                key={value}
                type="button"
                onClick={() => setDraftTheme(value)}
                className={`h-[30px] cursor-pointer rounded-md px-4 text-[12.5px] font-medium capitalize transition-colors ${
                  active
                    ? 'border border-border-default bg-bg-elevated text-text-primary'
                    : 'border border-transparent bg-transparent text-text-secondary'
                }`}
              >
                {value}
              </button>
            );
          })}
        </div>
      </div>
      <div>
        <div className="mb-1 text-[13px] font-medium">Accent color</div>
        <div className="mb-4 text-[12px] text-text-muted">
          One discreet signal color, used across selections and actions.
        </div>
        <div className="flex flex-wrap gap-[14px]">
          {accents.map(({ key, hex }) => {
            const active = draftAccent === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setDraftAccent(key)}
                aria-label={key}
                aria-pressed={active}
                className="h-[26px] w-[26px] cursor-pointer rounded-full border-none p-0"
                style={{
                  background: hex,
                  boxShadow: active
                    ? `0 0 0 2px var(--bg-base), 0 0 0 4px ${hex}`
                    : '0 0 0 1px var(--border-default)',
                }}
              />
            );
          })}
        </div>
      </div>
      <SettingsSaveBar dirty={dirty} onSave={save} onReset={reset} />
    </>
  );
}

function KeyboardSection() {
  const mod = modKeyLabel();
  const shortcutGroups = getShortcutGroups();

  return (
    <>
      <SectionTitle
        title="Keyboard shortcuts"
        subtitle="A small set of globals; everything else lives in the command palette."
      />
      <p className="mb-6 max-w-[480px] text-[13px] leading-relaxed text-text-secondary">
        Create notes, text files, canvases, and folders from the command palette (
        <span className="font-mono text-[12px] text-text-muted">{mod}K</span>
        ). Type &quot;new&quot; to see the options.
      </p>
      <div className="flex flex-col gap-6">
        {shortcutGroups.map((group) => (
          <div key={group.name}>
            <div className="mb-2 pl-[2px] font-mono text-[10px] font-medium uppercase tracking-widest text-text-muted">
              {group.name}
            </div>
            <div className="overflow-hidden rounded-[11px] border border-border-subtle">
              {group.items.map((s) => (
                <div
                  key={s.label}
                  className="flex h-[46px] items-center justify-between border-b border-border-subtle bg-bg-surface px-4 last:border-b-0"
                >
                  <span className="text-[13px] text-text-secondary">{s.label}</span>
                  <span className="flex gap-[5px]">
                    {s.keys.map((k, i) => (
                      <span
                        key={i}
                        className="flex h-[22px] min-w-[22px] items-center justify-center rounded-[5px] border border-border-default bg-bg-elevated px-[6px] font-mono text-[11px] text-text-secondary"
                      >
                        {k}
                      </span>
                    ))}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

function EditorSection() {
  const savedMono = useAppPrefs((s) => s.editorMono);
  const savedSize = useAppPrefs((s) => s.editorSize);
  const setEditorMono = useAppPrefs((s) => s.setEditorMono);
  const setEditorSize = useAppPrefs((s) => s.setEditorSize);

  const [draftMono, setDraftMono] = useState(savedMono);
  const [draftSize, setDraftSize] = useState(savedSize);

  useEffect(() => {
    setDraftMono(savedMono);
    setDraftSize(savedSize);
  }, [savedMono, savedSize]);

  const dirty = draftMono !== savedMono || draftSize !== savedSize;

  const reset = () => {
    setDraftMono(savedMono);
    setDraftSize(savedSize);
  };

  const save = () => {
    setEditorMono(draftMono);
    setEditorSize(draftSize);
    toast.success('Editor preferences updated');
  };

  const previewStyle = {
    fontSize: `${draftSize}px`,
    lineHeight: LINE_HEIGHT_RATIO,
  };

  return (
    <>
      <SectionTitle title="Editor" subtitle="Adjust how text reads while you write, then save." />
      <div className="flex max-w-[420px] flex-col gap-[26px]">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-[13px] font-medium">Interface font</div>
            <div className="mt-[2px] text-[11.5px] text-text-muted">Used across the app</div>
          </div>
          <div className="flex h-[34px] items-center gap-2 rounded-lg border border-border-default bg-bg-surface px-3 text-[13px] text-text-muted">
            Geist
          </div>
        </div>
        <div>
          <div className="mb-3 flex items-center justify-between">
            <div className="text-[13px] font-medium">Font size</div>
            <div className="font-mono text-[12px] text-text-secondary">{draftSize}px</div>
          </div>
          <input
            type="range"
            min={MIN_EDITOR_SIZE}
            max={MAX_EDITOR_SIZE}
            step={1}
            value={draftSize}
            onChange={(e) => setDraftSize(Number(e.target.value))}
            className="w-full"
            style={{ accentColor: 'var(--accent)' }}
          />
        </div>
        <div className="flex items-center justify-between">
          <div>
            <div className="text-[13px] font-medium">Monospace for code</div>
            <div className="mt-[2px] text-[11.5px] text-text-muted">
              JetBrains Mono in code blocks
            </div>
          </div>
          <button
            type="button"
            onClick={() => setDraftMono((v) => !v)}
            aria-pressed={draftMono}
            className={`relative h-[22px] w-[38px] flex-none cursor-pointer rounded-full border-none transition-colors ${
              draftMono ? 'bg-accent' : 'bg-border-default'
            }`}
          >
            <span
              className="absolute left-[3px] top-[3px] h-4 w-4 rounded-full bg-white shadow-[0_1px_2px_rgba(0,0,0,0.3)] transition-transform duration-150"
              style={{ transform: draftMono ? 'translateX(15px)' : 'none' }}
            />
          </button>
        </div>
        <div className="rounded-[11px] border border-border-subtle bg-bg-surface p-5">
          <div className="mb-3 text-[12px] font-medium text-text-muted">Preview</div>
          <div
            className={`text-text-secondary ${draftMono ? 'font-mono' : 'font-sans'}`}
            style={previewStyle}
          >
            The quick brown fox jumps over the lazy dog.
            <br />
            <span className="text-text-muted">
              function hello() {'{'} return &apos;world&apos;; {'}'}
            </span>
          </div>
        </div>
      </div>
      <SettingsSaveBar dirty={dirty} onSave={save} onReset={reset} />
    </>
  );
}

function AboutSection() {
  const theme = useAppPrefs((s) => s.theme);

  return (
    <div className="flex flex-col items-start">
      <div className="mb-[18px] flex h-[42px] w-[42px] items-center justify-center rounded-[11px] border border-border-default bg-bg-elevated">
        <MellonLogo size={22} theme={theme} />
      </div>
      <div className="text-[18px] font-semibold tracking-[-0.01em]">{about.name}</div>
      <div className="my-[6px] mb-[18px] font-mono text-[12px] text-text-muted">
        {about.version}
      </div>
      <div className="max-w-[380px] text-[13.5px] leading-relaxed text-text-secondary">
        {about.description}
      </div>
      <a
        href={about.authorLinkedInUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-4 text-[12px] text-text-muted hover:text-text-secondary"
      >
        Made by João Vitor Oliveira
      </a>
    </div>
  );
}

export function Settings() {
  const location = useLocation();
  const { closeSettings, setSection } = useSettingsNavigation();
  const activeWorkspace = useActiveWorkspace((s) => s.activeWorkspace);
  const logout = useLogout();
  const [logoutOpen, setLogoutOpen] = useState(false);
  const navButtonRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const nav = [
    ...settingsNav,
    ...(activeWorkspace ? [{ key: 'members' as const, label: 'Members' }] : []),
    { key: 'roadmap' as const, label: 'Roadmap' },
  ];

  const rawSection = settingsSectionFromPath(location.pathname);
  const validKeys = nav.map((item) => item.key);
  const section: SettingsSection =
    rawSection && validKeys.includes(rawSection) ? rawSection : 'account';
  const shouldRedirect = rawSection !== section || isBareSettingsPath(location.pathname);

  const sectionIndex = nav.findIndex((item) => item.key === section);
  const activeIndex = sectionIndex >= 0 ? sectionIndex : 0;

  useEffect(() => {
    if (shouldRedirect) return;
    navButtonRefs.current[activeIndex]?.focus();
  }, [activeIndex, shouldRedirect]);

  const focusNavItem = (index: number) => {
    const item = nav[index];
    if (!item) return;
    setSection(item.key);
    navButtonRefs.current[index]?.focus();
  };

  const onNavKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp' && e.key !== 'Home' && e.key !== 'End') {
      return;
    }

    e.preventDefault();

    if (e.key === 'Home') {
      focusNavItem(0);
      return;
    }
    if (e.key === 'End') {
      focusNavItem(nav.length - 1);
      return;
    }

    const delta = e.key === 'ArrowDown' ? 1 : -1;
    const next = Math.min(nav.length - 1, Math.max(0, activeIndex + delta));
    if (next !== activeIndex) focusNavItem(next);
  };

  if (shouldRedirect) {
    return <Navigate to={settingsPath(section)} replace />;
  }

  return (
    <>
      <div className="fixed inset-0 z-[45] flex flex-col bg-bg-base text-text-primary">
        <div className="grid h-[52px] flex-none grid-cols-[1fr_auto_1fr] items-center border-b border-border-subtle px-5">
          <button
            type="button"
            onClick={closeSettings}
            className="flex cursor-pointer items-center gap-1.5 justify-self-start rounded-[7px] border-none bg-transparent py-1 pl-0 pr-2 text-[13px] font-medium text-text-secondary transition-colors hover:text-text-primary"
          >
            <ChevronLeftIcon size={16} />
            Back to workspace
          </button>
          <div className="text-[14px] font-semibold tracking-[-0.01em]">Settings</div>
          <Tooltip label="Close">
            <button
              type="button"
              onClick={closeSettings}
              aria-label="Close"
              className="flex h-[30px] cursor-pointer items-center gap-[7px] justify-self-end rounded-[7px] border-none bg-transparent py-0 pl-2 pr-[10px] text-[12px] text-text-muted transition-colors hover:bg-bg-elevated"
            >
              <CloseIcon size={16} />
              <Kbd>esc</Kbd>
            </button>
          </Tooltip>
        </div>

        <div className="flex min-h-0 flex-1">
          <div className="flex w-[212px] flex-none flex-col border-r border-border-subtle p-3 pt-[18px]">
            <nav aria-label="Settings sections" className="min-h-0 flex-1" onKeyDown={onNavKeyDown}>
              {nav.map((n, index) => {
                const active = section === n.key;
                return (
                  <button
                    key={n.key}
                    ref={(el) => {
                      navButtonRefs.current[index] = el;
                    }}
                    type="button"
                    onClick={() => setSection(n.key)}
                    aria-current={active ? 'page' : undefined}
                    className={`mb-[2px] flex h-[34px] w-full cursor-pointer items-center rounded-[7px] border-none px-3 text-left text-[13px] transition-colors ${
                      active
                        ? 'bg-accent-subtle text-accent'
                        : 'bg-transparent text-text-secondary hover:bg-bg-elevated'
                    }`}
                  >
                    {n.label}
                  </button>
                );
              })}
            </nav>
            <button
              type="button"
              onClick={() => setLogoutOpen(true)}
              className="mt-2 flex h-[34px] cursor-pointer items-center rounded-[7px] border-none bg-transparent px-3 text-left text-[13px] text-text-secondary transition-colors hover:bg-bg-elevated"
            >
              Log out
            </button>
          </div>

          <div className="min-w-0 flex-1 overflow-y-auto">
            <div
              className={`mx-auto px-10 pb-20 pt-10 ${section === 'roadmap' ? 'max-w-[920px]' : 'max-w-[620px]'}`}
            >
              {section === 'account' && <AccountSection />}
              {section === 'appearance' && <AppearanceSection />}
              {section === 'keyboard' && <KeyboardSection />}
              {section === 'editor' && <EditorSection />}
              {section === 'about' && <AboutSection />}
              {section === 'members' && <MembersSection />}
              {section === 'roadmap' && <RoadmapSection />}
            </div>
          </div>
        </div>
      </div>

      {logoutOpen && (
        <ConfirmDialog
          title="Log out?"
          message="You'll need to sign in again to access your workspace."
          confirmLabel="Log out"
          cancelLabel="Cancel"
          variant="default"
          onCancel={() => setLogoutOpen(false)}
          onConfirm={() => {
            setLogoutOpen(false);
            closeSettings();
            logout();
          }}
        />
      )}
    </>
  );
}

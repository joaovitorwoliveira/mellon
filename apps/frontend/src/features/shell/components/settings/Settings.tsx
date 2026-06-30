import { useAuth } from '@/features/auth/store/auth.store';
import { MembersSection } from '@/features/workspaces/components/MembersSection';
import { useActiveWorkspace } from '@/features/workspaces/store/active-workspace.store';
import { accents } from '../../constants/accents';
import { about, settingsNav, shortcuts } from '../../constants/settings';
import { MAX_EDITOR_SIZE, MIN_EDITOR_SIZE, useWorkspace } from '../../store/workspace.store';
import { ChevronDownIcon, CloseIcon } from '@/common/ui/icons';
import { Kbd } from '@/common/ui/primitives';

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
  const initial = user?.email?.[0]?.toUpperCase() ?? '?';
  const email = user?.email ?? '';
  const plan = user?.plan === 'PAID' ? 'Paid plan' : 'Free plan';

  return (
    <>
      <SectionTitle title="Account" subtitle="Your basic profile and plan." />
      <div className="mb-[30px] flex items-center gap-4">
        <div className="flex h-[56px] w-[56px] flex-none items-center justify-center rounded-full border border-accent-border bg-accent-subtle text-[20px] font-semibold text-accent">
          {initial}
        </div>
      </div>
      <div className="flex max-w-[380px] flex-col gap-[18px]">
        <div>
          <div className="mb-[7px] text-[12px] text-text-muted">Email</div>
          <div className="flex h-[36px] items-center rounded-lg border border-border-default bg-bg-surface px-3 text-[13.5px]">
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
            <button className="h-8 cursor-pointer rounded-[7px] border-none bg-accent px-[14px] text-[12.5px] font-medium text-accent-fg transition-colors hover:opacity-90">
              Upgrade
            </button>
          )}
        </div>
      </div>
    </>
  );
}

function AppearanceSection() {
  const theme = useWorkspace((s) => s.theme);
  const toggleTheme = useWorkspace((s) => s.toggleTheme);
  const accent = useWorkspace((s) => s.accent);
  const setAccent = useWorkspace((s) => s.setAccent);

  const setTheme = (next: 'dark' | 'light') => {
    if (theme !== next) toggleTheme();
  };

  return (
    <>
      <SectionTitle title="Appearance" subtitle="Tune how Mellon looks. Changes apply instantly." />
      <div className="mb-8">
        <div className="mb-3 text-[13px] font-medium">Theme</div>
        <div className="inline-flex gap-1 rounded-[9px] border border-border-subtle bg-bg-surface p-1">
          {(['dark', 'light'] as const).map((value) => {
            const active = theme === value;
            return (
              <button
                key={value}
                onClick={() => setTheme(value)}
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
            const active = accent === key;
            return (
              <button
                key={key}
                onClick={() => setAccent(key)}
                aria-label={key}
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
    </>
  );
}

function KeyboardSection() {
  return (
    <>
      <SectionTitle
        title="Keyboard shortcuts"
        subtitle="Mellon is built to be driven from the keyboard."
      />
      <div className="overflow-hidden rounded-[11px] border border-border-subtle">
        {shortcuts.map((s) => (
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
    </>
  );
}

function EditorSection() {
  const mono = useWorkspace((s) => s.editorMono);
  const toggleMono = useWorkspace((s) => s.toggleMono);
  const size = useWorkspace((s) => s.editorSize);
  const setSize = useWorkspace((s) => s.setEditorSize);

  return (
    <>
      <SectionTitle title="Editor" subtitle="How text and code read while you write." />
      <div className="flex max-w-[420px] flex-col gap-[26px]">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-[13px] font-medium">Interface font</div>
            <div className="mt-[2px] text-[11.5px] text-text-muted">Used across the app</div>
          </div>
          <div className="flex h-[34px] items-center gap-2 rounded-lg border border-border-default bg-bg-surface px-3 text-[13px]">
            Geist <ChevronDownIcon size={13} className="text-text-muted" />
          </div>
        </div>
        <div>
          <div className="mb-3 flex items-center justify-between">
            <div className="text-[13px] font-medium">Font size</div>
            <div className="font-mono text-[12px] text-text-secondary">{size}px</div>
          </div>
          <input
            type="range"
            min={MIN_EDITOR_SIZE}
            max={MAX_EDITOR_SIZE}
            step={1}
            value={size}
            onChange={(e) => setSize(Number(e.target.value))}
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
            onClick={toggleMono}
            aria-pressed={mono}
            className={`relative h-[22px] w-[38px] flex-none cursor-pointer rounded-full border-none transition-colors ${
              mono ? 'bg-accent' : 'bg-border-default'
            }`}
          >
            <span
              className="absolute left-[3px] top-[3px] h-4 w-4 rounded-full bg-white shadow-[0_1px_2px_rgba(0,0,0,0.3)] transition-transform duration-150"
              style={{ transform: mono ? 'translateX(15px)' : 'none' }}
            />
          </button>
        </div>
      </div>
    </>
  );
}

function AboutSection() {
  return (
    <div className="flex flex-col items-start">
      <div className="mb-[18px] flex h-[42px] w-[42px] items-center justify-center rounded-[11px] border border-border-default bg-bg-surface">
        <div className="h-[15px] w-[15px] rounded-[4px] bg-accent" />
      </div>
      <div className="text-[18px] font-semibold tracking-[-0.01em]">{about.name}</div>
      <div className="my-[6px] mb-[18px] font-mono text-[12px] text-text-muted">
        {about.version}
      </div>
      <div className="max-w-[380px] text-[13.5px] leading-relaxed text-text-secondary">
        {about.description}
      </div>
    </div>
  );
}

export function Settings() {
  const open = useWorkspace((s) => s.settingsOpen);
  const section = useWorkspace((s) => s.settingsSection);
  const setSection = useWorkspace((s) => s.setSettingsSection);
  const close = useWorkspace((s) => s.closeSettings);
  const activeWorkspace = useActiveWorkspace((s) => s.activeWorkspace);

  const nav = [
    ...settingsNav,
    ...(activeWorkspace ? [{ key: 'members' as const, label: 'Members' }] : []),
  ];

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[45] flex flex-col bg-bg-base text-text-primary">
      <div className="flex h-[52px] flex-none items-center justify-between border-b border-border-subtle px-5">
        <div className="text-[14px] font-semibold tracking-[-0.01em]">Settings</div>
        <button
          onClick={close}
          aria-label="Close"
          className="flex h-[30px] cursor-pointer items-center gap-[7px] rounded-[7px] border-none bg-transparent py-0 pl-2 pr-[10px] text-[12px] text-text-muted transition-colors hover:bg-bg-elevated"
        >
          <CloseIcon size={16} />
          <Kbd>esc</Kbd>
        </button>
      </div>

      <div className="flex min-h-0 flex-1">
        <div className="w-[212px] flex-none border-r border-border-subtle p-3 pt-[18px]">
          {nav.map((n) => {
            const active = section === n.key;
            return (
              <div
                key={n.key}
                onClick={() => setSection(n.key)}
                className={`mb-[2px] flex h-[34px] cursor-pointer items-center rounded-[7px] px-3 text-[13px] transition-colors ${
                  active ? 'bg-accent-subtle text-accent' : 'text-text-secondary hover:bg-bg-elevated'
                }`}
              >
                {n.label}
              </div>
            );
          })}
        </div>

        <div className="min-w-0 flex-1 overflow-y-auto">
          <div className="mx-auto max-w-[620px] px-10 pb-20 pt-10">
            {section === 'account' && <AccountSection />}
            {section === 'appearance' && <AppearanceSection />}
            {section === 'keyboard' && <KeyboardSection />}
            {section === 'editor' && <EditorSection />}
            {section === 'about' && <AboutSection />}
            {section === 'members' && <MembersSection />}
          </div>
        </div>
      </div>
    </div>
  );
}

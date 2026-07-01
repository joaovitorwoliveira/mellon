import { Kbd } from '@/common/components/ui';
import { getShortcutGroups } from '@/features/prefs/constants/settings';
import { modKeyLabel } from '@/common/utils/platform';

import { SectionTitle } from './SectionTitle';

export function KeyboardSection() {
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
                      <Kbd key={i}>{k}</Kbd>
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

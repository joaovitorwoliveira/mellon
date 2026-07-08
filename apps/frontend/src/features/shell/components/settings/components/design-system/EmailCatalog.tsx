import { useState } from 'react';

import { EMAIL_PREVIEWS } from '@mellon/shared';

import { Button } from '@/common/components/ui';

import { CatalogBlock } from './CatalogBlock';

export function EmailCatalog() {
  const [plaintextIds, setPlaintextIds] = useState<Set<string>>(new Set());

  const togglePlaintext = (id: string) => {
    setPlaintextIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  return (
    <div>
      {EMAIL_PREVIEWS.map((preview) => {
        const template = preview.render();
        const showPlaintext = plaintextIds.has(preview.id);

        return (
          <CatalogBlock key={preview.id} name={preview.name} description={preview.description}>
            <div className="mb-3 flex items-center justify-between gap-3">
              <div className="font-mono text-[11px] text-text-secondary">{template.subject}</div>
              <Button variant="ghost" size="xs" onClick={() => togglePlaintext(preview.id)}>
                {showPlaintext ? 'View HTML' : 'View plaintext'}
              </Button>
            </div>
            {showPlaintext ? (
              <pre className="max-h-[420px] overflow-auto rounded-[8px] border border-border-subtle bg-bg-base p-4 text-[12px] whitespace-pre-wrap text-text-secondary">
                {template.text}
              </pre>
            ) : (
              <iframe
                title={preview.name}
                srcDoc={template.html}
                sandbox=""
                className="h-[420px] w-full rounded-[8px] border border-border-subtle bg-bg-base"
              />
            )}
          </CatalogBlock>
        );
      })}
    </div>
  );
}

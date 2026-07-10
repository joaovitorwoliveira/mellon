import { useEffect, useId, useState } from 'react';

import { useTranslation } from '@/common/i18n';
import { useAppPrefs } from '@/features/prefs/store/app-prefs.store';

let mermaidModule: Promise<typeof import('mermaid')> | null = null;

function loadMermaid() {
  if (!mermaidModule) {
    mermaidModule = import('mermaid');
  }
  return mermaidModule;
}

type MermaidDiagramProps = {
  code: string;
};

export function MermaidDiagram({ code }: MermaidDiagramProps) {
  const { t } = useTranslation();
  const theme = useAppPrefs((s) => s.theme);
  const rawId = useId();
  const renderId = `mermaid-${rawId.replace(/:/g, '')}`;
  const [svg, setSvg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    const render = async () => {
      setLoading(true);
      setError(null);
      setSvg(null);

      try {
        const { default: mermaid } = await loadMermaid();
        const isDark = theme === 'dark';
        mermaid.initialize({
          startOnLoad: false,
          securityLevel: 'strict',
          theme: isDark ? 'dark' : 'default',
        });
        await mermaid.parse(code);
        const { svg: rendered } = await mermaid.render(renderId, code);
        if (!cancelled) {
          setSvg(rendered);
          setLoading(false);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : t('editors.markdown.mermaidInvalid'));
          setLoading(false);
        }
      }
    };

    void render();

    return () => {
      cancelled = true;
    };
  }, [code, theme, renderId, t]);

  if (error) {
    return (
      <div className="md-preview-code-block overflow-hidden">
        <div className="border-b border-red-400/30 bg-red-400/10 px-[17px] py-2 text-[12px] text-red-400">
          {error}
        </div>
        <pre className="m-0! border-0! bg-transparent! p-[15px_17px]!">
          <code>{code}</code>
        </pre>
      </div>
    );
  }

  if (loading || !svg) {
    return (
      <pre className="md-preview-code-block">
        <code>{code}</code>
      </pre>
    );
  }

  return (
    <div
      className="md-preview-code-block mermaid-diagram overflow-x-auto p-[15px_17px]"
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}

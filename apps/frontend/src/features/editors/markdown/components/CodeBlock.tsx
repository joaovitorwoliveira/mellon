import type { ComponentPropsWithoutRef } from 'react';
import type { ExtraProps } from 'react-markdown';
import ShikiHighlighter, { isInlineCode } from 'react-shiki';

import { MermaidDiagram } from './MermaidDiagram';

const SHIKI_THEME = {
  light: 'github-light',
  dark: 'github-dark',
} as const;

type CodeBlockProps = ComponentPropsWithoutRef<'code'> & ExtraProps;

export function CodeBlock({ className, children, node, ...props }: CodeBlockProps) {
  const code = String(children).replace(/\n$/, '');
  const match = /language-([\w+-]+)/.exec(className ?? '');
  const language = match?.[1];
  const isInline = node ? isInlineCode(node as Parameters<typeof isInlineCode>[0]) : !language;

  if (isInline) {
    return (
      <code className={className} {...props}>
        {children}
      </code>
    );
  }

  if (language === 'mermaid') {
    return <MermaidDiagram code={code} />;
  }

  return (
    <ShikiHighlighter
      language={language ?? 'text'}
      theme={SHIKI_THEME}
      defaultColor="light-dark()"
      showLanguage={false}
      className="md-preview-code-block"
    >
      {code}
    </ShikiHighlighter>
  );
}

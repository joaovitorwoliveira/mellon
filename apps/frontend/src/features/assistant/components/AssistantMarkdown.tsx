import type { Components } from 'react-markdown';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

import { MarkdownPreviewAnchor } from '@/features/editors/markdown/components/MarkdownFileLink';
import { markdownUrlTransform } from '@/features/editors/markdown/utils/markdown-url-transform';

const components: Components = {
  h1: ({ children }) => <h1>{children}</h1>,
  h2: ({ children }) => <h2>{children}</h2>,
  h3: ({ children }) => <h3>{children}</h3>,
  h4: ({ children }) => <h4>{children}</h4>,
  h5: ({ children }) => <h5>{children}</h5>,
  h6: ({ children }) => <h6>{children}</h6>,
  p: ({ children }) => <p>{children}</p>,
  ul: ({ children }) => <ul>{children}</ul>,
  ol: ({ children }) => <ol>{children}</ol>,
  li: ({ children }) => <li>{children}</li>,
  blockquote: ({ children }) => <blockquote>{children}</blockquote>,
  hr: () => <hr />,
  strong: ({ children }) => <strong>{children}</strong>,
  em: ({ children }) => <em>{children}</em>,
  a: MarkdownPreviewAnchor,
  code: ({ className, children }) => {
    const text = String(children).replace(/\n$/, '');
    const isBlock = Boolean(className) || text.includes('\n');
    if (isBlock) {
      return (
        <pre>
          <code className={className}>{text}</code>
        </pre>
      );
    }
    return <code>{children}</code>;
  },
  pre: ({ children }) => <>{children}</>,
};

type AssistantMarkdownProps = {
  markdown: string;
};

export function AssistantMarkdown({ markdown }: AssistantMarkdownProps) {
  if (!markdown.trim()) return null;

  return (
    <div className="assistant-md">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        urlTransform={markdownUrlTransform}
        components={components}
      >
        {markdown}
      </ReactMarkdown>
    </div>
  );
}

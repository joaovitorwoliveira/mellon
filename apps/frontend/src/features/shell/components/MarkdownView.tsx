import type { MarkdownContent } from '../types/workspace.types';

export function MarkdownView({ content }: { content: MarkdownContent }) {
  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto max-w-[680px] px-8 pb-24 pt-[44px]">
        {content.blocks.map((block, i) => {
          switch (block.k) {
            case 'h1':
              return (
                <h1
                  key={i}
                  className="mb-[18px] text-[25px] font-semibold leading-tight tracking-[-0.02em] text-text-primary"
                >
                  {block.t}
                </h1>
              );
            case 'h2':
              return (
                <h2
                  key={i}
                  className="mb-3 mt-[34px] text-[15px] font-semibold tracking-[-0.01em] text-text-primary"
                >
                  {block.t}
                </h2>
              );
            case 'p':
              return (
                <p
                  key={i}
                  className="mb-4 text-[14.5px] leading-[1.72] text-text-secondary [text-wrap:pretty]"
                >
                  {block.t}
                </p>
              );
            case 'code':
              return (
                <pre
                  key={i}
                  className="mb-[18px] overflow-x-auto whitespace-pre rounded-[9px] border border-border-subtle bg-bg-surface px-[17px] py-[15px] font-mono text-[12.5px] leading-relaxed text-text-secondary"
                >
                  {block.t}
                </pre>
              );
            case 'ul':
              return (
                <ul key={i} className="mb-[18px] flex list-none flex-col gap-2 p-0">
                  {block.items.map((item, j) => (
                    <li
                      key={j}
                      className="flex gap-[11px] text-[14.5px] leading-relaxed text-text-secondary"
                    >
                      <span className="mt-2 h-[5px] w-[5px] flex-none rounded-full bg-text-muted" />
                      <span className="flex-1">{item}</span>
                    </li>
                  ))}
                </ul>
              );
          }
        })}
      </div>
    </div>
  );
}

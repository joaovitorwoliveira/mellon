import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

import { markdownPreviewComponents } from '@/features/editors/markdown/components/markdown-preview-components';
import roadmapMarkdown from '@docs/roadmap.md?raw';

export function RoadmapSection() {
  return (
    <div className="md-preview">
      <div>
        <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownPreviewComponents}>
          {roadmapMarkdown}
        </ReactMarkdown>
      </div>
    </div>
  );
}

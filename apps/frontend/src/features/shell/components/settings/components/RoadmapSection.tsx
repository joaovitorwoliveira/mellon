import roadmapMarkdown from '@docs/PUBLIC_ROADMAP.md?raw';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

import { markdownPreviewComponents } from '@/features/editors/markdown/components/markdown-preview-components';
import { ROADMAP_PREVIEW_FONT_SIZE } from '@/features/editors/shared/utils/editor-metrics';

import { RoadmapFeedbackForm } from './RoadmapFeedbackForm';

export function RoadmapSection() {
  return (
    <div className="md-preview">
      <div style={{ fontSize: `${ROADMAP_PREVIEW_FONT_SIZE}px` }}>
        <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownPreviewComponents}>
          {roadmapMarkdown}
        </ReactMarkdown>
      </div>
      <RoadmapFeedbackForm />
    </div>
  );
}

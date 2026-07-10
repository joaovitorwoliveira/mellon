import { describe, expect, it } from 'vitest';

import {
  contentForDevDocTemplate,
  DEV_DOC_TEMPLATES,
  getDevDocTemplate,
} from './dev-doc-templates.js';

describe('dev doc templates', () => {
  it('exposes the curated set of four templates', () => {
    expect(DEV_DOC_TEMPLATES.map((t) => t.id)).toEqual([
      'adr',
      'rfc',
      'design-doc',
      'postmortem',
    ]);
  });

  it('uses markdown file names and MARKDOWN type', () => {
    for (const template of DEV_DOC_TEMPLATES) {
      expect(template.type).toBe('MARKDOWN');
      expect(template.defaultFileName.endsWith('.md')).toBe(true);
      expect(template.markdown.trim().length).toBeGreaterThan(0);
      expect(template.label.length).toBeGreaterThan(0);
      expect(template.description.length).toBeGreaterThan(0);
    }
  });

  it('keeps opinionated section headings in each skeleton', () => {
    expect(getDevDocTemplate('adr')?.markdown).toContain('## Context');
    expect(getDevDocTemplate('adr')?.markdown).toContain('## Decision');
    expect(getDevDocTemplate('rfc')?.markdown).toContain('## Proposal');
    expect(getDevDocTemplate('design-doc')?.markdown).toContain('## Non-goals');
    expect(getDevDocTemplate('postmortem')?.markdown).toContain('## Root causes');
    expect(getDevDocTemplate('postmortem')?.markdown).toContain('## Action items');
  });

  it('builds create-ready markdown content', () => {
    const template = getDevDocTemplate('adr');
    expect(template).toBeDefined();
    expect(contentForDevDocTemplate(template!)).toEqual({ markdown: template!.markdown });
  });
});

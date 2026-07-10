import {
  contentForDevDocTemplate,
  DEV_DOC_TEMPLATES,
  getDevDocTemplate,
} from '../dev-doc-templates';

describe('dev-doc-templates re-export', () => {
  it('exposes the shared curated template set', () => {
    expect(DEV_DOC_TEMPLATES).toHaveLength(4);
    expect(getDevDocTemplate('adr')?.defaultFileName).toBe('ADR.md');
    expect(contentForDevDocTemplate(getDevDocTemplate('rfc')!).markdown).toContain('## Proposal');
  });
});

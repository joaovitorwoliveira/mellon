import type { MarkdownContent } from '../files/types.js';

export type DevDocTemplateId = 'adr' | 'rfc' | 'design-doc' | 'postmortem';

export type DevDocTemplate = {
  id: DevDocTemplateId;
  label: string;
  description: string;
  defaultFileName: string;
  type: 'MARKDOWN';
  markdown: string;
};

const ADR_MARKDOWN = `# ADR: [Title]

- **Status:** Proposed | Accepted | Deprecated | Superseded
- **Date:** YYYY-MM-DD
- **Deciders:**

## Context

What forces are at play? What problem or constraint motivates a decision?

## Decision

State the change as a directive — what we will do.

## Consequences

What becomes easier, harder, or newly constrained because of this?

## Alternatives considered

- **Option A** — why not
- **Option B** — why not
`;

const RFC_MARKDOWN = `# RFC: [Title]

- **Status:** Draft | In review | Accepted | Rejected | Withdrawn
- **Author(s):**
- **Created:** YYYY-MM-DD
- **Reviewers:**

## Summary

One short paragraph: what are you proposing, and why now?

## Motivation

What problem does this solve? Who is affected if we do nothing?

## Proposal

Describe the change in enough detail for reviewers to evaluate it.

## Alternatives

What else was considered, and why was it rejected?

## Open questions

-
`;

const DESIGN_DOC_MARKDOWN = `# Design doc: [Title]

- **Status:** Draft | In review | Approved | Implemented
- **Author(s):**
- **Last updated:** YYYY-MM-DD
- **Related:** (RFCs, ADRs, tickets)

## Context

Background a new reader needs before the proposal.

## Goals

-

## Non-goals

-

## Proposed design

### Overview

### Detailed design

### Data model / API

## Alternatives considered

## Risks and mitigations

## Rollout plan

## Open questions

-
`;

const POSTMORTEM_MARKDOWN = `# Postmortem: [Incident title]

- **Date:** YYYY-MM-DD
- **Authors:**
- **Status:** Draft | In review | Published
- **Severity:**
- **Duration:**

## Summary

What happened, the impact, and how it was resolved — in 2–3 sentences.

## Timeline

| Time (UTC) | Event |
| ---------- | ----- |
|            |       |

## Impact

Who or what was affected? How long? Was it customer-facing?

## Root causes

Blameless. What conditions allowed this to happen?

## What went well

## What went poorly

## Action items

- [ ] Owner — action — due date

## Lessons learned
`;

export const DEV_DOC_TEMPLATES: readonly DevDocTemplate[] = [
  {
    id: 'adr',
    label: 'ADR',
    description: 'Record an architecture decision',
    defaultFileName: 'ADR.md',
    type: 'MARKDOWN',
    markdown: ADR_MARKDOWN,
  },
  {
    id: 'rfc',
    label: 'RFC',
    description: 'Propose a change for review',
    defaultFileName: 'RFC.md',
    type: 'MARKDOWN',
    markdown: RFC_MARKDOWN,
  },
  {
    id: 'design-doc',
    label: 'Design doc',
    description: 'Plan a feature before building',
    defaultFileName: 'Design doc.md',
    type: 'MARKDOWN',
    markdown: DESIGN_DOC_MARKDOWN,
  },
  {
    id: 'postmortem',
    label: 'Postmortem',
    description: 'Capture an incident blamelessly',
    defaultFileName: 'Postmortem.md',
    type: 'MARKDOWN',
    markdown: POSTMORTEM_MARKDOWN,
  },
] as const;

export function getDevDocTemplate(id: DevDocTemplateId): DevDocTemplate | undefined {
  return DEV_DOC_TEMPLATES.find((template) => template.id === id);
}

export function contentForDevDocTemplate(template: DevDocTemplate): MarkdownContent {
  return { markdown: template.markdown };
}

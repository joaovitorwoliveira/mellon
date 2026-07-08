import { describe, expect, it } from 'vitest';

import { workspaceInvitation } from '../workspace-invitation.js';

describe('workspaceInvitation', () => {
  it('returns a non-empty branded template containing the workspace name and link', () => {
    const template = workspaceInvitation({
      workspaceName: 'Acme Docs',
      role: 'MEMBER',
      link: 'https://app.example/invitations/abc',
      recipientHasAccount: false,
    });

    expect(template.subject).toContain('Acme Docs');
    expect(template.html).toContain('Mellon');
    expect(template.html).toContain('Acme Docs');
    expect(template.html).toContain('https://app.example/invitations/abc');
    expect(template.text).toContain('https://app.example/invitations/abc');
  });

  it('escapes a workspace name containing HTML', () => {
    const template = workspaceInvitation({
      workspaceName: '<img src=x onerror=alert(1)>',
      role: 'OWNER',
      link: 'https://app.example/invitations/abc',
      recipientHasAccount: true,
    });

    expect(template.html).not.toContain('<img src=x onerror=alert(1)>');
    expect(template.html).toContain('&lt;img src=x onerror=alert(1)&gt;');
  });
});

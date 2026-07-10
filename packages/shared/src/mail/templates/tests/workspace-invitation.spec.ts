import { describe, expect, it } from 'vitest';

import type { Locale } from '../../../common/locale.js';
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

  it('defaults to English for an unknown locale', () => {
    const template = workspaceInvitation({
      workspaceName: 'Acme Docs',
      role: 'MEMBER',
      link: 'https://app.example/invitations/abc',
      recipientHasAccount: false,
      locale: 'fr' as Locale,
    });

    expect(template.subject).toBe("You've been invited to Acme Docs on Mellon");
    expect(template.html).toContain('as member');
  });

  it('renders pt-BR copy', () => {
    const template = workspaceInvitation({
      workspaceName: 'Acme Docs',
      role: 'GUEST',
      link: 'https://app.example/invitations/abc',
      recipientHasAccount: false,
      locale: 'pt-BR',
    });

    expect(template.subject).toBe('Você foi convidado para Acme Docs no Mellon');
    expect(template.html).toContain('convidado (somente leitura)');
    expect(template.html).toContain('Criar conta');
    expect(template.html).toContain('conta do Mellon');
    expect(template.html).not.toContain("You're receiving this email");
    expect(template.text).toContain('https://app.example/invitations/abc');
  });
});

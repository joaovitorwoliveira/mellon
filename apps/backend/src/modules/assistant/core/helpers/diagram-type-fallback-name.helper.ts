import type { DiagramType, Locale } from '@mellon/shared';

export function diagramTypeFallbackName(type: DiagramType, locale: Locale): string {
  if (locale === 'pt-BR') {
    return type === 'user-flow' ? 'Jornada do usuário' : 'Arquitetura';
  }
  return type === 'user-flow' ? 'User flow' : 'System design';
}

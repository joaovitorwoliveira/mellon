import { darkDefaultTheme, lightDefaultTheme } from '@blocknote/mantine';
import type { Theme } from '@blocknote/mantine';

function mellonShellColors() {
  return {
    editor: {
      text: 'var(--text-primary)',
      background: 'var(--bg-base)',
    },
    menu: {
      text: 'var(--text-primary)',
      background: 'var(--bg-overlay)',
    },
    tooltip: {
      text: 'var(--text-primary)',
      background: 'var(--bg-elevated)',
    },
    hovered: {
      text: 'var(--text-primary)',
      background: 'var(--bg-elevated)',
    },
    selected: {
      text: 'var(--text-primary)',
      background: 'var(--accent-subtle)',
    },
    disabled: {
      text: 'var(--text-muted)',
      background: 'var(--bg-surface)',
    },
    shadow: 'var(--shadow-md)',
    border: 'var(--border-default)',
    sideMenu: 'var(--text-muted)',
  };
}

function withMellonShell(theme: Theme): Theme {
  return {
    ...theme,
    fontFamily: 'inherit',
    colors: {
      ...theme.colors,
      ...mellonShellColors(),
      highlights: theme.colors?.highlights,
    },
  };
}

export function mellonBlockNoteThemes() {
  return {
    light: withMellonShell(lightDefaultTheme),
    dark: withMellonShell(darkDefaultTheme),
  };
}

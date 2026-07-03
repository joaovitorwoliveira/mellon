import { SideMenuExtension } from '@blocknote/core/extensions';
import {
  AddBlockButton,
  useComponentsContext,
  useExtensionState,
  type SideMenuProps,
} from '@blocknote/react';
import type { ReactNode } from 'react';
import { useMemo } from 'react';

import { useNoteEditor } from '../utils/note-editor';
import { NoteDragHandleButton } from './NoteDragHandleButton';

export function NoteSideMenu(props: SideMenuProps & { children?: ReactNode }) {
  const Components = useComponentsContext()!;
  const editor = useNoteEditor();

  const block = useExtensionState(SideMenuExtension, {
    editor,
    selector: (state) => state?.block,
  });

  const dataAttributes = useMemo(() => {
    if (!block) return {};

    const attrs: Record<string, string> = {
      'data-block-type': block.type,
    };

    if (block.type === 'heading') {
      attrs['data-level'] = String((block.props as { level: number }).level);
    }

    if (
      editor.schema.blockSpecs[block.type as keyof typeof editor.schema.blockSpecs].implementation
        .meta?.fileBlockAccept
    ) {
      attrs['data-url'] = block.props.url ? 'true' : 'false';
    }

    return attrs;
  }, [block, editor]);

  return (
    <Components.SideMenu.Root className="bn-side-menu" {...dataAttributes}>
      {props.children ?? (
        <>
          <AddBlockButton />
          <NoteDragHandleButton />
        </>
      )}
    </Components.SideMenu.Root>
  );
}

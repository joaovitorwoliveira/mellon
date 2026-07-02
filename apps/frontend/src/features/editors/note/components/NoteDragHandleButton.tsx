import { SideMenuExtension } from '@blocknote/core/extensions';
import {
  useComponentsContext,
  useDictionary,
  useExtension,
  useExtensionState,
} from '@blocknote/react';

import { GripVerticalIcon } from '@/common/components/icons';

import { NoteDragHandleMenu } from './NoteDragHandleMenu';

export function NoteDragHandleButton() {
  const Components = useComponentsContext()!;
  const dict = useDictionary();
  const sideMenu = useExtension(SideMenuExtension);
  const block = useExtensionState(SideMenuExtension, {
    selector: (state) => state?.block,
  });

  if (!block) return null;

  return (
    <Components.Generic.Menu.Root
      position="left"
      onOpenChange={(open) => {
        if (open) {
          sideMenu.freezeMenu();
        } else {
          sideMenu.unfreezeMenu();
        }
      }}
    >
      <Components.Generic.Menu.Trigger>
        <Components.SideMenu.Button
          label={dict.side_menu.drag_handle_label}
          draggable
          onDragStart={(e) => sideMenu.blockDragStart(e, block)}
          onDragEnd={sideMenu.blockDragEnd}
          className="bn-button note-drag-handle"
          icon={<GripVerticalIcon size={18} data-test="dragHandle" />}
        />
      </Components.Generic.Menu.Trigger>
      <NoteDragHandleMenu />
    </Components.Generic.Menu.Root>
  );
}

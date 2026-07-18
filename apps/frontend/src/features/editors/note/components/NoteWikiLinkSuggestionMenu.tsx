import { mergeCSSClasses } from '@blocknote/core';
import { useComponentsContext, useDictionary } from '@blocknote/react';
import type { SuggestionMenuProps } from '@blocknote/react';
import { useMemo, type JSX } from 'react';

export type NoteWikiLinkSuggestionItem = {
  title: string;
  subtext?: string;
  group?: string;
  icon?: JSX.Element;
  onItemClick: () => void;
  fileId?: string;
  fileName?: string;
  statusOnly?: boolean;
};

export function NoteWikiLinkSuggestionMenu(props: SuggestionMenuProps<NoteWikiLinkSuggestionItem>) {
  const Components = useComponentsContext()!;
  const dict = useDictionary();
  const { items, loadingState, selectedIndex, onItemClick } = props;

  const loader =
    loadingState === 'loading-initial' || loadingState === 'loading' ? (
      <Components.SuggestionMenu.Loader className="bn-suggestion-menu-loader" />
    ) : null;

  const renderedItems = useMemo(() => {
    let currentGroup: string | undefined;
    const rendered: JSX.Element[] = [];

    for (let index = 0; index < items.length; index++) {
      const item = items[index];
      if (item.group !== currentGroup) {
        currentGroup = item.group;
        rendered.push(
          <Components.SuggestionMenu.Label className="bn-suggestion-menu-label" key={currentGroup}>
            {currentGroup}
          </Components.SuggestionMenu.Label>,
        );
      }

      if (item.statusOnly) {
        rendered.push(
          <Components.SuggestionMenu.EmptyItem
            className="bn-suggestion-menu-item"
            key={`status-${currentGroup}-${index}`}
          >
            {item.title}
          </Components.SuggestionMenu.EmptyItem>,
        );
        continue;
      }

      rendered.push(
        <Components.SuggestionMenu.Item
          className={mergeCSSClasses('bn-suggestion-menu-item')}
          item={item}
          id={`bn-suggestion-menu-item-${index}`}
          isSelected={index === selectedIndex}
          key={`${item.fileId ?? item.title}-${index}`}
          onClick={() => onItemClick?.(item)}
        />,
      );
    }

    return rendered;
  }, [Components, items, onItemClick, selectedIndex]);

  return (
    <Components.SuggestionMenu.Root id="bn-suggestion-menu" className="bn-suggestion-menu">
      {renderedItems}
      {renderedItems.length === 0 && (loadingState === 'loading' || loadingState === 'loaded') && (
        <Components.SuggestionMenu.EmptyItem className="bn-suggestion-menu-item">
          {dict.suggestion_menu.no_items_title}
        </Components.SuggestionMenu.EmptyItem>
      )}
      {loader}
    </Components.SuggestionMenu.Root>
  );
}

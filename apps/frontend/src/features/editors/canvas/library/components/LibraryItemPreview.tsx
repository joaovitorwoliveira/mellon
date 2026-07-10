import { exportToSvg } from '@excalidraw/excalidraw';
import type { OrderedExcalidrawElement } from '@excalidraw/excalidraw/element/types';
import { useEffect, useState } from 'react';

import { useAppPrefs } from '@/features/prefs/store/app-prefs.store';

import type { LibraryElement } from '../data/library-items';

const EXCALIDRAW_DARK_THEME_FILTER = 'invert(93%) hue-rotate(180deg)';

const svgCache = new Map<string, Promise<string>>();

function getPreviewSvg(id: string, elements: readonly LibraryElement[]): Promise<string> {
  const cached = svgCache.get(id);
  if (cached) return cached;

  const promise = exportToSvg({
    elements: elements as unknown as readonly OrderedExcalidrawElement[],
    appState: { exportBackground: false },
    files: null,
    exportPadding: 6,
  }).then((svg: SVGSVGElement) => svg.outerHTML);
  svgCache.set(id, promise);
  return promise;
}

type LibraryItemPreviewProps = {
  id: string;
  elements: readonly LibraryElement[];
};

export function LibraryItemPreview({ id, elements }: LibraryItemPreviewProps) {
  const theme = useAppPrefs((s) => s.theme);
  const [svgMarkup, setSvgMarkup] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void getPreviewSvg(id, elements).then((markup) => {
      if (!cancelled) setSvgMarkup(markup);
    });
    return () => {
      cancelled = true;
    };
  }, [id, elements]);

  return (
    <div
      className="flex h-[44px] w-[56px] items-center justify-center [&_svg]:h-full [&_svg]:w-full"
      style={{ filter: theme === 'dark' ? EXCALIDRAW_DARK_THEME_FILTER : undefined }}
      dangerouslySetInnerHTML={svgMarkup ? { __html: svgMarkup } : { __html: '' }}
    />
  );
}

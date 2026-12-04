import { useEffect, useState } from 'react';
import { useNetwork } from '../offline/network.js';
import type { MediaVariant } from '../sources/MediaVariant.js';
import type { SourceItem } from '../sources/SourceItem.js';
import type { SwipeSource } from '../sources/SwipeSource.js';
import { readMedia } from './mediaCache.js';

export interface MediaUrl {
  url: string | null;
  type: string;
  missing: boolean;
}

export function useMediaUrl(source: SwipeSource, item: SourceItem | undefined, variant: MediaVariant): MediaUrl {
  const { usable } = useNetwork();
  const [media, setMedia] = useState<MediaUrl>({ url: null, type: '', missing: false });

  useEffect(() => {
    if (item === undefined) return;
    let objectUrl: string | null = null;
    let cancelled = false;
    setMedia({ url: null, type: '', missing: false });
    void readMedia(source, item, variant, usable)
      .then((blob) => {
        if (cancelled) return;
        if (blob === null) {
          setMedia({ url: null, type: '', missing: true });
          return;
        }
        objectUrl = URL.createObjectURL(blob);
        setMedia({ url: objectUrl, type: blob.type, missing: false });
      })
      .catch(() => {
        if (!cancelled) setMedia({ url: null, type: '', missing: true });
      });
    return () => {
      cancelled = true;
      if (objectUrl !== null) URL.revokeObjectURL(objectUrl);
    };
  }, [source, item, variant, usable]);

  return media;
}

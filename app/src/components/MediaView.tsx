import { useMediaUrl } from '../cache/useMediaUrl.js';
import type { MediaVariant } from '../sources/MediaVariant.js';
import type { SourceItem } from '../sources/SourceItem.js';
import type { SwipeSource } from '../sources/SwipeSource.js';

export function MediaView({
  source,
  item,
  variant,
  playable = false,
}: {
  source: SwipeSource;
  item: SourceItem;
  variant: MediaVariant;
  playable?: boolean;
}) {
  const media = useMediaUrl(source, item, variant);
  if (media.missing) return <div className="media media--missing">Not downloaded</div>;
  if (media.url === null) return <div className="media media--loading" aria-busy="true" />;
  if (media.type.startsWith('video/')) {
    return playable ? (
      <video className="media" src={media.url} controls playsInline preload="metadata" />
    ) : (
      <video className="media" src={media.url} muted playsInline preload="metadata" />
    );
  }
  return <img className="media" src={media.url} alt={item.title ?? ''} draggable={false} />;
}

import type { SourceItem } from '../sources/SourceItem.js';
import type { SwipeSource } from '../sources/SwipeSource.js';
import { formatDateTime } from '../format.js';
import { MediaView } from './MediaView.js';

export function ReviewItem({
  source,
  item,
  actionLabel,
  onAction,
  badge,
}: {
  source: SwipeSource;
  item: SourceItem;
  actionLabel: string;
  onAction: () => void;
  badge?: string;
}) {
  return (
    <li className="review-item">
      <MediaView source={source} item={item} variant="thumb" />
      <span className="review-item__time muted">{formatDateTime(item.time)}</span>
      {badge !== undefined && <span className="review-item__badge">{badge}</span>}
      <button type="button" className="btn btn--small" onClick={onAction}>
        {actionLabel}
      </button>
    </li>
  );
}

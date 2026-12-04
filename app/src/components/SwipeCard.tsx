import { useRef, useState, type PointerEvent } from 'react';
import type { SourceItem } from '../sources/SourceItem.js';
import type { SwipeSource } from '../sources/SwipeSource.js';
import { MediaView } from './MediaView.js';
import { DECISION_FOR, DECISION_LABEL } from './swipeDecisions.js';
import type { SwipeDirection } from './SwipeDirection.js';

const HORIZONTAL_THRESHOLD = 0.28;
const VERTICAL_THRESHOLD = 0.2;
const FLY_OUT_MS = 180;

function directionOf(dx: number, dy: number, width: number, height: number, strict: boolean): SwipeDirection | null {
  const horizontal = Math.abs(dx) / width;
  const vertical = Math.abs(dy) / height;
  if (horizontal >= vertical) {
    if (!strict || horizontal > HORIZONTAL_THRESHOLD) return dx < 0 ? 'left' : 'right';
  } else if (!strict || vertical > VERTICAL_THRESHOLD) {
    return dy < 0 ? 'up' : 'down';
  }
  return null;
}

export function SwipeCard({
  source,
  item,
  onSwipe,
}: {
  source: SwipeSource;
  item: SourceItem;
  onSwipe: (direction: SwipeDirection) => void;
}) {
  const start = useRef<{ x: number; y: number; id: number } | null>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [leaving, setLeaving] = useState<SwipeDirection | null>(null);
  const [playing, setPlaying] = useState(false);
  const card = useRef<HTMLDivElement>(null);

  function size() {
    const rect = card.current?.getBoundingClientRect();
    return { width: rect?.width ?? 300, height: rect?.height ?? 400 };
  }

  function down(event: PointerEvent<HTMLDivElement>) {
    if (playing || leaving !== null) return;
    start.current = { x: event.clientX, y: event.clientY, id: event.pointerId };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function move(event: PointerEvent<HTMLDivElement>) {
    if (start.current?.id !== event.pointerId) return;
    setOffset({ x: event.clientX - start.current.x, y: event.clientY - start.current.y });
  }

  function up(event: PointerEvent<HTMLDivElement>) {
    if (start.current?.id !== event.pointerId) return;
    start.current = null;
    const { width, height } = size();
    const direction = directionOf(offset.x, offset.y, width, height, true);
    if (direction === null) {
      setOffset({ x: 0, y: 0 });
      return;
    }
    setLeaving(direction);
    setTimeout(() => onSwipe(direction), FLY_OUT_MS);
  }

  const { width, height } = size();
  const hint = offset.x === 0 && offset.y === 0 ? null : directionOf(offset.x, offset.y, width, height, false);
  const flyOut = {
    left: 'translate(-150%, 0) rotate(-20deg)',
    right: 'translate(150%, 0) rotate(20deg)',
    up: 'translate(0, -150%)',
    down: 'translate(0, 150%)',
  };
  const transform =
    leaving === null ? `translate(${offset.x}px, ${offset.y}px) rotate(${offset.x * 0.04}deg)` : flyOut[leaving];

  return (
    <div
      ref={card}
      className={`swipe-card${start.current === null ? ' swipe-card--settling' : ''}`}
      style={{ transform }}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={() => {
        start.current = null;
        setOffset({ x: 0, y: 0 });
      }}
    >
      <MediaView source={source} item={item} variant="full" playable={playing} />
      {hint !== null && (
        <span className={`swipe-card__hint swipe-card__hint--${hint}`}>{DECISION_LABEL[DECISION_FOR[hint]]}</span>
      )}
      {item.kind === 'video' && (
        <button type="button" className="btn btn--small swipe-card__play" onClick={() => setPlaying((p) => !p)}>
          {playing ? 'Back to swiping' : 'Play video'}
        </button>
      )}
    </div>
  );
}

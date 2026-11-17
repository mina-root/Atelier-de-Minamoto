import { useEffect } from 'react';
import type { IllustrationItem } from '../data';
import './PortfolioModal.css';

export type ModalContent =
  | { kind: 'illustration'; item: IllustrationItem }
  | { kind: 'text'; title: string; content: string };

interface PortfolioModalProps {
  content: ModalContent | null;
  onClose: () => void;
}

function IllustrationContent({ item }: { item: IllustrationItem }) {
  return (
    <div className="illustration-modal-content">
      <div
        className="illustration-modal-media"
        style={{ aspectRatio: item.aspectRatio || (item.type === 'youtube' ? 1.7778 : 1) }}
      >
        {item.type === 'youtube' ? (
          <iframe
            src={`https://www.youtube.com/embed/${item.videoId}?autoplay=1`}
            title={item.title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
          />
        ) : item.type === 'soundcloud' ? (
          <iframe
            title={item.title ?? 'SoundCloud player'}
            scrolling="no"
            allow="autoplay"
            src={`https://w.soundcloud.com/player/?url=https%3A//api.soundcloud.com/tracks/${item.trackId}&color=%23ff5500&auto_play=true&hide_related=true&show_comments=false&show_user=true&show_reposts=false&show_teaser=false&visual=true`}
          />
        ) : (
          <img src={item.src} alt={item.title ?? ''} />
        )}
      </div>
      <div className="illustration-modal-description">
        {item.title && <h2>{item.title}</h2>}
        {item.caption && <p>{item.caption}</p>}
      </div>
    </div>
  );
}

export function PortfolioModal({ content, onClose }: PortfolioModalProps) {
  useEffect(() => {
    if (!content) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [content, onClose]);

  if (!content) return null;

  const isText = content.kind === 'text';

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={isText ? content.title : content.item.title ?? '作品詳細'}
      onClick={onClose}
    >
      {content.kind === 'illustration' ? (
        <IllustrationContent item={content.item} />
      ) : (
        <article className="text-modal-content" onClick={(event) => event.stopPropagation()}>
          <h2>{content.title}</h2>
          <div className="text-modal-body">{content.content}</div>
          <button type="button" onClick={onClose}>閉じる</button>
        </article>
      )}
      <p className="modal-close-hint">
        {isText ? 'Click anywhere outside to close' : 'Click anywhere to close'}
      </p>
    </div>
  );
}

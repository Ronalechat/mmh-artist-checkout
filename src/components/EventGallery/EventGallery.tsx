import { type CSSProperties, type PointerEvent, useEffect, useState } from 'react';
import styles from './EventGallery.module.css';

type EventGalleryProps = {
  images: string[];
};

export function EventGallery({ images }: EventGalleryProps) {
  const [activeImage, setActiveImage] = useState(images[0] ?? '');
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [zoomPosition, setZoomPosition] = useState({ x: 50, y: 50 });

  useEffect(() => {
    setActiveImage(images[0] ?? '');
    setLightboxOpen(false);
  }, [images]);

  function updateZoomPosition(pointerEvent: PointerEvent<HTMLButtonElement>) {
    const bounds = pointerEvent.currentTarget.getBoundingClientRect();
    const x = ((pointerEvent.clientX - bounds.left) / bounds.width) * 100;
    const y = ((pointerEvent.clientY - bounds.top) / bounds.height) * 100;
    setZoomPosition({ x, y });
  }

  return (
    <div className={styles.heroGallery}>
      <div className={styles.heroImageWrap}>
        <button
          className={styles.heroImageButton}
          onPointerMove={updateZoomPosition}
          style={{ '--zoom-x': `${zoomPosition.x}%`, '--zoom-y': `${zoomPosition.y}%` } as CSSProperties}
          type="button"
        >
          <img alt="" className={styles.heroImage} src={activeImage} />
        </button>
        <button className={styles.lightboxButton} onClick={() => setLightboxOpen(true)} type="button" aria-label="Open image gallery">
          +
        </button>
      </div>
      {images.length > 1 ? (
        <div className={styles.thumbnailRow} aria-label="Image gallery">
          {images.map((image, index) => (
            <button
              aria-label={`View image ${index + 1}`}
              aria-pressed={activeImage === image}
              className={activeImage === image ? styles.activeThumbnail : styles.thumbnail}
              key={image}
              onClick={() => setActiveImage(image)}
              type="button"
            >
              <img alt="" src={image} />
            </button>
          ))}
        </div>
      ) : null}

      {lightboxOpen ? (
        <div className={styles.lightbox} role="dialog" aria-modal="true" aria-label="Image gallery">
          <button className={styles.lightboxClose} onClick={() => setLightboxOpen(false)} type="button" aria-label="Close image gallery">
            x
          </button>
          <img alt="" src={activeImage} />
          {images.length > 1 ? (
            <div className={styles.lightboxThumbs}>
              {images.map((image, index) => (
                <button
                  aria-label={`View image ${index + 1}`}
                  aria-pressed={activeImage === image}
                  className={activeImage === image ? styles.activeThumbnail : styles.thumbnail}
                  key={image}
                  onClick={() => setActiveImage(image)}
                  type="button"
                >
                  <img alt="" src={image} />
                </button>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

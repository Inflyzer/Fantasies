import React, { useState } from 'react';
import { type AvatarCropData } from './Types';

interface Props {
  src: string;
  alt: string;
  crop?: AvatarCropData | null;
  className?: string;
  style?: React.CSSProperties;
}

export default function CropImg({ src, alt, crop, className, style }: Props) {
  const [ratio, setRatio] = useState<number | null>(null);

  if (!crop || crop.z <= 1.001 && Math.abs(crop.x) < 0.001 && Math.abs(crop.y) < 0.001) {
    return (
      <img
        src={src}
        alt={alt}
        className={className}
        style={{ objectFit: 'cover', ...style }}
      />
    );
  }

  const z = Math.max(1, crop.z || 1);
  const imgW = ratio !== null ? (ratio >= 1 ? ratio * 100 * z : 100 * z) : 100 * z;
  const imgH = ratio !== null ? (ratio >= 1 ? 100 * z : (100 / ratio) * z) : 100 * z;

  const tx = -(crop.x || 0) * 100;
  const ty = -(crop.y || 0) * 100;

  return (
    <div
      className={className}
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        overflow: 'hidden',
        ...style,
      }}
    >
      <img
        src={src}
        alt={alt}
        draggable={false}
        onLoad={(e) => {
          const el = e.currentTarget;
          if (el.naturalWidth > 0 && el.naturalHeight > 0) {
            setRatio(el.naturalWidth / el.naturalHeight);
          }
        }}
        style={{
          position: 'absolute',
          left: '50%',
          top: '50%',
          width: `${imgW}%`,
          height: `${imgH}%`,
          maxWidth: 'none',
          maxHeight: 'none',
          objectFit: 'cover',
          transform: `translate(calc(-50% + ${tx}%), calc(-50% + ${ty}%))`,
          display: 'block',
          pointerEvents: 'none',
        }}
      />
    </div>
  );
}

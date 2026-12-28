import React from 'react';
import { GeneratedNewsResult } from '../types';
import { readableTextColor } from '../utils/brandStrip';

interface PublicationThumbnailProps {
  item: GeneratedNewsResult;
  /** Color of the outlet, for the publications whose card was not exported yet. */
  color: string;
  /** Size of the box. */
  className: string;
}

/** The card as it was last exported or, until then, the photo of the article or its category. */
export const PublicationThumbnail: React.FC<PublicationThumbnailProps> = ({ item, color, className }) => {
  const image = item.thumbnail || item.article?.mainImage;
  return (
    <span
      aria-hidden="true"
      className={`relative flex shrink-0 items-end overflow-hidden rounded-lg p-1.5 ${className}`}
      style={{ backgroundColor: color, color: readableTextColor(color) }}
    >
      <span className="w-full truncate text-[9px] font-bold uppercase leading-tight">
        {item.cardEdits?.category || item.posts?.feed?.category || item.article?.category || 'Noticia'}
      </span>
      {image && (
        <img
          key={image}
          src={image}
          alt=""
          loading="lazy"
          onError={(e) => {
            e.currentTarget.style.display = 'none';
          }}
          className="absolute inset-0 h-full w-full object-cover object-bottom"
        />
      )}
    </span>
  );
};

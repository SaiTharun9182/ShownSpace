import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';

export function EventTypeCard({ category, eventName, image, imageCredit }) {
  const search = new URLSearchParams({ subType: eventName });

  return (
    <div>
      <Link
        to={`/event-organiser/category/${category.slug}?${search.toString()}`}
        className="group relative isolate flex min-h-52 overflow-hidden rounded-2xl bg-slate-900 text-white shadow-card transition duration-300 hover:-translate-y-1 hover:shadow-card-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:min-h-56"
      >
        {Array.isArray(image) ? (
          <div className="absolute inset-0 -z-20 grid grid-cols-2 gap-0.5 bg-white transition duration-500 group-hover:scale-105">
            {image.map((photo) => (
              <img key={photo} src={photo} alt={eventName} loading="lazy" className="h-full w-full object-cover" />
            ))}
          </div>
        ) : (
          <img
            src={image}
            alt={eventName}
            loading="lazy"
            className="absolute inset-0 -z-20 h-full w-full object-cover transition duration-500 group-hover:scale-105"
          />
        )}
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-slate-950/90 via-slate-950/15 to-slate-950/10 transition group-hover:from-slate-950/95" />
        <span className="absolute left-3 top-3 rounded-full border border-white/30 bg-black/35 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-white backdrop-blur-sm">
          {category.shortName}
        </span>
        <div className="mt-auto flex w-full items-end justify-between gap-2 p-4">
          <h3 className="text-sm font-extrabold leading-snug drop-shadow sm:text-base">{eventName}</h3>
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white px-2.5 py-1.5 text-[10px] font-extrabold text-brandText transition group-hover:bg-primary group-hover:text-white sm:opacity-0 sm:group-hover:opacity-100">
            View Venues <ArrowUpRight className="h-3.5 w-3.5" />
          </span>
        </div>
      </Link>
      {imageCredit && (
        <p className="px-1 pt-1.5 text-[10px] text-brandText-muted">
          Photo by <a href={imageCredit.source} target="_blank" rel="noreferrer" className="underline">{imageCredit.author}</a>
          {' · '}
          <a href={imageCredit.licenseUrl} target="_blank" rel="noreferrer" className="underline">{imageCredit.license}</a>
          {imageCredit.additionalSource && (
            <>
              {' · '}
              <a href={imageCredit.additionalSource.source} target="_blank" rel="noreferrer" className="underline">
                {imageCredit.additionalSource.author}
              </a>
            </>
          )}
        </p>
      )}
    </div>
  );
}

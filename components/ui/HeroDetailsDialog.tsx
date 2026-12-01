'use client';

import { ArrowRight, ArrowUpRight, X } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useRef } from 'react';
import type { HeroDetail } from '@/lib/hero-details';

interface HeroDetailsDialogProps {
  card: {
    title: string;
    description: string;
    tags: string[];
    link: { href: string; label: string };
  };
  details: HeroDetail[];
  onClose: () => void;
}

export default function HeroDetailsDialog({ card, details, onClose }: HeroDetailsDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const root = document.documentElement;
    const overflow = root.style.overflow;
    root.style.overflow = 'hidden';
    if (!dialog.open) dialog.showModal();

    return () => { root.style.overflow = overflow; };
  }, []);

  function close() {
    dialogRef.current?.close();
    onClose();
  }

  return (
    <dialog
      id="hero-details"
      ref={dialogRef}
      aria-labelledby="hero-details-title"
      aria-describedby="hero-details-description"
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      onClick={(event) => { if (event.target === event.currentTarget) close(); }}
      className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-xl overflow-y-auto overscroll-contain select-text border-2 border-border bg-card p-0 text-foreground shadow-2xl backdrop:bg-black/65"
      data-lenis-prevent
    >
      <div className="space-y-5 p-5 sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <h2 id="hero-details-title" className="text-2xl font-black tracking-tight sm:text-3xl">{card.title}</h2>
          <button
            type="button"
            autoFocus
            onClick={close}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center border border-border hover:bg-muted focus-visible:outline-2 focus-visible:outline-primary"
            aria-label="Close details"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <p id="hero-details-description" className="text-sm leading-relaxed text-muted-foreground">{card.description}</p>
        {card.tags.length > 0 && (
          <ul aria-label="Highlights" className="flex flex-wrap gap-2">
            {card.tags.map((tag) => <li key={tag} className="bg-muted px-2 py-1 text-xs font-semibold">{tag}</li>)}
          </ul>
        )}

        {details.length > 0 && (
          <ul className="divide-y divide-border border-y border-border">
            {details.map((detail, index) => (
              <li className="py-3" key={`${detail.title}-${index}`}>
                {detail.external && detail.href ? (
                  <a href={detail.href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 font-semibold text-primary hover:underline">
                    {detail.title}<ArrowUpRight size={14} aria-hidden="true" />
                  </a>
                ) : detail.href ? (
                  <Link href={detail.href} onClick={close} className="inline-flex items-center gap-2 font-semibold text-primary hover:underline">
                    {detail.title}<ArrowRight size={14} aria-hidden="true" />
                  </Link>
                ) : (
                  <p className="font-semibold">{detail.title}</p>
                )}
                {detail.summary && <p className="mt-1 text-sm text-muted-foreground">{detail.summary}</p>}
              </li>
            ))}
          </ul>
        )}

        <Link
          href={card.link.href}
          onClick={close}
          className="inline-flex min-h-11 items-center gap-2 border border-border px-4 text-sm font-bold hover:bg-muted focus-visible:outline-2 focus-visible:outline-primary"
        >
          {card.link.label}<ArrowRight size={16} aria-hidden="true" />
        </Link>
      </div>
    </dialog>
  );
}

'use client';

import { memo } from 'react';
import { Award, Eye, ShieldCheck } from 'lucide-react';
import Image from 'next/image';
import type { Certificate } from '@/types/certificate';

interface CertificatesGridProps {
  certificates: Certificate[];
  onSelect: (cert: Certificate) => void;
}

/**
 * Accessible, semantic grid fallback for reduced-motion users, devices
 * without WebGL, or visitors who prefer a static overview.
 */
const CertificatesGrid = memo(function CertificatesGrid({
  certificates,
  onSelect,
}: CertificatesGridProps) {
  return (
    <ul
      className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 sm:gap-4"
      aria-label="Technical certificates list"
    >
      {certificates.map((cert) => (
        <li key={cert.id} className="h-full">
          <button
            type="button"
            onClick={() => onSelect(cert)}
            className="group w-full text-left bg-card border-2 border-border hover:border-primary transition-all p-2.5 sm:p-3 flex flex-col justify-between h-full cursor-pointer overflow-hidden"
            aria-label={`Preview certificate: ${cert.title}`}
          >
            <div>
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-muted mb-2.5 border border-border/50">
                <div className="absolute inset-0 paper-grid opacity-50 z-0" aria-hidden="true" />
                {cert.image ? (
                  <Image
                    src={cert.image}
                    alt={cert.title}
                    fill
                    sizes="(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 16vw"
                    className="object-contain p-2 relative z-10 transition-transform duration-300 group-hover:scale-105"
                    loading="lazy"
                  />
                ) : (
                  <div className="relative z-10 flex h-full items-center justify-center">
                    <Award className="w-8 h-8 text-foreground/25" />
                  </div>
                )}

                <div className="absolute inset-0 z-20 bg-background/80 backdrop-blur-xs flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                  <span className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-primary">
                    <Eye className="w-3.5 h-3.5" /> Preview
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-1 text-[10px] font-mono font-bold uppercase tracking-wider text-primary truncate mb-1">
                <ShieldCheck className="w-3 h-3 shrink-0" />
                <span className="truncate">{cert.issuer}</span>
              </div>

              <h3 className="text-xs sm:text-sm font-bold text-foreground group-hover:text-primary transition-colors leading-snug line-clamp-2">
                {cert.title}
              </h3>
            </div>

            <div className="mt-3 pt-2 border-t border-border/60 flex items-center justify-between text-[10px] font-mono text-muted-foreground">
              <span>{cert.issue_date ? cert.issue_date.slice(0, 4) : 'Verified'}</span>
              <span className="opacity-0 group-hover:opacity-100 text-primary transition-opacity font-bold">
                View →
              </span>
            </div>
          </button>
        </li>
      ))}
    </ul>
  );
});

export default CertificatesGrid;

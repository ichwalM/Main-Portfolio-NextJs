'use client';

import dynamic from 'next/dynamic';
import { memo, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import Image from 'next/image';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Calendar,
  CheckCircle2,
  ExternalLink,
  Hash,
  LayoutGrid,
  Orbit,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { Certificate } from '@/types/certificate';
import { formatDate } from '@/lib/utils';
import Scene3DGate from '@/components/canvas/Scene3DGate';
import CertificatesGrid from './CertificatesGrid';
import { useCanRender3D } from '@/lib/hooks/useCanRender3D';
import { useGSAP } from '@gsap/react';
import { ensureGsapRegistered, gsap } from '@/lib/animations/gsap';

const CertificateGalleryWebGL = dynamic(
  () => import('./CertificateGalleryWebGL'),
  { ssr: false }
);

interface CertificatesProps {
  certificates: Certificate[];
}

type CertificateCategory = 'all' | 'cloud' | 'ai' | 'security' | 'software';
type ViewMode = 'gallery' | 'grid';

const emptySubscribe = () => () => {};

export const Certificates = memo(function Certificates({ certificates }: CertificatesProps) {
  const [selectedCategory, setSelectedCategory] = useState<CertificateCategory>('all');
  const [previewCert, setPreviewCert] = useState<Certificate | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>('gallery');
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const sectionRef = useRef<HTMLElement>(null);
  const { canRender3D } = useCanRender3D();

  useGSAP(
    () => {
      if (!sectionRef.current) return;
      ensureGsapRegistered();

      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top 86%',
            once: true,
          },
        });

        tl.fromTo(
          '[data-cert-meta]',
          { y: 14, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.55, stagger: 0.06, ease: 'power3.out', clearProps: 'transform,opacity' },
          0
        )
          .fromTo(
            '[data-cert-title]',
            { yPercent: 110 },
            { yPercent: 0, duration: 0.8, ease: 'expo.out', clearProps: 'transform' },
            0.05
          )
          .fromTo(
            '[data-cert-stage]',
            { y: 28, opacity: 0 },
            { y: 0, opacity: 1, duration: 0.75, ease: 'expo.out', clearProps: 'transform,opacity' },
            0.22
          );
      });

      return () => mm.revert();
    },
    { scope: sectionRef }
  );

  // Helper to categorize certificates
  const getCategory = useCallback((cert: Certificate): CertificateCategory => {
    const text = `${cert.title} ${cert.issuer}`.toLowerCase();
    if (
      text.includes('cloud') ||
      text.includes('gcp') ||
      text.includes('google cloud') ||
      text.includes('aws')
    ) {
      return 'cloud';
    }
    if (
      text.includes('ai') ||
      text.includes('genai') ||
      text.includes('gemini') ||
      text.includes('vertex') ||
      text.includes('prompt') ||
      text.includes('intelligence')
    ) {
      return 'ai';
    }
    if (
      text.includes('security') ||
      text.includes('cisco') ||
      text.includes('network') ||
      text.includes('defense')
    ) {
      return 'security';
    }
    return 'software';
  }, []);

  // Compute category counts
  const categoryFilters = useMemo(() => {
    const counts = {
      all: certificates.length,
      cloud: 0,
      ai: 0,
      security: 0,
      software: 0,
    };

    certificates.forEach((cert) => {
      const cat = getCategory(cert);
      counts[cat]++;
    });

    return [
      { id: 'all' as CertificateCategory, label: `All Credentials (${counts.all})` },
      ...(counts.cloud > 0
        ? [{ id: 'cloud' as CertificateCategory, label: `Google Cloud (${counts.cloud})` }]
        : []),
      ...(counts.ai > 0
        ? [{ id: 'ai' as CertificateCategory, label: `AI & GenAI (${counts.ai})` }]
        : []),
      ...(counts.security > 0
        ? [{ id: 'security' as CertificateCategory, label: `Security & Systems (${counts.security})` }]
        : []),
      ...(counts.software > 0
        ? [{ id: 'software' as CertificateCategory, label: `Software & Web (${counts.software})` }]
        : []),
    ];
  }, [certificates, getCategory]);

  // Filtered certificates list
  const filteredCertificates = useMemo(() => {
    if (selectedCategory === 'all') return certificates;
    return certificates.filter((cert) => getCategory(cert) === selectedCategory);
  }, [certificates, selectedCategory, getCategory]);

  // Preview Modal Navigation
  const currentIndex = previewCert
    ? filteredCertificates.findIndex((c) => c.id === previewCert.id)
    : -1;

  const navigatePreview = useCallback(
    (direction: 1 | -1) => {
      if (currentIndex === -1 || !filteredCertificates.length) return;
      const nextIndex =
        (currentIndex + direction + filteredCertificates.length) % filteredCertificates.length;
      setPreviewCert(filteredCertificates[nextIndex]);
    },
    [currentIndex, filteredCertificates]
  );

  // Keyboard navigation & body scroll locking for preview modal
  useEffect(() => {
    if (!previewCert) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPreviewCert(null);
      if (e.key === 'ArrowLeft') navigatePreview(-1);
      if (e.key === 'ArrowRight') navigatePreview(1);
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [previewCert, navigatePreview]);

  const fallbackGrid = (
    <CertificatesGrid certificates={filteredCertificates} onSelect={setPreviewCert} />
  );

  const isWebGLActive = viewMode === 'gallery' && canRender3D;

  return (
    <section
      ref={sectionRef}
      id="certificates"
      className="py-16 md:py-20 bg-card/30 border-t border-border relative overflow-hidden"
    >
      <div className="container mx-auto px-6">
        {/* Header Section */}
        <div className="mb-8 sm:mb-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div>
              <div data-cert-meta className="flex items-center gap-2 mb-2">
                <span className="w-2.5 h-2.5 bg-primary rounded-full inline-block" />
                <span className="text-xs font-semibold uppercase tracking-wider text-primary">
                  Verified Industry Credentials
                </span>
              </div>
              <div className="overflow-hidden">
                <h2 data-cert-title className="text-4xl md:text-6xl font-black tracking-tighter leading-tight">
                  Technical Certifications.
                </h2>
              </div>
              <p data-cert-meta className="text-muted-foreground text-base mt-2 max-w-2xl leading-relaxed">
                Verified industry credentials across Google Cloud Platform, GenAI, Network Defense, and Full-Stack Architecture.
              </p>
            </div>

            <div data-cert-meta className="flex flex-wrap items-center gap-2.5 shrink-0">
              <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-wider text-muted-foreground bg-card px-4 py-2 border border-border">
                <CheckCircle2 className="w-4 h-4 text-primary" />
                <span>{certificates.length} Verified Records</span>
              </div>

              {canRender3D && (
                <div
                  className="inline-flex border border-border bg-card p-0.5"
                  role="group"
                  aria-label="Certificate view mode"
                >
                  <button
                    type="button"
                    onClick={() => setViewMode('gallery')}
                    className={`px-2.5 py-1.5 text-[11px] font-bold uppercase tracking-wider flex items-center gap-1 transition-colors cursor-pointer ${
                      viewMode === 'gallery'
                        ? 'bg-primary text-primary-foreground'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    <Orbit className="w-3.5 h-3.5" />
                    <span>3D</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('grid')}
                    className={`px-2.5 py-1.5 text-[11px] font-bold uppercase tracking-wider flex items-center gap-1 transition-colors cursor-pointer ${
                      viewMode === 'grid'
                        ? 'bg-primary text-primary-foreground'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    <LayoutGrid className="w-3.5 h-3.5" />
                    <span>Grid</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Category Filters */}
        <div data-cert-meta className="flex items-center gap-2 overflow-x-auto pb-3 mb-6 [scrollbar-width:none]">
          {categoryFilters.map((cat) => {
            const isActive = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider whitespace-nowrap border-2 transition-all cursor-pointer ${
                  isActive
                    ? 'bg-primary border-primary text-primary-foreground shadow-sm'
                    : 'bg-card border-border hover:border-primary/60 text-foreground'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        {/* Interactive Curved Gallery (or accessible Grid fallback) */}
        <div data-cert-stage>
          {viewMode === 'grid' ? (
            fallbackGrid
          ) : (
            <Scene3DGate fallback={fallbackGrid}>
              <CertificateGalleryWebGL
                certificates={filteredCertificates}
                onSelectCert={setPreviewCert}
                isModalOpen={Boolean(previewCert)}
              />
            </Scene3DGate>
          )}
        </div>

        {/* Semantic HTML list for Search Engines & Screen Readers when WebGL canvas is active */}
        {isWebGLActive && (
          <ul className="sr-only" aria-label="All verified technical certificates">
            {filteredCertificates.map((cert) => (
              <li key={cert.id}>
                <h4>{cert.title}</h4>
                <span>Issued by {cert.issuer}</span>
                {cert.credential_id && <span>Credential ID: {cert.credential_id}</span>}
                {cert.credential_url && (
                  <a href={cert.credential_url} target="_blank" rel="noopener noreferrer">
                    Verify {cert.title}
                  </a>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Interactive Certificate Preview Modal / Lightbox (Portal) */}
      {mounted &&
        createPortal(
          <AnimatePresence>
            {previewCert && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-[999] flex items-center justify-center p-4 sm:p-6 bg-background/85 backdrop-blur-md overflow-y-auto"
                onClick={() => setPreviewCert(null)}
              >
                <motion.div
                  initial={{ scale: 0.94, y: 20 }}
                  animate={{ scale: 1, y: 0 }}
                  exit={{ scale: 0.94, y: 20 }}
                  transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                  onClick={(e) => e.stopPropagation()}
                  className="relative w-full max-w-3xl bg-card border-2 border-border shadow-2xl overflow-hidden my-auto"
                  role="dialog"
                  aria-modal="true"
                  aria-label={previewCert.title}
                >
                  {/* Modal Header */}
                  <div className="px-5 sm:px-6 py-3.5 border-b border-border bg-card/90 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-2.5">
                      <span className="w-2.5 h-2.5 bg-primary rounded-full animate-pulse" />
                      <span className="text-xs font-mono font-bold uppercase tracking-wider text-muted-foreground">
                        CREDENTIAL PREVIEW [{currentIndex + 1} / {filteredCertificates.length}]
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => navigatePreview(-1)}
                        className="w-8 h-8 flex items-center justify-center border border-border bg-background hover:bg-muted text-foreground transition-colors cursor-pointer"
                        aria-label="Previous certificate"
                      >
                        <ArrowLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => navigatePreview(1)}
                        className="w-8 h-8 flex items-center justify-center border border-border bg-background hover:bg-muted text-foreground transition-colors cursor-pointer"
                        aria-label="Next certificate"
                      >
                        <ArrowRight className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setPreviewCert(null)}
                        className="w-8 h-8 flex items-center justify-center border border-border bg-background hover:bg-destructive hover:text-destructive-foreground transition-colors cursor-pointer ml-1"
                        aria-label="Close preview"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Modal Artwork Preview */}
                  <div className="relative aspect-[16/10] sm:aspect-[16/9] w-full bg-muted/60 overflow-hidden border-b border-border flex items-center justify-center p-4 sm:p-6">
                    <div className="absolute inset-0 paper-grid opacity-60 z-0" aria-hidden="true" />
                    {previewCert.image ? (
                      <Image
                        src={previewCert.image}
                        alt={previewCert.title}
                        fill
                        className="object-contain p-4 relative z-10"
                        priority
                      />
                    ) : (
                      <div className="relative z-10 flex flex-col items-center justify-center gap-3">
                        <Award className="w-16 h-16 text-primary/40" />
                        <span className="text-xs font-mono text-muted-foreground">
                          No Certificate Image Available
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Modal Meta Details & Verification */}
                  <div className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-primary/10 border border-primary/30 text-primary text-[11px] font-bold uppercase tracking-wider">
                          <ShieldCheck className="w-3.5 h-3.5" />
                          {previewCert.issuer}
                        </span>
                        {previewCert.issue_date && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-mono text-muted-foreground">
                            <Calendar className="w-3.5 h-3.5" />
                            {previewCert.issue_date.length === 4 ? previewCert.issue_date : formatDate(previewCert.issue_date)}
                          </span>
                        )}
                      </div>

                      <h3 className="text-lg sm:text-xl font-black text-foreground tracking-tight">
                        {previewCert.title}
                      </h3>

                      {previewCert.credential_id && (
                        <p className="text-xs font-mono text-muted-foreground flex items-center gap-1">
                          <Hash className="w-3 h-3" />
                          ID: <span className="text-foreground">{previewCert.credential_id}</span>
                        </p>
                      )}
                    </div>

                    {/* Verification CTA */}
                    {previewCert.credential_url ? (
                      <a
                        href={previewCert.credential_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-5 py-2.5 bg-primary text-primary-foreground font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 hover:bg-primary/90 transition-colors shrink-0 shadow-sm"
                      >
                        <span>Verify Credential</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    ) : (
                      <span className="px-4 py-2 bg-muted text-muted-foreground text-xs font-bold uppercase tracking-wider border border-border shrink-0">
                        Institutional Record
                      </span>
                    )}
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </section>
  );
});

export default Certificates;

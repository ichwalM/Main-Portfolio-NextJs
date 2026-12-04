'use client';

import { useEffect } from 'react';
import { ensureGsapRegistered, gsap } from '@/lib/animations/gsap';

/**
 * Coordinates GSAP ScrollTrigger choreography for server-rendered homepage
 * sections (#blog, #contact, and footer) without converting those sections
 * into client bundles.
 */
export default function EditorialHomeMotion() {
  useEffect(() => {
    ensureGsapRegistered();

    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      // Blog section choreography
      const blogSection = document.getElementById('blog');
      if (blogSection) {
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: blogSection,
            start: 'top 86%',
            once: true,
          },
        });

        tl.fromTo(
          '#blog [data-blog-title]',
          { yPercent: 110 },
          { yPercent: 0, duration: 0.8, ease: 'expo.out', clearProps: 'transform' },
          0
        )
          .fromTo(
            '#blog [data-blog-sub]',
            { y: 14, opacity: 0 },
            { y: 0, opacity: 1, duration: 0.55, ease: 'power3.out', clearProps: 'transform,opacity' },
            0.12
          )
          .fromTo(
            '#blog [data-blog-card]',
            { y: 36, opacity: 0, clipPath: 'inset(12% 0% 0% 0%)' },
            {
              y: 0,
              opacity: 1,
              clipPath: 'inset(0% 0% 0% 0%)',
              duration: 0.72,
              stagger: 0.1,
              ease: 'power3.out',
              clearProps: 'transform,opacity,clipPath',
            },
            0.2
          )
          .fromTo(
            '#blog [data-blog-cta]',
            { y: 16, opacity: 0 },
            { y: 0, opacity: 1, duration: 0.55, ease: 'power3.out', clearProps: 'transform,opacity' },
            0.42
          );
      }

      // Contact closing section choreography
      const contactSection = document.getElementById('contact');
      if (contactSection) {
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: contactSection,
            start: 'top 86%',
            once: true,
          },
        });

        tl.fromTo(
          '#contact [data-contact-title]',
          { yPercent: 110 },
          { yPercent: 0, duration: 0.85, ease: 'expo.out', clearProps: 'transform' },
          0
        )
          .fromTo(
            '#contact [data-contact-sub]',
            { y: 16, opacity: 0 },
            { y: 0, opacity: 1, duration: 0.6, ease: 'power3.out', clearProps: 'transform,opacity' },
            0.14
          )
          .fromTo(
            '#contact [data-contact-channel]',
            { x: -22, opacity: 0 },
            {
              x: 0,
              opacity: 1,
              duration: 0.55,
              stagger: 0.08,
              ease: 'power3.out',
              clearProps: 'transform,opacity',
            },
            0.22
          )
          .fromTo(
            '#contact [data-contact-form-card]',
            { y: 32, opacity: 0 },
            { y: 0, opacity: 1, duration: 0.75, ease: 'expo.out', clearProps: 'transform,opacity' },
            0.22
          );
      }

      // Footer choreography
      const footerEl = document.querySelector('footer[data-site-footer]');
      if (footerEl) {
        gsap.fromTo(
          'footer[data-site-footer] [data-footer-col]',
          { y: 22, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.65,
            stagger: 0.09,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: footerEl,
              start: 'top 88%',
              once: true,
            },
          }
        );
      }
    });

    return () => mm.revert();
  }, []);

  return null;
}

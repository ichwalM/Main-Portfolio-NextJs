'use client';

import Link from 'next/link';
import Image from 'next/image';
import { motion, AnimatePresence, Variants } from 'framer-motion';
import { useState, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { Menu, X, LayoutGrid } from 'lucide-react';
import ThemeToggle from '@/components/ui/ThemeToggle';

const navItems = [
  { name: 'Home', href: '#home' },
  { name: 'About', href: '#about' },
  { name: 'Projects', href: '#projects' },
  { name: 'Skills', href: '#skills' },
  { name: 'Experience', href: '#experience' },
  { name: 'Certificates', href: '#certificates' },
  { name: 'Blog', href: '#blog' },
  { name: 'Contact', href: '#contact' },
];

export default function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('home');
  const pathname = usePathname();
  const isHome = pathname === '/';

  const handleNavClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    // If not on home page and it's a hash link, let Next.js handle the cross-page route
    if (!isHome && href.startsWith('#')) return;

    if (href.startsWith('#')) {
      e.preventDefault();
      const targetId = href.replace('#', '');
      const lenis = window.__lenis;
      if (targetId === 'home') {
        if (lenis) {
          lenis.scrollTo(0, { duration: 1.0 });
        } else {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      } else {
        const elem = document.getElementById(targetId);
        if (elem) {
          if (lenis) {
            lenis.scrollTo(elem, { offset: -64, duration: 1.05 });
          } else {
            elem.scrollIntoView({ behavior: 'smooth' });
          }
        }
      }
      setIsMobileMenuOpen(false);
    }
  };

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 8);

      if (!isHome) return;

      // Scrollspy logic
      const sections = navItems.map(item => item.href.replace('#', ''));
      let current = '';
      
      // If at top of page, set home
      if (window.scrollY < 100) {
        setActiveSection('home');
        return;
      }

      for (const section of sections) {
        const element = document.getElementById(section);
        if (element) {
          const rect = element.getBoundingClientRect();
          // Adjust offset to detect section when it's near the middle of the viewport
          if (rect.top <= 250 && rect.bottom >= 250) {
            current = section;
          }
        }
      }

      // If reached the bottom of the page, set the last section
      if ((window.innerHeight + Math.round(window.scrollY)) >= document.body.offsetHeight - 50) {
         current = sections[sections.length - 1];
      }

      if (current) {
        setActiveSection(current);
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    // Initial call
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, [isHome]);

  // Lock body scroll when mobile menu is open
  useEffect(() => {
    if (isMobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
  }, [isMobileMenuOpen]);

  const menuVariants: Variants = {
    closed: {
      opacity: 0,
      x: "100%",
      transition: { type: "tween", duration: 0.3, ease: [0.22, 1, 0.36, 1], when: "afterChildren" },
    },
    open: {
      opacity: 1,
      x: 0,
      transition: { type: "tween", duration: 0.3, ease: [0.22, 1, 0.36, 1], staggerChildren: 0.07, delayChildren: 0.15 },
    },
  };

  const itemVariants: Variants = {
    closed: { opacity: 0, x: 30 },
    open: { opacity: 1, x: 0, transition: { duration: 0.3, ease: 'easeOut' } },
  };

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        scrolled || isMobileMenuOpen
          ? 'bg-background/95 backdrop-blur-md border-b border-border py-4 shadow-sm'
          : 'bg-transparent py-6'
      }`}
    >
      <nav className="container mx-auto px-6 flex items-center justify-between">
        {/* Logo */}
        <Link
          href="/"
          className="flex items-center gap-2.5 z-50 relative group select-none"
          onClick={() => setIsMobileMenuOpen(false)}
        >
          <div
            data-navbar-ic-logo
            className="relative w-8 h-8 rounded-xl overflow-hidden shrink-0 shadow-sm border border-emerald-500/30 group-hover:border-emerald-500/60 transition-all duration-300"
          >
            <Image
              src="/aset/svg/logo_ic_badge.svg"
              alt="Ichwal Logo"
              width={32}
              height={32}
              className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300"
              priority
            />
          </div>
          <span className="text-xl font-black tracking-tight text-foreground group-hover:text-primary transition-colors duration-200">
            ICHWAL<span className="text-primary">.</span>
          </span>
        </Link>

        {/* Desktop Navigation */}
        <ul className="hidden xl:flex items-center gap-2">
          {navItems.map((item) => {
            const href = item.href.startsWith('#') && !isHome ? `/${item.href}` : item.href;
            const targetId = item.href.replace('#', '');
            const isActive = isHome && activeSection === targetId;

            return (
              <li key={item.name}>
                <Link
                  href={href}
                  onClick={(e) => handleNavClick(e, item.href)}
                  className={`flex items-center justify-center px-3.5 py-1.5 text-xs font-bold tracking-wider uppercase border transition-colors duration-200 ${
                    isActive 
                      ? 'bg-primary text-primary-foreground border-primary' 
                      : 'border-border text-foreground hover:bg-muted'
                  }`}
                >
                  {item.name}
                </Link>
              </li>
            );
          })}
        </ul>

        {/* CTA Button & Theme Toggle */}
        <div className="hidden md:flex items-center gap-3">
          <ThemeToggle />
          <Link
            href="/wall-app"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground text-xs font-bold tracking-wide uppercase hover:opacity-90 transition-opacity h-9 border border-primary"
          >
            <LayoutGrid size={14} strokeWidth={2.5} />
            Wall App
          </Link>
        </div>

        {/* Mobile Menu Button */}
        <button
          className="xl:hidden z-50 relative text-foreground p-2 border border-border hover:bg-foreground hover:text-background transition-colors h-10 w-10 flex items-center justify-center"
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          aria-label="Toggle menu"
        >
          {isMobileMenuOpen ? <X size={20} strokeWidth={1.5} /> : <Menu size={20} strokeWidth={1.5} />}
        </button>

        {/* Mobile Menu Overlay */}
        <AnimatePresence>
          {isMobileMenuOpen && (
            <motion.div
              initial="closed"
              animate="open"
              exit="closed"
              variants={menuVariants}
              className="fixed inset-0 top-0 left-0 w-full h-dvh bg-background z-40 flex flex-col items-start justify-center xl:hidden overflow-hidden border-l border-border"
              style={{ padding: '3rem 2.5rem' }}
            >
              <ul className="flex flex-col gap-3 w-full">
                {navItems.map((item) => {
                  const href = item.href.startsWith('#') && !isHome ? `/${item.href}` : item.href;
                  const targetId = item.href.replace('#', '');
                  const isActive = isHome && activeSection === targetId;

                  return (
                    <motion.li key={item.name} variants={itemVariants} className="w-full pb-2">
                      <Link
                        href={href}
                        className={`flex items-center gap-4 text-3xl font-black tracking-tighter uppercase transition-colors px-4 py-3 border ${
                          isActive
                            ? 'bg-foreground text-background border-foreground'
                            : 'border-border text-foreground hover:bg-foreground hover:text-background'
                        }`}
                        onClick={(e) => handleNavClick(e, item.href)}
                      >
                        {item.name}
                      </Link>
                    </motion.li>
                  );
                })}

                <motion.li variants={itemVariants} className="mt-8 w-full flex flex-col gap-3">
                  <div className="flex items-center gap-3 w-full justify-center">
                    <ThemeToggle />
                  </div>
                  <Link
                    href="/wall-app"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full inline-flex justify-center items-center gap-2 px-8 py-4 bg-primary text-primary-foreground font-bold text-lg tracking-wide hover:bg-primary/90 transition-colors text-center border border-primary"
                    onClick={() => setIsMobileMenuOpen(false)}
                  >
                    <LayoutGrid size={20} strokeWidth={2.5} />
                    Wall App
                  </Link>
                </motion.li>
              </ul>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>
    </header>
  );
}

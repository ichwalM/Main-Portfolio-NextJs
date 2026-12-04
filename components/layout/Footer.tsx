import Link from 'next/link';
import Image from 'next/image';
import { Github, Linkedin, Mail, Twitter, Instagram, ExternalLink } from 'lucide-react';
import { getProfile } from '@/lib/api/profile';
import FooterSocialLinks from './FooterSocialLinks';

const navLinks = [
  { name: 'Home', href: '/' },
  { name: 'Projects', href: '/#projects' },
  { name: 'Blog', href: '/blog' },
  { name: 'Contact', href: '/#contact' },
];

export default async function Footer() {
  // Fetch profile for social links and email
  const profile = await getProfile().catch(() => null);

  const social = profile?.social_links ?? {};
  const email = profile?.email;

  return (
    <footer data-site-footer className="relative mt-24 border-t-2 border-primary">
      <div className="container mx-auto px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
          
          {/* Brand */}
          <div data-footer-col>
            <div className="flex items-center gap-3 mb-3">
              <div className="w-9 h-9 relative rounded-xl overflow-hidden border border-emerald-500/30 shrink-0 shadow-sm">
                <Image
                  src="/aset/svg/logo_ic_badge.svg"
                  alt="Ichwal Logo"
                  width={36}
                  height={36}
                  className="w-full h-full object-contain"
                />
              </div>
              <h3 className="text-2xl font-black tracking-tighter">
                ICHWAL<span className="text-primary">.</span>
              </h3>
            </div>
            <p className="text-muted-foreground text-sm leading-relaxed">
              DevOps Engineer &amp; System Builder focused on reliable infrastructure, automation, and practical web systems.
            </p>
          </div>

          {/* Quick Links */}
          <div data-footer-col>
            <h4 className="text-sm font-bold tracking-tight mb-4">Navigation</h4>
            <ul className="space-y-2">
              {navLinks.map((item) => (
                <li key={item.name}>
                  <Link
                    href={item.href}
                    className="text-muted-foreground hover:text-foreground transition-colors text-sm hover-underline"
                  >
                    {item.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Social — rendered client-side for animation */}
          <div data-footer-col>
            <h4 className="text-sm font-bold tracking-tight mb-4">Connect</h4>
            <FooterSocialLinks social={social} email={email ?? undefined} />
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-border flex flex-col md:flex-row justify-between items-center gap-2">
          <p className="text-muted-foreground text-xs tracking-wider">
            © {new Date().getFullYear()} ICHWAL. ALL RIGHTS RESERVED.
          </p>
          <p className="text-muted-foreground/50 text-xs uppercase tracking-wider font-semibold">
            BUILT WITH NEXT.JS
          </p>
        </div>
      </div>
    </footer>
  );
}

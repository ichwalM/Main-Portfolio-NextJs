import type { Metadata } from "next";
import { Space_Grotesk, DM_Mono } from "next/font/google";
import "./globals.css";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import PageTransition from "@/components/layout/PageTransition";
import InitialLoader from "@/components/animations/InitialLoader";
import SmoothScrollProvider from "@/components/layout/SmoothScrollProvider";
import { ThemeProvider } from "@/lib/context/ThemeContext";
import { WebVitalsReporter } from "@/app/web-vitals";
import { Analytics } from "@vercel/analytics/next";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: '--font-sans',
  weight: ['300', '400', '500', '600', '700'],
  display: 'swap',  // Prevents invisible text during font load (FOIT)
});

const dmMono = DM_Mono({
  subsets: ["latin"],
  variable: '--font-mono',
  weight: ['300', '400', '500'],
  style: ['normal', 'italic'],
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL('https://walldev.my.id'),
  title: {
    default: 'Ichwal — Full Stack Developer & DevOps Engineer | Portfolio',
    template: 'Ichwal | %s',
  },
  description: 'Portfolio resmi Ichwal — Full Stack Developer dan DevOps Engineer dari Makassar, Indonesia. Spesialis Laravel, React, Next.js, Docker, CI/CD, dan cloud infrastructure.',
  keywords: [
    // Nama / Branding
    'Ichwal',
    'Ichwal Mr',
    'IchwalM',
    'Ichwal Developer',
    'Ichwal Portfolio',
    'walldev',
    'walldev.my.id',
    // Profesi
    'Full Stack Developer',
    'DevOps Engineer',
    'Cloud Engineer',
    'Server Administrator',
    'Backend Developer',
    'Frontend Developer',
    // Teknologi
    'React',
    'Next.js',
    'TypeScript',
    'Laravel',
    'PHP',
    'Node.js',
    'MySQL',
    // Lokasi
    'Developer Makassar',
    'Web Developer Indonesia',
    'Freelance Developer Indonesia',
    'Tailwind CSS', 'Inertia.js', 'REST API Specialist', 'Git/GitHub',
    'Docker Container', 'CI/CD Pipeline', 'Linux Administrator', 'Cloudflare Specialist', 'Nginx Tuning',
    'IoT Engineer', 'Embedded Systems Developer', 'Computer Vision Project', 'ESP32 Developer',
    
    'Jasa Website Makassar', 'IT Consultant Makassar', 'Software Engineer Makassar', 'Freelance Web Developer'
  ],
  authors: [{ name: 'Ichwal', url: 'https://walldev.my.id' }],
  creator: 'Ichwal',
  publisher: 'Ichwal',
  openGraph: {
    type: 'website',
    locale: 'id_ID',
    url: 'https://walldev.my.id',
    siteName: 'Ichwal Portfolio',
    title: 'Ichwal — Full Stack Developer & DevOps Engineer',
    description: 'Portfolio resmi Ichwal — Full Stack Developer dan DevOps Engineer dari Makassar, Indonesia.',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Ichwal — Full Stack Developer Portfolio',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Ichwal — Full Stack Developer & DevOps Engineer',
    description: 'Portfolio resmi Ichwal — Full Stack Developer dan DevOps Engineer dari Makassar, Indonesia.',
    images: ['/og-image.jpg'],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  icons: {
    icon: [
      { url: '/favicon.ico' },
      { url: '/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
      { url: '/favicon-16x16.png', sizes: '16x16', type: 'image/png' },
      { url: '/aset/svg/logo_ic_badge.svg', type: 'image/svg+xml' },
    ],
    shortcut: '/favicon.ico',
    apple: [
      { url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
    ],
  },
  alternates: {
    canonical: 'https://walldev.my.id',
  },
  verification: {
    google: 'CHFWmZ9vyCp7HG0tkU376u2jk5hHZWCA1iQ7NRZGGtI',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${spaceGrotesk.variable} ${dmMono.variable}`}>
      <body className="antialiased">
        <ThemeProvider>
          <SmoothScrollProvider>
            <WebVitalsReporter />
            <InitialLoader />
            <Header />
            <PageTransition>
              <main className="min-h-screen">
                {children}
              </main>
            </PageTransition>
            <Footer />
            <Analytics />
          </SmoothScrollProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}

import type { Metadata, Viewport } from 'next';
import { headers } from 'next/headers';
import './globals.css';
import { WalletProvider } from '@/lib/vara/walletContext';
import { Navbar } from '@/components/Navbar';

const APP_TITLE = 'AETHER BLADE — Cyberpunk Elemental Action-Platformer on Vara';
const APP_DESC =
  'Choose your affinity, slash through four neon zones, and carve your name into the on-chain leaderboard on Vara Network.';

async function resolveSiteOrigin(): Promise<string> {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, '');
  if (configured) return configured;

  try {
    const h = await headers();
    const rawHost = (h.get('x-forwarded-host') || h.get('host') || '').split(',')[0]?.trim();
    if (rawHost) {
      const forwardedProto = h.get('x-forwarded-proto')?.split(',')[0]?.trim();
      const proto =
        forwardedProto ||
        (rawHost.startsWith('localhost') || rawHost.startsWith('127.0.0.1') ? 'http' : 'https');
      return `${proto}://${rawHost}`;
    }
  } catch {
    // Fallback when headers() is unavailable outside request context
  }

  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  }
  if (process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL}`;
  }
  return 'http://localhost:3000';
}

export const viewport: Viewport = {
  themeColor: '#0E0C2B',
  colorScheme: 'dark',
};

export async function generateMetadata(): Promise<Metadata> {
  const origin = await resolveSiteOrigin();
  const ogImageUrl = `${origin}/opengraph.png`;

  return {
    metadataBase: new URL(origin),
    title: {
      default: APP_TITLE,
      template: '%s | AETHER BLADE',
    },
    description: APP_DESC,
    applicationName: 'AETHER BLADE',
    keywords: [
      'Aether Blade',
      'Vara Network',
      'Cyberpunk Platformer',
      'Web3 Game',
      'Phaser',
      'On-Chain Leaderboard',
    ],
    alternates: {
      canonical: '/',
    },
    openGraph: {
      title: APP_TITLE,
      description: APP_DESC,
      url: origin,
      siteName: 'AETHER BLADE',
      locale: 'en_US',
      type: 'website',
      images: [
        {
          url: ogImageUrl,
          secureUrl: ogImageUrl.startsWith('https://') ? ogImageUrl : undefined,
          width: 512,
          height: 512,
          type: 'image/png',
          alt: APP_TITLE,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: APP_TITLE,
      description: APP_DESC,
      images: [ogImageUrl],
    },
    robots: {
      index: true,
      follow: true,
    },
  };
}

export default function RootLayout({
  children,
  modal,
}: Readonly<{
  children: React.ReactNode;
  modal: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link
          href="https://fonts.googleapis.com/css2?family=Silkscreen:wght@400;700&family=Space+Grotesk:wght@400;500;600&family=Space+Mono:wght@700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="cyber-grid-bg min-h-screen text-[#F2F0FF] antialiased selection:bg-[#3DE8E0] selection:text-[#0E0C2B]">
        <WalletProvider>
          <Navbar />
          <main>{children}</main>
          {modal}
        </WalletProvider>
      </body>
    </html>
  );
}

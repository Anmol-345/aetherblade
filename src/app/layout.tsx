import type { Metadata } from 'next';
import './globals.css';
import { WalletProvider } from '@/lib/vara/walletContext';
import { Navbar } from '@/components/Navbar';

export const metadata: Metadata = {
  title: 'AETHER BLADE — Cyberpunk Elemental Action-Platformer on Vara',
  description:
    'Endless cyberpunk elemental sword & kick-combo action-platformer with on-chain run logging and leaderboards on Vara Network.',
};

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

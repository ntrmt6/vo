import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Khata - Voice-Controlled Digital Ledger',
  description: 'A modern, voice-controlled digital ledger for shop management',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body className="font-roboto antialiased">
        {children}
      </body>
    </html>
  );
}

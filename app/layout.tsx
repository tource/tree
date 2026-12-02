import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Christmas, Written in Light',
  description: 'An interactive pixel Christmas scene drawn in code.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="ko"><body>{children}</body></html>;
}

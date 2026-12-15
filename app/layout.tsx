import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Nossa História — uma aventura a dois',
  description: 'Um pequeno jogo sobre uma história de amor muito grande.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="pt-BR"><body>{children}</body></html>;
}

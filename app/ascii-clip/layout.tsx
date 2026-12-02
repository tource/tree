import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'ASCII Motion Study | 0–8 Seconds',
  description: '영상의 처음 8초를 컬러 ASCII 문자로 변환하는 인터랙티브 페이지.',
};

export default function AsciiClipLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}

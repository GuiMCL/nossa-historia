import { NextResponse } from 'next/server';
import { readFile } from 'node:fs/promises';
import path from 'node:path';

// Entrega o jogo em sua rota limpa; asset paths continuam dentro de /sinuca.
export async function GET() {
  const html = await readFile(path.join(process.cwd(), 'public', 'sinuca', 'index.html'), 'utf8');
  return new NextResponse(html, {
    headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' },
  });
}

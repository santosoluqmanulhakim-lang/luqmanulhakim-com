import { readFileSync } from 'node:fs';
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

// Tanggal terbit atau revisi berita untuk <lastmod> di sitemap.
function tanggalBerita(url) {
  const slug = url.match(/\/berita\/([^/]+)\/$/)?.[1];
  if (!slug) return;
  try {
    const depan = readFileSync(new URL(`./src/content/berita/${slug}.md`, import.meta.url), 'utf8').split(/^---\s*$/m)[1];
    return (depan.match(/^updatedAt:\s*(\d{4}-\d{2}-\d{2})/m) ?? depan.match(/^publishedAt:\s*(\d{4}-\d{2}-\d{2})/m))?.[1];
  } catch {
    // Nama berkas berbeda dari alamatnya: lewati saja.
  }
}

export default defineConfig({
  site: 'https://luqmanulhakim.com',
  integrations: [
    sitemap({
      filter: (page) => !page.endsWith('/reseller/'), // alamat lama, dialihkan ke /mitra/
      serialize(item) {
        const tanggal = tanggalBerita(item.url);
        return tanggal ? { ...item, lastmod: tanggal } : item;
      },
    }),
  ],
  vite: {
    plugins: [tailwindcss()],
  },
});

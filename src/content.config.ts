import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const berita = defineCollection({
  loader: glob({ base: './src/content/berita', pattern: '**/*.md' }),
  schema: z.object({
    title: z.string().min(1),
    publishedAt: z.coerce.date(),
    summary: z.string().min(1).max(220),
    category: z.string().min(1).default('Info'),
    image: z.string().optional(),
    imageAlt: z.string().optional(),
    // Opsional: tanggal revisi isi, dan topik kotak ajakan (kosong = ditebak otomatis).
    updatedAt: z.coerce.date().optional(),
    topik: z.enum(['kurikulum', 'ujian', 'ramadhan', 'umum']).optional(),
    draft: z.boolean().default(false),
  }),
});

export const collections = { berita };

import * as fs from 'fs';
import * as path from 'path';
import { FaqService } from './faq.service';
import type { PrismaService } from '../../core/prisma/prisma.service';
import { runWithRequestId } from '../../core/observability/request-context';

describe('FaqService', () => {
  // The questions the dev seed (and production) carries, read from the seed
  const seed = fs.readFileSync(
    path.join(__dirname, '../../core/demo-data/dev-seed.ts'),
    'utf8',
  );
  const block = seed.slice(
    seed.indexOf('const faqs = ['),
    seed.indexOf('];', seed.indexOf('const faqs = [')),
  );
  const texts = [...block.matchAll(/(?:question|answer):\s*'([^']+)'/g)].map(
    (m) => m[1],
  );
  const saved = [
    { id: 'a', question: texts[0], answer: texts[1], sortOrder: 1 },
    {
      id: 'b',
      question: 'سؤال جديد أضافه المشرف؟',
      answer: 'جواب.',
      sortOrder: 2,
    },
  ];
  const prisma = {
    fAQ: { findMany: jest.fn().mockResolvedValue(saved) },
  } as unknown as PrismaService;
  const service = new FaqService(prisma);

  it('reads the seed (10 texts: 5 questions and answers)', () => {
    expect(texts).toHaveLength(10);
  });

  it('keeps the saved Arabic for Arabic and older apps', async () => {
    await expect(service.findAll()).resolves.toEqual(saved);
  });

  it('gives English apps every seeded question and answer in English', async () => {
    const all = texts.map((t, i) => ({
      id: String(i),
      question: t,
      answer: t,
      sortOrder: i,
    }));
    (prisma.fAQ.findMany as jest.Mock).mockResolvedValueOnce(all);
    const result = await runWithRequestId('r', () => service.findAll(), {
      language: 'en',
    });
    for (const faq of result)
      expect(faq.question).not.toMatch(/[\u0600-\u06FF]/);
  });

  it('leaves a text with no English as saved', async () => {
    const result = await runWithRequestId('r', () => service.findAll(), {
      language: 'en',
    });
    expect(result[0].question).toBe('What is the Buyootna app?');
    expect(result[1].question).toBe('سؤال جديد أضافه المشرف؟');
  });
});

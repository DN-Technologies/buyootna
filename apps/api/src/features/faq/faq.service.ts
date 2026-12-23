import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../core/prisma/prisma.service';
import { apiText } from '../../core/i18n/api-text';
import { currentRequestLanguage } from '../../core/observability/request-context';

@Injectable()
export class FaqService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * The active questions in display order. English apps get the English of
   * each question and answer (src/i18n faq.json, matched on the saved
   * Arabic); a text with no English yet stays as saved.
   */
  async findAll() {
    const faqs = await this.prisma.fAQ.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: 'asc' },
    });
    if (currentRequestLanguage() !== 'en') return faqs;
    const text = apiText();
    return faqs.map((faq) => ({
      ...faq,
      question: text.toEnglish(faq.question),
      answer: text.toEnglish(faq.answer),
    }));
  }
}

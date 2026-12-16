import { describe, expect, it } from 'vitest';
import { contactSubmissionSchema, newsletterSubmissionSchema } from './contact-submission';
const input = { email: 'person@example.com', message: 'Hello', newsletter: false, language: 'en', trap: '' };
describe('minimal contact form', () => {
  it('accepts email-only newsletter interest without a message or radio choice', () => {
    const newsletter = { purpose: 'newsletter', email: 'person@example.com', language: 'de' };
    expect(newsletterSubmissionSchema.safeParse(newsletter).success).toBe(true);
    expect(newsletterSubmissionSchema.safeParse({ ...newsletter, email: 'bad' }).success).toBe(false);
    expect(newsletterSubmissionSchema.safeParse({ ...newsletter, purpose: 'contact' }).success).toBe(false);
  });
  it('records newsletter interest only when explicitly chosen', () => {
    expect(contactSubmissionSchema.parse(input).newsletter).toBe(false);
    expect(contactSubmissionSchema.parse({ ...input, newsletter: true }).newsletter).toBe(true);
    expect(contactSubmissionSchema.safeParse({ ...input, newsletter: 'true' }).success).toBe(false);
  });
  it('requires a valid email and a bounded nonempty message', () => {
    for (const change of [{ email: 'bad' }, { email: 'a'.repeat(260) + '@example.com' }, { message: ' ' }, { message: 'a'.repeat(2001) }]) {
      expect(contactSubmissionSchema.safeParse({ ...input, ...change }).success).toBe(false);
    }
  });
});

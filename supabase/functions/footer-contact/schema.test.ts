import { ContactBody } from './schema.ts';
Deno.test('email-only newsletter input needs a valid email and explicit purpose', () => {
  const newsletter = { purpose: 'newsletter', email: 'person@example.com', language: 'de' };
  if (!ContactBody.safeParse(newsletter).success) throw new Error('Email-only input rejected');
  if (ContactBody.safeParse({ ...newsletter, email: 'bad' }).success) throw new Error('Invalid email accepted');
  if (ContactBody.safeParse({ ...newsletter, purpose: 'contact' }).success) throw new Error('Invalid purpose accepted');
});
Deno.test('contact requires valid bounded fields and explicit boolean consent', () => {
  const input = { email: 'person@example.com', message: 'Hello', newsletter: false, language: 'de' };
  if (!ContactBody.safeParse(input).success) throw new Error('Valid contact rejected');
  for (const change of [{ email: 'bad' }, { message: ' ' }, { message: 'a'.repeat(2001) }, { newsletter: 'true' }, { language: 'fr' }]) {
    if (ContactBody.safeParse({ ...input, ...change }).success) throw new Error('Invalid contact accepted');
  }
});

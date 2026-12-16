import { ContactBody } from './schema.ts';
Deno.test('contact requires valid bounded fields and explicit boolean consent', () => {
  const input = { email: 'person@example.com', message: 'Hello', newsletter: false, language: 'de' };
  if (!ContactBody.safeParse(input).success) throw new Error('Valid contact rejected');
  for (const change of [{ email: 'bad' }, { message: ' ' }, { message: 'a'.repeat(2001) }, { newsletter: 'true' }, { language: 'fr' }]) {
    if (ContactBody.safeParse({ ...input, ...change }).success) throw new Error('Invalid contact accepted');
  }
});

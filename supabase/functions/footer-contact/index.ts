import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { notifyOwner } from 'npm:@lovable.dev/email-js@0.12.0';
import { hmac } from '../_shared/contact-crypto.ts';
import { ContactBody } from './schema.ts';

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ status: 'invalid' }, 405);
  try {
    const raw = await req.text();
    if (raw.length > 12000) return json({ status: 'invalid' }, 413);
    const parsed = ContactBody.safeParse(JSON.parse(raw));
    if (!parsed.success) return json({ status: 'invalid' }, 400);
    // Honeypot submissions are discarded, never stored or emailed.
    if (parsed.data.trap) return json({ status: 'ok' });
    const ip = (req.headers.get('x-forwarded-for') ?? req.headers.get('cf-connecting-ip') ?? '').split(',')[0].trim();
    if (!ip || ip.length > 100) return json({ status: 'invalid' }, 400);
    const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const { email, language } = parsed.data;
    const newsletterOnly = 'purpose' in parsed.data;
    const message = newsletterOnly ? 'Newsletter interest' : parsed.data.message;
    const newsletter = newsletterOnly ? true : parsed.data.newsletter;
    const { data: id, error } = await db.rpc('submit_contact', { p_email: email, p_message: message, p_newsletter: newsletter, p_language: language, p_ip_hash: await hmac('footer-contact-ip', ip) });
    if (error) return json({ status: error.message.includes('contact_rate_limited') ? 'limited' : 'error' }, error.message.includes('contact_rate_limited') ? 429 : 500);
    const result = await notifyOwner({ subject: newsletterOnly ? 'freemind: Newsletter-Interesse' : 'freemind: neue Kontaktanfrage', text: `E-Mail: ${email}\nNewsletter-Interesse: ${newsletter ? 'Ja' : 'Nein'}\n\n${message}`, replyTo: email }, { apiKey: Deno.env.get('LOVABLE_API_KEY'), idempotencyKey: `footer-contact-${id}` });
    // This project has no email-log tool; retain only the notification result for verification.
    console.log('owner notification', JSON.stringify(result));
    return json({ status: 'ok' });
  } catch (err) {
    if (err instanceof SyntaxError) return json({ status: 'invalid' }, 400);
    console.error('footer-contact failed');
    return json({ status: 'error' }, 500);
  }
});

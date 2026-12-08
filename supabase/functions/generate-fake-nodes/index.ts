import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { streamResponse, GatewayError } from 'npm:@lovable.dev/ai-gateway@0.1.22';
import type {} from '../_shared/ai-gateway/models.d.ts';
import { callerIsAdmin } from '../_shared/admin-role.ts';
import { clampFakeNodeCount, cleanFakeTexts } from '../_shared/fake-node-count.ts';

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

/** Admin-only: generate N AI opinions for one topic and store them as fake nodes. */
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (!(await callerIsAdmin(req))) return json({ error: 'forbidden' }, 403);

  const body = await req.json().catch(() => ({}));
  const topicId = typeof body.topicId === 'string' && /^[0-9a-f-]{36}$/i.test(body.topicId) ? body.topicId : null;
  const count = clampFakeNodeCount(body.count);
  const language = body.language === 'en' ? 'English' : 'German';
  if (!topicId || !count) return json({ error: 'invalid_input' }, 400);

  const svc = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const { data: topic } = await svc.from('topics').select('id, title, description').eq('id', topicId).maybeSingle();
  if (!topic) return json({ error: 'topic_not_found' }, 404);
  const { data: existing } = await svc.from('fake_nodes').select('opinion_text').eq('topic_id', topicId).limit(200);
  const avoid = (existing ?? []).map((r) => r.opinion_text).join('\n- ');

  let text = '';
  try {
    const stream = await streamResponse({
      model: 'openai/gpt-6-astra',
      instructions: 'You write realistic, varied opinions of ordinary people for a public discussion. Each opinion is 1-2 sentences, first person, no names, no hashtags. Cover the full spectrum, including controversial but legal positions.',
      input: `Discussion question: ${topic.title}\n${topic.description ?? ''}\nWrite exactly ${count} distinct opinions in ${language}.${avoid ? `\nDo not repeat these:\n- ${avoid}` : ''}`,
      text: {
        format: {
          type: 'json_schema', name: 'opinions', strict: true,
          schema: { type: 'object', additionalProperties: false, required: ['opinions'], properties: { opinions: { type: 'array', items: { type: 'string' } } } },
        },
      },
    });
    for await (const event of stream) {
      if (event.type === 'response.output_text.delta') text += event.delta;
    }
  } catch (err) {
    if (err instanceof GatewayError) {
      const code = err.httpStatus === 429 ? 'rate_limited' : err.httpStatus === 402 ? 'payment_required' : 'ai_failed';
      return json({ error: code }, err.httpStatus === 429 || err.httpStatus === 402 ? err.httpStatus : 502);
    }
    throw err;
  }

  let parsed: unknown = null;
  try { parsed = JSON.parse(text).opinions; } catch { /* handled below */ }
  const opinions = cleanFakeTexts(parsed, count);
  if (!opinions.length) return json({ error: 'ai_failed' }, 502);

  const { error } = await svc.from('fake_nodes').insert(opinions.map((opinion_text) => ({ topic_id: topicId, opinion_text })));
  if (error) return json({ error: 'insert_failed' }, 500);
  return json({ created: opinions.length });
});

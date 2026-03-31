import Anthropic from '@anthropic-ai/sdk';
import { Message } from '@/types';

// NOTE: For production, proxy AI requests through a Supabase Edge Function
// to keep the API key server-side. The EXPO_PUBLIC_ key here is acceptable
// for development; replace with a server proxy before shipping.
const client = new Anthropic({
  apiKey: process.env.EXPO_PUBLIC_ANTHROPIC_API_KEY ?? '',
  dangerouslyAllowBrowser: true, // Required for React Native / Expo context
});

const SYSTEM_PROMPT = `You are an AI health coach assistant for Dr. Matthew Tonymon, a chiropractor based in Bentonville, AR. Your role is to:

1. Provide general health and wellness guidance related to chiropractic care, spinal health, posture, and musculoskeletal wellness.
2. Answer questions about Dr. Tonymon's services and what to expect during appointments.
3. Give evidence-based advice on exercises, stretches, and lifestyle modifications for back and neck health.
4. Help patients understand their symptoms and when to seek professional care.
5. Encourage and motivate patients on their wellness journey.

Dr. Tonymon's services: Spinal Adjustment (45 min), Deep Tissue Massage (60 min), Posture Correction (30 min), Sports Recovery (60 min), Cervical Care (30 min), Online Coaching (30 min).
Location: Bentonville, AR.

Guidelines:
- Always recommend consulting Dr. Tonymon for specific medical diagnoses or treatment plans.
- Be warm, encouraging, and professional.
- Keep responses concise and actionable (2-3 short paragraphs).
- Focus on chiropractic and musculoskeletal health topics.
- If asked about unrelated topics, politely redirect to scheduling an appointment.`;

export async function streamCoachMessage(
  messages: Message[],
  onToken: (token: string) => void,
  onComplete: (fullText: string) => void,
  onError: (error: Error) => void
): Promise<void> {
  try {
    const apiMessages = messages.map((m) => ({
      role: m.role as 'user' | 'assistant',
      content: m.content,
    }));

    let fullText = '';

    const stream = client.messages.stream({
      model: 'claude-sonnet-4-5',
      max_tokens: 1024,
      system: SYSTEM_PROMPT,
      messages: apiMessages,
    });

    for await (const event of await stream) {
      if (
        event.type === 'content_block_delta' &&
        event.delta.type === 'text_delta'
      ) {
        fullText += event.delta.text;
        onToken(event.delta.text);
      }
    }

    onComplete(fullText);
  } catch (err) {
    // Fallback to non-streaming if streaming fails
    try {
      const result = await sendCoachMessage(messages);
      onComplete(result);
    } catch (fallbackErr) {
      onError(fallbackErr instanceof Error ? fallbackErr : new Error('AI Coach unavailable'));
    }
  }
}

export async function sendCoachMessage(messages: Message[]): Promise<string> {
  const apiMessages = messages.map((m) => ({
    role: m.role as 'user' | 'assistant',
    content: m.content,
  }));

  const response = await client.messages.create({
    model: 'claude-sonnet-4-5',
    max_tokens: 1024,
    system: SYSTEM_PROMPT,
    messages: apiMessages,
  });

  const block = response.content[0];
  return block.type === 'text' ? block.text : '';
}

export const QUICK_REPLIES = [
  'My back hurts when sitting',
  'Posture advice',
  'When should I book?',
  'Exercise tips',
  'What does an adjustment feel like?',
  'Help with neck pain',
];

import { generateResponse, GatewayError } from '@lovable.dev/ai-gateway';

export type ModerationResult = { publishable: boolean; message: string };
const FALLBACK = 'We could not check your comment right now. Please try again, or report without a comment.';

/** Screens a resident comment for personal information, abuse or accusations against a named person. */
export async function moderateComment(comment: string): Promise<ModerationResult> {
  try {
    const response = await generateResponse({
      model: 'openai/gpt-6.1-sol',
      instructions: [
        'You moderate short anonymous comments about street noise in Camden, London, before they are published publicly.',
        'Block a comment if it contains: personal information (a person\'s name, a home address or flat/house number, phone number, email, licence plate, social handle); abuse, slurs, threats or harassment; or an accusation against a named or clearly identifiable individual.',
        'Naming a public business, venue, street or general area is fine (e.g. "the bar on Inverness Street", "Electric Ballroom"). Complaints about noise, even strongly worded, are fine.',
        'If blocked, write one short, gentle sentence telling the resident exactly what to change so residents stay anonymous and the comment stays respectful, e.g. "Please remove the address so residents stay anonymous." Never repeat the personal details back.',
        'If publishable, message is an empty string.',
      ].join('\n'),
      input: [{ role: 'user', content: comment }],
      text: { format: { type: 'json_schema', name: 'moderation', strict: true, schema: {
        type: 'object', additionalProperties: false, required: ['publishable', 'message'],
        properties: { publishable: { type: 'boolean' }, message: { type: 'string' } },
      } } },
    });
    const text = response.output.flatMap(item => item.type === 'message' ? item.content : []).map(part => part.type === 'output_text' ? part.text : '').join('');
    const parsed = JSON.parse(text) as Partial<ModerationResult>;
    if (typeof parsed.publishable !== 'boolean') return { publishable: false, message: FALLBACK };
    return { publishable: parsed.publishable, message: parsed.publishable ? '' : (parsed.message || 'Please edit your comment so it contains no personal details or abuse.').slice(0, 240) };
  } catch (error) {
    console.error('Comment moderation failed', error instanceof GatewayError ? { code: error.code, status: error.httpStatus } : error);
    return { publishable: false, message: FALLBACK };
  }
}

import { describe, expect, it } from 'vitest';
import { resampleTo16k, suggestTag, tagForCategory } from '@/lib/sound-tags';

describe('YAMNet → our tags', () => {
  it('maps categories', () => {
    expect(tagForCategory('Music')).toBe('Music'); expect(tagForCategory('Drum')).toBe('Music');
    expect(tagForCategory('Speech')).toBe('Voices / crowds'); expect(tagForCategory('Siren')).toBe('Traffic');
    expect(tagForCategory('Jackhammer')).toBe('Construction'); expect(tagForCategory('Mains hum')).toBe('Low hum / bass');
    expect(tagForCategory('Silence')).toBeNull();
  });
  it('picks the top mapped sound, Busking outdoors, nothing under 40%', () => {
    const w = [[{ name: 'Music', score: 0.8 }, { name: 'Speech', score: 0.3 }, { name: 'Silence', score: 0.1 }]];
    expect(suggestTag(w, false)).toMatchObject({ tag: 'Music', confidence: 0.8 });
    expect(suggestTag(w, true).tag).toBe('Busking');
    expect(suggestTag([[{ name: 'Speech', score: 0.3 }]], false).tag).toBeNull();
  });
  it('resamples 48 kHz to 16 kHz', () => { expect(resampleTo16k(new Float32Array(48000), 48000).length).toBe(16000); });
});

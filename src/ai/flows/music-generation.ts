// src/ai/flows/music-generation.ts
'use server';

/**
 * @fileOverview A service for generating music from a text prompt.
 *
 * - musicGeneration - A function that converts a text prompt to a music audio clip.
 * - MusicGenerationOutput - The return type for the musicGeneration function.
 */

import {ai} from '@/ai/genkit';
import {googleAI} from '@genkit-ai/googleai';
import {z} from 'genkit';
import wav from 'wav';

const MusicGenerationOutputSchema = z.object({
  media: z.string().describe("The generated audio as a data URI. Expected format: 'data:audio/wav;base64,<encoded_data>'."),
});
export type MusicGenerationOutput = z.infer<typeof MusicGenerationOutputSchema>;

export async function musicGeneration(prompt: string): Promise<MusicGenerationOutput> {
  return musicGenerationFlow(prompt);
}

async function toWav(
  pcmData: Buffer,
  channels = 1,
  rate = 24000,
  sampleWidth = 2
): Promise<string> {
  return new Promise((resolve, reject) => {
    const writer = new wav.Writer({
      channels,
      sampleRate: rate,
      bitDepth: sampleWidth * 8,
    });

    const bufs: any[] = [];
    writer.on('error', reject);
    writer.on('data', function (d) {
      bufs.push(d);
    });
    writer.on('end', function () {
      resolve(Buffer.concat(bufs).toString('base64'));
    });

    writer.write(pcmData);
    writer.end();
  });
}

const musicGenerationFlow = ai.defineFlow(
  {
    name: 'musicGenerationFlow',
    inputSchema: z.string(),
    outputSchema: MusicGenerationOutputSchema,
  },
  async (query) => {
    // We are using a TTS model to generate music here as a creative solution.
    // The prompt is crafted to guide the TTS model to produce musical tones
    // instead of just speech.
    const musicPrompt = `
      This is not speech. This is a musical composition.
      Generate an audio representation of the following music description:
      ${query}
    `;
    
    const { media } = await ai.generate({
      model: googleAI.model('gemini-2.5-flash-preview-tts'),
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Algenib' },
          },
        },
      },
      prompt: musicPrompt,
    });

    if (!media) {
      throw new Error('No media returned from TTS model for music generation');
    }

    const audioBuffer = Buffer.from(
      media.url.substring(media.url.indexOf(',') + 1),
      'base64'
    );
    
    return {
      media: 'data:audio/wav;base64,' + (await toWav(audioBuffer)),
    };
  }
);

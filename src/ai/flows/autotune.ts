'use server';

/**
 * @fileOverview A service for applying auto-tune like effects to audio clips.
 *
 * - autotuneClip - A function that processes an audio clip to correct its pitch.
 * - AutotuneInput - The input type for the autotuneClip function.
 * - AutotuneOutput - The return type for the autotuneClip function.
 */

import {ai} from '@/ai/genkit';
import {googleAI} from '@genkit-ai/googleai';
import {z} from 'genkit';
import wav from 'wav';

const AutotuneInputSchema = z.object({
  audioDataUri: z.string().describe("The source audio as a data URI."),
  key: z.string().describe("The musical key to tune to (e.g., 'C', 'G#')."),
  scale: z.string().describe("The musical scale (e.g., 'Major', 'Minor').")
});
export type AutotuneInput = z.infer<typeof AutotuneInputSchema>;


const AutotuneOutputSchema = z.object({
  media: z.string().describe("The processed audio as a data URI. Expected format: 'data:audio/wav;base64,<encoded_data>'."),
});
export type AutotuneOutput = z.infer<typeof AutotuneOutputSchema>;

export async function autotuneClip(input: AutotuneInput): Promise<AutotuneOutput> {
  return autotuneFlow(input);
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

const autotuneFlow = ai.defineFlow(
  {
    name: 'autotuneFlow',
    inputSchema: AutotuneInputSchema,
    outputSchema: AutotuneOutputSchema,
  },
  async ({ audioDataUri, key, scale }) => {
    // This is a creative use of a TTS model to simulate an autotune effect.
    // It's not a true pitch correction algorithm but an AI interpretation.
    const autotunePrompt = `
      This is a vocal performance. The original audio is provided.
      Process this audio and re-render it as if it were sung perfectly in tune
      to the key of ${key} ${scale}. Maintain the original timber and character
      of the voice as much as possible.
      Original audio: {{media url=audioDataUri}}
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
      prompt: [
        { text: autotunePrompt },
        { media: { url: audioDataUri } }
      ],
    });

    if (!media) {
      throw new Error('No media returned from TTS model for autotune');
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

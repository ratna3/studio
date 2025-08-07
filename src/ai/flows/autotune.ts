
'use server';

/**
 * @fileOverview A service for applying auto-tune like effects to audio clips.
 *
 * - autotuneClip - A function that processes an audio clip to correct its pitch.
 * - AutotuneInput - The input type for the autotuneClip function.
 * - AutotuneOutput - The return type for the autotuneClip function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';
import { checkAndIncrementUsage } from '@/lib/firebase';

const AutotuneInputSchema = z.object({
  audioDataUri: z.string().describe("The source audio as a data URI that must include a MIME type. Expected format: 'data:<mimetype>;base64,<encoded_data>'."),
  key: z.string().describe("The musical key to tune to (e.g., 'C', 'G#')."),
  scale: z.string().describe("The musical scale (e.g., 'Major', 'Minor')."),
  userId: z.string().optional().describe('The ID of the user making the request.'),
});
export type AutotuneInput = z.infer<typeof AutotuneInputSchema>;


const AutotuneOutputSchema = z.object({
  media: z.string().describe("The processed audio as a data URI. Expected format: 'data:audio/wav;base64,<encoded_data>'."),
});
export type AutotuneOutput = z.infer<typeof AutotuneOutputSchema>;

export async function autotuneClip(input: AutotuneInput): Promise<AutotuneOutput> {
  return autotuneFlow(input);
}


const autotuneFlow = ai.defineFlow(
  {
    name: 'autotuneFlow',
    inputSchema: AutotuneInputSchema,
    outputSchema: AutotuneOutputSchema,
  },
  async ({ audioDataUri, key, scale, userId }) => {
    if (!userId) {
      throw new Error('User ID is required.');
    }
    const usageCheck = await checkAndIncrementUsage(userId, 'musicDon');
    if (!usageCheck.success) {
      throw new Error(usageCheck.message);
    }
    
    // This is a creative use of a an image model to process audio.
    const autotunePrompt = `
      This is a vocal performance audio clip.
      Process this audio to correct the pitch and timing according to the key of ${key} ${scale}.
      Apply a moderate autotune effect, preserving the vocal character but ensuring it is perfectly in tune.
      Output the processed audio.
    `;
    
    const {media} = await ai.generate({
        model: 'googleai/gemini-2.0-flash-preview-image-generation',
        prompt: [
            {text: autotunePrompt},
            {media: {url: audioDataUri}}
        ],
        config: {
            responseModalities: ['TEXT', 'IMAGE', 'AUDIO'], // Ensure AUDIO modality is requested
        },
    });

    if (!media?.url) {
      throw new Error('No media returned from the model for autotune');
    }
    
    // The model might not return the correct MIME type, so we force it to audio/wav for consistency
    const base64Data = media.url.substring(media.url.indexOf(',') + 1);
    const correctedDataUri = 'data:audio/wav;base64,' + base64Data;

    return {
      media: correctedDataUri,
    };
  }
);

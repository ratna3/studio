'use server';

/**
 * @fileOverview An AI service for smart image selections like cropping and object removal.
 *
 * - smartSelection - A function that performs an intelligent selection action on an image.
 * - SmartSelectionInput - The input type for the smartSelection function.
 * - SmartSelectionOutput - The return type for the smartSelection function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

export const SmartSelectionInputSchema = z.object({
  prompt: z.string().describe('The action to perform on the image (e.g., "crop", "select subject").'),
  photoDataUri: z.string().describe(
    "The source photo as a data URI that must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."
  ),
});
export type SmartSelectionInput = z.infer<typeof SmartSelectionInputSchema>;

export const SmartSelectionOutputSchema = z.object({
  media: z.string().describe("The edited image as a data URI. Expected format: 'data:image/png;base64,<encoded_data>'."),
});
export type SmartSelectionOutput = z.infer<typeof SmartSelectionOutputSchema>;


export async function smartSelection(input: SmartSelectionInput): Promise<SmartSelectionOutput> {
  return smartSelectionFlow(input);
}

const smartSelectionFlow = ai.defineFlow(
  {
    name: 'smartSelectionFlow',
    inputSchema: SmartSelectionInputSchema,
    outputSchema: SmartSelectionOutputSchema,
  },
  async ({prompt, photoDataUri}) => {
    const {media} = await ai.generate({
      model: 'googleai/gemini-2.0-flash-preview-image-generation',
      prompt: [
        {text: prompt},
        {media: {url: photoDataUri}}
      ],
      config: {
        responseModalities: ['TEXT', 'IMAGE'],
      },
    });

    if (!media?.url) {
        throw new Error('Smart selection failed to return an image.');
    }

    return { media: media.url };
  }
);

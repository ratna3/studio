
'use server';

/**
 * @fileOverview An AI service for generating images.
 *
 * - imageGeneration - A function that generates an image based on a prompt.
 * - ImageGenerationInput - The input type for the imageGeneration function.
 * - ImageGenerationOutput - The return type for the imageGeneration function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';
import { checkAndIncrementUsage } from '@/lib/firebase';

const ImageGenerationInputSchema = z.object({
  prompt: z.string().describe('The prompt for the image to generate.'),
  photoDataUri: z.string().optional().describe(
    "An optional photo of something, as a data URI that must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'. When provided, the prompt will be used to edit this photo."
  ),
  userId: z.string().optional().describe('The ID of the user making the request.'),
});
export type ImageGenerationInput = z.infer<typeof ImageGenerationInputSchema>;

const ImageGenerationOutputSchema = z.object({
  media: z.string().describe("The generated image as a data URI. Expected format: 'data:image/png;base64,<encoded_data>'."),
});
export type ImageGenerationOutput = z.infer<typeof ImageGenerationOutputSchema>;

export async function imageGeneration(input: ImageGenerationInput): Promise<ImageGenerationOutput> {
  return imageGenerationFlow(input);
}

const imageGenerationFlow = ai.defineFlow(
  {
    name: 'imageGenerationFlow',
    inputSchema: ImageGenerationInputSchema,
    outputSchema: ImageGenerationOutputSchema,
  },
  async ({prompt, photoDataUri, userId}) => {
    if (!userId) {
      throw new Error('User ID is required.');
    }

    const usageCheck = await checkAndIncrementUsage(userId, 'imageDon');
    if (!usageCheck.success) {
      throw new Error(usageCheck.message);
    }

    const generationPrompt = photoDataUri
      ? [{media: {url: photoDataUri}}, {text: prompt}]
      : prompt;

    const {media} = await ai.generate({
      model: 'googleai/gemini-2.0-flash-preview-image-generation',
      prompt: generationPrompt,
      config: {
        responseModalities: ['TEXT', 'IMAGE'],
      },
    });

    if (!media?.url) {
        throw new Error('Image generation failed to return an image.');
    }

    return { media: media.url };
  }
);

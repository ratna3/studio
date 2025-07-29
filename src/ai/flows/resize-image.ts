'use server';

/**
 * @fileOverview An AI service for resizing images.
 *
 * - resizeImage - A function that resizes an image to specified dimensions.
 * - ResizeImageInput - The input type for the resizeImage function.
 * - ResizeImageOutput - The return type for the resizeImage function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const ResizeImageInputSchema = z.object({
  photoDataUri: z.string().describe(
    "The source photo as a data URI that must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."
  ),
  width: z.number().describe('The target width for the image.'),
  height: z.number().describe('The target height for the image.'),
});
export type ResizeImageInput = z.infer<typeof ResizeImageInputSchema>;

const ResizeImageOutputSchema = z.object({
  media: z.string().describe("The resized image as a data URI. Expected format: 'data:image/png;base64,<encoded_data>'."),
});
export type ResizeImageOutput = z.infer<typeof ResizeImageOutputSchema>;

export async function resizeImage(input: ResizeImageInput): Promise<ResizeImageOutput> {
  return resizeImageFlow(input);
}

const resizeImageFlow = ai.defineFlow(
  {
    name: 'resizeImageFlow',
    inputSchema: ResizeImageInputSchema,
    outputSchema: ResizeImageOutputSchema,
  },
  async ({photoDataUri, width, height}) => {
    const prompt = `Resize the image to ${width}x${height} pixels. Maintain aspect ratio and content integrity.`;
    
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
        throw new Error('Image resize failed to return an image.');
    }

    return { media: media.url };
  }
);

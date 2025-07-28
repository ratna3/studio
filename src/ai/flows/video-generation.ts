'use server';

/**
 * @fileOverview An AI service for generating videos from text prompts.
 *
 * - videoGeneration - A function that generates a video based on a text prompt.
 * - VideoGenerationOutput - The return type for the videoGeneration function.
 */

import {ai} from '@/ai/genkit';
import {googleAI} from '@genkit-ai/googleai';
import {z} from 'genkit';

export const VideoGenerationOutputSchema = z.object({
  video: z.string().describe("The generated video as a data URI. Expected format: 'data:video/mp4;base64,<encoded_data>'."),
});
export type VideoGenerationOutput = z.infer<typeof VideoGenerationOutputSchema>;


export async function videoGeneration(prompt: string): Promise<VideoGenerationOutput> {
  return videoGenerationFlow(prompt);
}

const videoGenerationFlow = ai.defineFlow(
  {
    name: 'videoGenerationFlow',
    inputSchema: z.string(),
    outputSchema: VideoGenerationOutputSchema,
  },
  async (prompt) => {
    let { operation } = await ai.generate({
      model: googleAI.model('veo-2.0-generate-001'),
      prompt: prompt,
      config: {
        durationSeconds: 5,
        aspectRatio: '16:9',
      },
    });
  
    if (!operation) {
      throw new Error('Expected the model to return an operation');
    }
  
    // Wait until the operation completes.
    while (!operation.done) {
      operation = await ai.checkOperation(operation);
      // Sleep for 5 seconds before checking again.
      await new Promise((resolve) => setTimeout(resolve, 5000));
    }
  
    if (operation.error) {
      throw new Error('failed to generate video: ' + operation.error.message);
    }
  
    const video = operation.output?.message?.content.find((p) => !!p.media);
    if (!video || !video.media?.url) {
      throw new Error('Failed to find the generated video');
    }
    
    return { video: video.media.url };
  }
);

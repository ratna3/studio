/**
 * @fileOverview Types for the video generation flow.
 */
import {z} from 'genkit';

export const VideoGenerationOutputSchema = z.object({
  video: z.string().describe("The generated video as a data URI. Expected format: 'data:video/mp4;base64,<encoded_data>'."),
});
export type VideoGenerationOutput = z.infer<typeof VideoGenerationOutputSchema>;

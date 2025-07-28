'use server';

/**
 * @fileOverview An AI assistant that finds open-source fonts.
 *
 * - findFont - A function that finds a font and returns its details.
 * - FindFontInput - The input type for the findFont function.
 * - FindFontOutput - The return type for the findFont function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const FindFontInputSchema = z.object({
  query: z.string().describe('The name of the font to search for.'),
});
export type FindFontInput = z.infer<typeof FindFontInputSchema>;

const FindFontOutputSchema = z.object({
  fontFamily: z.string().describe('The font-family name of the found font.'),
  url: z.string().url().describe('The URL to the WOFF2 font file.'),
});
export type FindFontOutput = z.infer<typeof FindFontOutputSchema>;

export async function findFont(input: FindFontInput): Promise<FindFontOutput> {
  return findFontFlow(input);
}

const prompt = ai.definePrompt({
  name: 'fontFinderPrompt',
  input: {schema: FindFontInputSchema},
  output: {schema: FindFontOutputSchema},
  prompt: `You are an expert font finder. Your task is to find a URL for a given font query.
You must find an open-source, publicly available font file, preferably from Google Fonts.
The URL must be a direct link to a WOFF2 file.

For example, if the user asks for "Roboto", you should return a response with the fontFamily "Roboto" and a URL like "https://fonts.gstatic.com/s/roboto/v30/KFOmCnqEu92Fr1Mu4mxK.woff2".

Do not make up URLs. If you cannot find a valid, open-source WOFF2 URL for the font, return an empty response.

Font Query: {{{query}}}
`,
});

const findFontFlow = ai.defineFlow(
  {
    name: 'findFontFlow',
    inputSchema: FindFontInputSchema,
    outputSchema: FindFontOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);

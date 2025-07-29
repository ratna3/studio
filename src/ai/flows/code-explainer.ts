
// src/ai/flows/code-explainer.ts
'use server';

/**
 * @fileOverview A code explanation AI assistant for the IDE.
 *
 * - codeExplanationAssistant - A function that handles the code explanation process.
 * - CodeExplanationInput - The input type for the codeExplanationAssistant function.
 * - CodeExplanationOutput - The return type for the codeExplanationAssistant function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';
import { checkAndIncrementUsage } from '@/lib/firebase';

const CodeExplanationInputSchema = z.object({
  code: z
    .string()
    .describe('The code snippet to be explained.'),
  language: z
    .string()
    .describe('The programming language of the code snippet.'),
  userId: z.string().optional().describe('The ID of the user making the request.'),
});
export type CodeExplanationInput = z.infer<typeof CodeExplanationInputSchema>;

const CodeExplanationOutputSchema = z.object({
  explanation: z
    .string()
    .describe('The explanation of the code snippet in plain language.'),
});
export type CodeExplanationOutput = z.infer<typeof CodeExplanationOutputSchema>;

export async function codeExplanationAssistant(input: CodeExplanationInput): Promise<CodeExplanationOutput> {
  return codeExplanationFlow(input);
}

const prompt = ai.definePrompt({
  name: 'codeExplanationPrompt',
  input: {schema: CodeExplanationInputSchema},
  output: {schema: CodeExplanationOutputSchema},
  prompt: `You are an AI assistant in an IDE that explains code snippets in plain language for developers.

  Explain the following code snippet in plain language. Provide a detailed explanation, including the purpose, functionality, and any relevant context.

  Language: {{{language}}}
  Code: {{{code}}}`,
});

const codeExplanationFlow = ai.defineFlow(
  {
    name: 'codeExplanationFlow',
    inputSchema: CodeExplanationInputSchema,
    outputSchema: CodeExplanationOutputSchema,
  },
  async ({ userId, ...input }) => {
    if (!userId) {
      throw new Error('User ID is required.');
    }
    const usageCheck = await checkAndIncrementUsage(userId, 'aiIde');
    if (!usageCheck.success) {
      throw new Error(usageCheck.message);
    }
    const {output} = await prompt(input);
    return output!;
  }
);

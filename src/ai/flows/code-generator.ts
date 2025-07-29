
// src/ai/flows/code-generator.ts
'use server';

/**
 * @fileOverview An AI assistant for generating code snippets from natural language descriptions.
 *
 * - codeGenerationAssistant - A function that generates code snippets based on user descriptions.
 * - CodeGenerationInput - The input type for the codeGenerationAssistant function.
 * - CodeGenerationOutput - The return type for the codeGenerationAssistant function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';
import { checkAndIncrementUsage } from '@/lib/firebase';

const CodeGenerationInputSchema = z.object({
  description: z
    .string()
    .describe(
      'A natural language description of the code snippet to generate.'
    ),
  language: z.string().describe('The programming language for the code snippet.'),
  userId: z.string().optional().describe('The ID of the user making the request.'),
});
export type CodeGenerationInput = z.infer<typeof CodeGenerationInputSchema>;

const CodeGenerationOutputSchema = z.object({
  code: z.string().describe('The generated code snippet.'),
});
export type CodeGenerationOutput = z.infer<typeof CodeGenerationOutputSchema>;

export async function codeGenerationAssistant(
  input: CodeGenerationInput
): Promise<CodeGenerationOutput> {
  return codeGenerationFlow(input);
}

const prompt = ai.definePrompt({
  name: 'codeGenerationPrompt',
  input: {schema: CodeGenerationInputSchema},
  output: {schema: CodeGenerationOutputSchema},
  prompt: `You are an AI code assistant that generates code snippets based on natural language descriptions.

  Given the following description and programming language, generate the corresponding code snippet.

  Description: {{{description}}}
  Language: {{{language}}}

  Please return only the code snippet. Do not add any other explanations or comments.
  `,
});

const codeGenerationFlow = ai.defineFlow(
  {
    name: 'codeGenerationFlow',
    inputSchema: CodeGenerationInputSchema,
    outputSchema: CodeGenerationOutputSchema,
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

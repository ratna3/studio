'use server';

/**
 * @fileOverview An AI assistant that provides code completion suggestions.
 *
 * - codeCompletionAssistant - A function that provides code completion suggestions based on the current context.
 * - CodeCompletionAssistantInput - The input type for the codeCompletionAssistant function.
 * - CodeCompletionAssistantOutput - The return type for the codeCompletionAssistant function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const CodeCompletionAssistantInputSchema = z.object({
  codeContext: z
    .string()
    .describe('The current code context, including the code snippet and cursor position.'),
  language: z.string().describe('The programming language of the code.'),
});
export type CodeCompletionAssistantInput = z.infer<typeof CodeCompletionAssistantInputSchema>;

const CodeCompletionAssistantOutputSchema = z.object({
  completion: z
    .string()
    .describe('The code completion suggestion provided by the AI assistant.'),
});
export type CodeCompletionAssistantOutput = z.infer<typeof CodeCompletionAssistantOutputSchema>;

export async function codeCompletionAssistant(
  input: CodeCompletionAssistantInput
): Promise<CodeCompletionAssistantOutput> {
  return codeCompletionAssistantFlow(input);
}

const prompt = ai.definePrompt({
  name: 'codeCompletionAssistantPrompt',
  input: {schema: CodeCompletionAssistantInputSchema},
  output: {schema: CodeCompletionAssistantOutputSchema},
  prompt: `You are an AI code completion assistant. Based on the current code context and programming language, provide a code completion suggestion.

Language: {{{language}}}
Context:\n{{{codeContext}}}

Completion: `,
});

const codeCompletionAssistantFlow = ai.defineFlow(
  {
    name: 'codeCompletionAssistantFlow',
    inputSchema: CodeCompletionAssistantInputSchema,
    outputSchema: CodeCompletionAssistantOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);

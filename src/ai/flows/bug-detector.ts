
'use server';

/**
 * @fileOverview An AI assistant that detects potential bugs and vulnerabilities in code.
 *
 * - bugDetectionAssistant - A function that handles the bug detection process.
 * - BugDetectionAssistantInput - The input type for the bugDetectionAssistant function.
 * - BugDetectionAssistantOutput - The return type for the bugDetectionAssistant function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';
import { checkAndIncrementUsage } from '@/lib/firebase';

const BugDetectionAssistantInputSchema = z.object({
  code: z.string().describe('The code to analyze for bugs and vulnerabilities.'),
  language: z.string().describe('The programming language of the code.'),
  userId: z.string().optional().describe('The ID of the user making the request.'),
});
export type BugDetectionAssistantInput = z.infer<typeof BugDetectionAssistantInputSchema>;

const BugDetectionAssistantOutputSchema = z.object({
  bugs: z.array(
    z.object({
      description: z.string().describe('A description of the bug or vulnerability.'),
      location: z.string().describe('The location of the bug in the code (e.g., line number or function name).'),
      severity: z
        .enum(['high', 'medium', 'low'])
        .describe('The severity of the bug or vulnerability.'),
      suggestion: z.string().describe('A suggestion for how to fix the bug or vulnerability.'),
    })
  ).describe('An array of bugs and vulnerabilities found in the code.'),
});
export type BugDetectionAssistantOutput = z.infer<typeof BugDetectionAssistantOutputSchema>;

export async function bugDetectionAssistant(input: BugDetectionAssistantInput): Promise<BugDetectionAssistantOutput> {
  return bugDetectionAssistantFlow(input);
}

const prompt = ai.definePrompt({
  name: 'bugDetectionAssistantPrompt',
  input: {schema: BugDetectionAssistantInputSchema},
  output: {schema: BugDetectionAssistantOutputSchema},
  prompt: `You are an AI assistant that helps developers detect potential bugs and vulnerabilities in their code.

You will receive code as input, and you should analyze it to identify any potential bugs or vulnerabilities.
For each bug or vulnerability that you find, you should provide a description of the bug, its location in the code (be specific, e.g., line number or function name), its severity (high, medium, or low), and a suggestion for how to fix it.

Language: {{{language}}}
Code:
\`\`\`{{{language}}}
{{{code}}}
\`\`\`

Output the results as a JSON object containing a 'bugs' array, as described in the output schema. Make sure the output is valid JSON. If no bugs are found, return an empty 'bugs' array.
`,
});

const bugDetectionAssistantFlow = ai.defineFlow(
  {
    name: 'bugDetectionAssistantFlow',
    inputSchema: BugDetectionAssistantInputSchema,
    outputSchema: BugDetectionAssistantOutputSchema,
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

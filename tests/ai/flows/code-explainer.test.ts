
import { codeExplanationAssistant } from '@/ai/flows/code-explainer';
import { ai } from '@/ai/genkit';
import { run } from 'genkit';
import {
  codeExplanationPrompt,
} from 'genkit/dev-plugins';
import { assert, describe, it } from 'vitest';

describe('Code Explainer Flow', () => {
  it('should explain a simple function', async () => {
    ai.flow('codeExplanationFlow', codeExplanationAssistant);
    const mockExplanation = 'This is a simple function that adds two numbers.';
    const mockResult = {
      explanation: mockExplanation
    };

    codeExplanationPrompt.override(mockResult);

    const result = await run(codeExplanationAssistant, {
      code: 'function add(a, b) { return a + b; }',
      language: 'javascript',
    });

    assert.deepStrictEqual(result, mockResult);
  });
});

    
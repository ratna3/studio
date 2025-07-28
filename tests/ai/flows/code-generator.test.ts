
import { codeGenerationAssistant } from '@/ai/flows/code-generator';
import { ai } from '@/ai/genkit';
import { run } from 'genkit';
import {
  codeGenerationPrompt,
} from 'genkit/dev-plugins';
import { assert, describe, it } from 'vitest';

describe('Code Generation Flow', () => {
  it('should generate a simple function', async () => {
    ai.flow('codeGenerationFlow', codeGenerationAssistant);
    const mockResult = {
      code: 'def hello():\n  print("Hello, World!")'
    };

    codeGenerationPrompt.override(mockResult);

    const result = await run(codeGenerationAssistant, {
      description: 'a python function that prints "Hello, World!"',
      language: 'python',
    });

    assert.deepStrictEqual(result, mockResult);
  });
});

    
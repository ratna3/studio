
import { codeCompletionAssistant } from '@/ai/flows/code-completion-assistant';
import { ai } from '@/ai/genkit';
import { run } from 'genkit';
import {
  codeCompletionAssistantPrompt,
} from 'genkit/dev-plugins';
import { assert, describe, it } from 'vitest';

describe('Code Completion Flow', () => {
  it('should complete a simple function', async () => {
    ai.flow('codeCompletionAssistantFlow', codeCompletionAssistant);
    const mockResult = {
      completion: '  return a + b;\n}'
    };

    codeCompletionAssistantPrompt.override(mockResult);

    const result = await run(codeCompletionAssistant, {
      codeContext: 'function add(a, b) {\n',
      language: 'javascript',
    });

    assert.deepStrictEqual(result, mockResult);
  });
});

    
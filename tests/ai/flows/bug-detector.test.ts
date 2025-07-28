
import { bugDetectionAssistant } from '@/ai/flows/bug-detector';
import { ai } from '@/ai/genkit';
import { run } from 'genkit';
import {
  bugDetectionAssistantPrompt,
} from 'genkit/dev-plugins';
import { assert, describe, it } from 'vitest';

describe('Bug Detector Flow', () => {
  it('should detect a simple bug in python', async () => {
    ai.flow('bugDetectionAssistantFlow', bugDetectionAssistant);
    const mockResult = {
      bugs: [
        {
          description: 'The loop will run one time less than expected. The range function in Python generates numbers up to, but not including, the stop value. To include 10 in the loop, the range should be `range(1, 11)`.',
          location: 'for i in range(1, 10):',
          severity: 'low',
          suggestion: 'Change `range(1, 10)` to `range(1, 11)`.'
        }
      ]
    };

    bugDetectionAssistantPrompt.override(mockResult);

    const result = await run(bugDetectionAssistant, {
      code: 'for i in range(1, 10):\n  print(i)',
      language: 'python',
    });

    assert.deepStrictEqual(result, mockResult);
  });

  it('should handle code with no bugs', async () => {
    ai.flow('bugDetectionAssistantFlow', bugDetectionAssistant);
    const mockResult = {
      bugs: []
    };

    bugDetectionAssistantPrompt.override(mockResult);

    const result = await run(bugDetectionAssistant, {
      code: 'def hello():\n  print("Hello, World!")',
      language: 'python',
    });

    assert.deepStrictEqual(result, mockResult);
  });
});

    
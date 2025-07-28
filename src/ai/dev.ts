import { config } from 'dotenv';
config();

import '@/ai/flows/code-completion-assistant.ts';
import '@/ai/flows/code-generator.ts';
import '@/ai/flows/bug-detector.ts';
import '@/ai/flows/code-explainer.ts';
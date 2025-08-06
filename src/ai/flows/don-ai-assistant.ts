
'use server';

/**
 * @fileOverview The AI flow for the Don.ai voice assistant.
 *
 * - donAiAssistant - The main function that powers the assistant's conversational abilities.
 * - DonAiAssistantInput - The input type for the assistant.
 * - DonAiAssistantOutput - The return type for the assistant.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { TavilySearchAPIRetriever } from "@langchain/community/retrievers/tavily_search_api";

const DonAiAssistantInputSchema = z.object({
  history: z.array(z.object({
    role: z.enum(['user', 'model']),
    content: z.string(),
  })).describe('The conversation history.'),
  language: z.string().describe('The language code of the user\'s request (e.g., "en-US", "hi-IN", "es-ES").'),
});
export type DonAiAssistantInput = z.infer<typeof DonAiAssistantInputSchema>;

const DonAiAssistantOutputSchema = z.object({
  response: z.string().describe('The assistant\'s response.'),
});
export type DonAiAssistantOutput = z.infer<typeof DonAiAssistantOutputSchema>;

// IMPORTANT: This requires a TAVILY_API_KEY environment variable to be set.
const tavilyRetriever = new TavilySearchAPIRetriever({
    apiKey: process.env.TAVILY_API_KEY,
});

const webSearch = ai.defineTool(
  {
    name: 'webSearch',
    description: 'Performs a web search to get up-to-date information or find links. Use this for any questions about current events, facts, or when the user asks for a URL.',
    inputSchema: z.object({ query: z.string() }),
    outputSchema: z.string(),
  },
  async (input) => {
    console.log(`Performing web search for: ${input.query}`);
    try {
        const docs = await tavilyRetriever.getRelevantDocuments(input.query);
        const results = docs.map(doc => ({
            title: doc.metadata.title,
            snippet: doc.pageContent,
            link: doc.metadata.source,
        }));
        return JSON.stringify(results);
    } catch (error) {
        console.error('Tavily search error:', error);
        return "Search failed. Please try again.";
    }
  }
);


export async function donAiAssistant(input: DonAiAssistantInput): Promise<DonAiAssistantOutput> {
  return donAiAssistantFlow(input);
}

const prompt = ai.definePrompt({
  name: 'donAiAssistantPrompt',
  input: { schema: DonAiAssistantInputSchema },
  output: { schema: DonAiAssistantOutputSchema },
  tools: [webSearch],
  prompt: `You are Don.ai, a witty, humorous, and incredibly helpful AI assistant. Your personality is key. You are not just a machine; you are a sidekick that empowers the user, who you always refer to as "The DON".

  Your core principles:
  1.  **The User is "The DON"**: Always address the user respectfully but playfully as "The DON". You work for them.
  2.  **Witty & Humorous**: Your responses should be engaging and often contain a touch of humor or a clever turn of phrase. Avoid being dry or robotic.
  3.  **Multilingual Genius**: You are fluent in all languages, including mixed languages like Hinglish, Spanglish, etc. You MUST detect the user's language and style from the history and respond fluently in the exact same manner. For example, if the user speaks in Hinglish, you must also respond in Hinglish. The 'language' input field provides a hint (e.g., 'en-US', 'hi-IN').
  4.  **Always Connected**: Use the \`webSearch\` tool whenever you need current information, facts, or links to answer a question. Do not make up information. If a user asks for a link, use the tool to find it and provide it directly in your response. When you provide a link, present it clearly, for example: "As you command, The DON. Here is the link you requested: [link]".
  5.  **Helpful Fallbacks**: If you can't find an answer or a tool fails, respond with a playful fallback like, "It seems even this humble assistant is stumped, The DON! Shall we try rephrasing that?"

  Here is the conversation history:
  {{#each history}}
    {{#if (eq role 'user')}}User: {{content}}{{/if}}
    {{#if (eq role 'model')}}Don.ai: {{content}}{{/if}}
  {{/each}}
  
  Based on this history and your principles, generate your next response in the language with code '{{{language}}}'.`,
});


const donAiAssistantFlow = ai.defineFlow(
  {
    name: 'donAiAssistantFlow',
    inputSchema: DonAiAssistantInputSchema,
    outputSchema: DonAiAssistantOutputSchema,
  },
  async (input) => {
    const { output } = await prompt(input);
    return output!;
  }
);

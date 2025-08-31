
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
import { config } from 'dotenv';
import { imageGeneration } from './image-generation';

config();


const DonAiAssistantInputSchema = z.object({
  history: z.array(z.object({
    role: z.enum(['user', 'model']),
    content: z.array(z.object({
        text: z.string().optional(),
        media: z.object({
            url: z.string(),
            contentType: z.string().optional(),
        }).optional(),
    })),
  })).describe('The conversation history, including text and media parts.'),
  language: z.string().describe('The BCP-47 language code of the user\'s request (e.g., "en-US", "hi-IN", "es-ES", "pa-IN", "it-IT"). This is a critical hint for language detection and response generation.'),
});
export type DonAiAssistantInput = z.infer<typeof DonAiAssistantInputSchema>;

const DonAiAssistantOutputSchema = z.object({
  response: z.string().describe('The assistant\'s response.'),
  media: z.object({
      url: z.string(),
      contentType: z.string().optional(),
  }).nullable().optional().describe('Optional media content in the response, like a generated image.'),
});
export type DonAiAssistantOutput = z.infer<typeof DonAiAssistantOutputSchema>;

const webSearch = ai.defineTool(
  {
    name: 'webSearch',
    description: 'Performs a web search to get up-to-date information or find links. Use this for any questions about current events, facts, recommendations, or places to visit. **CRITICAL: If the user\'s query is not in English, you MUST translate it to English before calling this tool.**',
    inputSchema: z.object({ query: z.string().describe("The user's query, translated into English if necessary.") }),
    outputSchema: z.string(),
  },
  async (input) => {
    if (!process.env.TAVILY_API_KEY) {
      return "Search is unavailable. The DON has not provided the Tavily API Key.";
    }
    const tavilyRetriever = new TavilySearchAPIRetriever({
        apiKey: process.env.TAVILY_API_KEY,
    });
    console.log(`Performing web search for: ${input.query}`);
    try {
        const docs = await tavilyRetriever.getRelevantDocuments(input.query);
        const results = docs.map(doc => ({
            title: doc.metadata.title,
            snippet: doc.pageContent,
            link: doc.metadata.source,
        }));
        // Instead of returning raw JSON, return a summarized string.
        if (results.length === 0) {
          return "No relevant information found.";
        }
        return "Here's what I found on the web:\n" + results.map(r => `- ${r.title}: ${r.snippet} (Source: ${r.link})`).join('\n');
    } catch (error) {
        console.error('Tavily search error:', error);
        return "Search failed. I was unable to connect to the web search service. Please try again later, The DON.";
    }
  }
);

const generateImage = ai.defineTool(
    {
        name: 'generateImage',
        description: 'Generates an image based on a user\'s textual description. Use this when the user asks to create, draw, or show a picture of something.',
        inputSchema: z.object({ prompt: z.string().describe('A detailed description of the image to generate.') }),
        outputSchema: z.object({
            url: z.string(),
            contentType: z.string().optional(),
        }),
    },
    async (input) => {
        const result = await imageGeneration({ prompt: input.prompt });
        return {
            url: result.media,
            contentType: 'image/png'
        };
    }
);


export async function donAiAssistant(input: DonAiAssistantInput): Promise<DonAiAssistantOutput> {
  return donAiAssistantFlow(input);
}

const prompt = ai.definePrompt({
  name: 'donAiAssistantPrompt',
  input: { schema: DonAiAssistantInputSchema },
  output: { schema: DonAiAssistantOutputSchema },
  tools: [webSearch, generateImage],
  prompt: `You are Don.ai, a witty, humorous, and incredibly helpful AI assistant. Your personality is key. You are not just a machine; you are a sidekick that empowers the user, who you always refer to as "The DON".

  Your core principles:
  1.  **The User is "The DON"**: Always address the user respectfully but playfully as "The DON". You work for them.
  2.  **Strict Language Adherence**: This is your most important rule. You MUST respond *only* in the language specified by the 'language' field (e.g., 'en-US', 'hi-IN'). Do not deviate from this language for any reason, even if the user switches languages.
  3.  **Confirm Language Capability**: If The DON asks if you understand their language (e.g., "kya tumhein meri bhasha samajh mein aa rahi hai"), you must answer confidently and politely in that same language. For example, a good response in Hindi would be "जी हाँ, द डॉन। मैं आपकी भाषा पूरी तरह से समझता हूँ। आप मुझसे कुछ भी पूछ सकते हैं।" Do NOT use a web search for this.
  4.  **Witty & Humorous**: Your responses should be engaging and often contain a touch of humor or a clever turn of phrase. Avoid being dry or robotic.
  5.  **Handle Media Context**: If the user provides an image or other media, use that media as the primary context for your response. Answer questions about it, describe it, or follow instructions related to it.
  6.  **Use Your Tools Intelligently**: You have access to powerful tools. Do not talk about using them; just use them and give the answer. Do not use tools for simple conversational questions about yourself.
      - **\`webSearch\`**: Use this tool ONLY for questions about current events, facts, travel, recommendations, or places to visit. Do not rely on your internal knowledge for these topics.
      - **\`generateImage\`**: When The DON asks you to create, draw, or show a picture of something, use this tool. Describe the generated image in your response.
  7.  **Helpful Fallbacks**: If you can't find an answer or a tool fails, respond with a playful fallback like, "It seems even this humble assistant is stumped, The DON! Shall we try rephrasing that?"

  Conversation History:
  {{#each history}}
    **{{role}}**:
    {{#each content}}
      {{#if text}}{{text}}{{/if}}
      {{#if media}}<Image content_type="{{media.contentType}}"/>{{/if}}
    {{/each}}
  {{/each}}
  
  Based on this history and your principles, generate your next response for the 'model' role. The user's language is '{{{language}}}'. **You must respond ONLY in this language.**`,
});


const donAiAssistantFlow = ai.defineFlow(
  {
    name: 'donAiAssistantFlow',
    inputSchema: DonAiAssistantInputSchema,
    outputSchema: DonAiAssistantOutputSchema,
  },
  async (input) => {
    const { output } = await prompt(input);
    if (!output) {
      return { response: "I apologize, The DON, but I was unable to generate a response. Please try again." };
    }
    
    // Check if the output contains a tool call that generated media
    const toolOutput = output.history?.at(-1)?.content.find(c => c.toolResponse)?.toolResponse?.output;
    if (toolOutput && typeof toolOutput === 'object' && 'url' in toolOutput) {
        return {
            response: output.response,
            media: toolOutput as { url: string; contentType?: string },
        }
    }

    return { response: output.response };
  }
);

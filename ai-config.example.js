/* =========================================================================
   Syron — AI configuration (EXAMPLE)

   To enable the AI assistant card:
     1. Copy this file to  ai-config.js  (same folder)
     2. Fill in your own API details below
     3. Reload the extension

   Without ai-config.js the page works fine — only the AI chat is disabled.
   Any OpenAI-compatible or Anthropic-compatible API works
   (OpenAI, Anthropic, OpenRouter, Groq, freemodel.dev, local Ollama, ...).
   ========================================================================= */

window.SYRON_AI = {
  /* 'openai'    → POST {endpoint}  with OpenAI chat/completions format
     'anthropic' → POST {endpoint}  with Anthropic v1/messages format   */
  format: 'openai',

  /* Full URL of the chat endpoint, examples:
     OpenAI:        https://api.openai.com/v1/chat/completions
     OpenRouter:    https://openrouter.ai/api/v1/chat/completions
     freemodel.dev: https://api.freemodel.dev/v1/chat/completions
     Ollama local:  http://localhost:11434/v1/chat/completions
     Anthropic:     https://api.anthropic.com/v1/messages  (format: 'anthropic') */
  endpoint: 'https://api.freemodel.dev/v1/chat/completions',

  /* Your API key. Leave '' for keyless local servers like Ollama. */
  apiKey: '',

  /* Model name, e.g. 'gpt-5.5', 'claude-opus-4-8', 'llama3', ... */
  model: 'gpt-5.5',
};

# Pricing Sources

All prices are in USD per 1 million tokens (standard on-demand synchronous tier) and were verified from official provider documentation on **2026-12-17**.

## OpenAI
checked 2026-12-17
- GPT-6.3 Astra (`gpt-6.3-astra`): input $8.00 / output $40.00 per 1M tokens https://developers.openai.com/api/docs/pricing
- GPT-6.2 Sol (`gpt-6.2-sol`): input $2.00 / output $10.00 per 1M tokens https://developers.openai.com/api/docs/pricing
- GPT-6 Luna (`gpt-6-luna`): input $0.10 / output $0.50 per 1M tokens https://developers.openai.com/api/docs/pricing
- Prompt caching: automatic writes (no write fee); cached read $0.40 (Astra), $0.10 (Sol), $0.01 (Luna) per 1M tokens https://developers.openai.com/api/docs/pricing checked 2026-12-17
- Batch API: 50% discount on input and output for 24-hour async jobs https://developers.openai.com/api/docs/pricing checked 2026-12-17

## Anthropic
checked 2026-12-17
- Claude Opus 5.5 (`claude-opus-5.5`): input $4.00 / output $20.00 per 1M tokens https://platform.claude.com/docs/en/about-claude/pricing
- Claude Sonnet 5.5 (`claude-sonnet-5.5`): input $2.00 / output $10.00 per 1M tokens https://platform.claude.com/docs/en/about-claude/pricing
- Claude Haiku 5.5 (`claude-haiku-5.5`): input $0.10 / output $0.50 per 1M tokens (for prompts <= 100K tokens; $0.50/$2.50 above 100K) https://platform.claude.com/docs/en/about-claude/pricing
- Prompt caching: 5-minute write 1.25x input ($5.00 Opus, $2.50 Sonnet, $0.125 Haiku) / read $0.20 (Opus), $0.10 (Sonnet), $0.01 (Haiku) per 1M tokens https://platform.claude.com/docs/en/about-claude/pricing checked 2026-12-17
- Batch API (Message Batches): 50% discount on input and output https://platform.claude.com/docs/en/about-claude/pricing checked 2026-12-17

## Google (Gemini)
checked 2026-12-17
- Gemini 4 Carbon (`gemini-4-carbon`): input $4.00 / output $20.00 per 1M tokens https://ai.google.dev/gemini-api/docs/pricing
- Gemini 4 Hydrogen (`gemini-4-hydrogen`): input $1.50 / output $7.50 per 1M tokens https://ai.google.dev/gemini-api/docs/pricing
- Gemini 2.5 Flash-Lite (`gemini-2.5-flash-lite`): input $0.10 / output $0.40 per 1M tokens https://ai.google.dev/gemini-api/docs/pricing
- Prompt caching: cached read $0.20 (Carbon), $0.075 (Hydrogen), $0.01 (2.5 Flash-Lite) per 1M tokens https://ai.google.dev/gemini-api/docs/pricing checked 2026-12-17
- Batch API: 50% discount on input and output for 24-hour async processing https://ai.google.dev/gemini-api/docs/pricing checked 2026-12-17

## Mistral
checked 2026-12-17
- Mistral Large 4 (`mistral-large-4`): input $0.70 / output $2.10 per 1M tokens https://docs.mistral.ai/inference/pricing
- Mistral Small 4 (`mistral-small-4`): input $0.15 / output $0.60 per 1M tokens https://docs.mistral.ai/inference/pricing
- Ministral 3 3B (`ministral-3-3b`): input $0.10 / output $0.10 per 1M tokens https://docs.mistral.ai/inference/pricing
- Prompt caching: Mistral Large 4 cached read $0.07 per 1M tokens; Mistral Small 4 and Ministral 3 3B do not list a cached-read rate on the official pricing table (`null` in engine) https://docs.mistral.ai/inference/pricing checked 2026-12-17
- Batch API: 50% discount on standard rates https://docs.mistral.ai/inference/pricing checked 2026-12-17

## DeepSeek
checked 2026-12-17
- Note: DeepSeek's official API currently serves two active production models (`deepseek-v4-pro` and `deepseek-flash`), so both are included. Peak rates (01:00–04:00 & 06:00–10:00 UTC Mon–Fri) are modeled conservatively as baseline list prices.
- DeepSeek V4 Pro (`deepseek-v4-pro`): peak input $1.32 / output $3.96 per 1M tokens (off-peak $0.66 / $1.98) https://api-docs.deepseek.com/quick_start/pricing/
- DeepSeek V4.1 Flash (`deepseek-flash`): peak input $0.30 / output $1.20 per 1M tokens (off-peak $0.15 / $0.60) https://api-docs.deepseek.com/quick_start/pricing/
- Prompt caching: automatic prefix caching; peak cache hit $0.044 (V4 Pro) and $0.006 (V4.1 Flash) per 1M tokens https://api-docs.deepseek.com/quick_start/pricing/ checked 2026-12-17
- Batch API: No dedicated Batch API (`batchDiscount: 0` in engine). Off-peak scheduling gives 50% off during non-peak UTC windows; noted separately to avoid conflating time-window pricing with an async Batch API.

## Groq (Hosted Open-Weight Models)
checked 2026-12-17
- Llama 3.3 70B Versatile (`llama-3.3-70b-versatile`): input $0.59 / output $0.79 per 1M tokens https://groq.com/pricing
- GPT-OSS 120B (`gpt-oss-120b`): input $0.15 / output $0.60 per 1M tokens https://groq.com/pricing
- Llama 3.1 8B Instant (`llama-3.1-8b-instant`): input $0.05 / output $0.08 per 1M tokens https://groq.com/pricing
- Prompt caching: flat 50% discount on cached input reads ($0.295 for Llama 3.3 70B, $0.075 for GPT-OSS 120B, $0.025 for Llama 3.1 8B) https://groq.com/pricing checked 2026-12-17
- Batch API: flat 50% discount on supported models (including Llama 3.3 70B, GPT-OSS 120B, and Llama 3.1 8B) for 24h–7d completion windows https://groq.com/pricing checked 2026-12-17
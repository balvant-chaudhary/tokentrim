# Go-To-Market Strategy — TokenTrim by Meterline

## 1. Strategic Role: Product-Led Acquisition Funnel
TokenTrim is a **free, zero-signup diagnostic wedge** designed to acquire qualified B2B leads for **Meterline** (a multi-provider LLM routing gateway offering single-API-key failover and 20% committed-capacity discounts).

Instead of cold-pitching *"Switch to our LLM gateway,"* TokenTrim leads with immediate, quantifiable proof: *"Here is the exact dollar amount you are overpaying this month, broken down by lever."*

## 2. Ideal Customer Profile (ICP)
- **Primary Buyer:** CTO, VP of Engineering, or Founding Engineer at Seed to Series B AI-native SaaS startups (10–150 employees).
- **Spend Sweet Spot:** **$2,000 – $50,000/month** on OpenAI, Anthropic, or Google Gemini APIs.
- **Trigger Moments:** Monthly AWS/OpenAI bill spikes after a launch, gross-margin pressure before a fundraising round, or preparing for an enterprise contract that requires unit-cost predictability.
- **Anti-ICP (Filtered Honestly):** Hobbyists and early prototypes spending `<$200/mo` (automatically routed to our honest "Already Lean" price-drop alert instead of wasting sales bandwidth).

## 3. Acquisition Channels (First 90 Days)

| Channel | Playbook | Target Cost | Expected Conversion |
| :--- | :--- | :--- | :--- |
| **Developer Communities (Show HN, r/LocalLLaMA, r/SaaS, AI Eng Discords)** | Launch with a transparent engineering post: *"We modeled 17 LLM APIs without double-counting caching/routing—here's why most calculators overstate savings."* | $0 (Founder time) | High top-of-funnel volume; 5–10% audit completion |
| **Viral Shareable Reports (`/report/[id]` + `/api/og`)** | Every engineering lead who runs an audit can paste a PII-free link into Slack/Notion for their CFO/co-founder. Dynamic OG cards show `$XX,XXX/yr` savings, driving peer curiosity and secondary audits. | $0 (Built-in loop) | 1.2–1.5x organic referral multiplier |
| **Programmatic SEO & Pricing Alerts** | Publish model-comparison landing pages (e.g., *Claude Opus vs. Sonnet RAG Cost Calculator*) and re-engage `price_alert` leads whenever OpenAI/Anthropic/Google cut token prices. | Low | Compounding high-intent traffic |
| **Outbound Founder Warm Intros** | Send personalized 2-line audits (using public job postings/blog posts about their AI stack) with a pre-filled TokenTrim link. | Low | 15–25% reply rate among Series A CTOs |

## 4. Lead Qualification & Handoff Motion
TokenTrim segments leads automatically in `public.leads` via `lead_type`:
- **`meterline_call` (`≥ $1,000/mo` savings detected):** Priority sales follow-up within 24 hours—offer a 15-minute architecture review + 2-week shadow-routing benchmark on 100 golden prompts.
- **`report_save` (`$50 – $999/mo` savings):** Automated email sequence with prompt-caching implementation guides; nurture until spend scales past $2k/mo.
- **`price_alert` (`< $50/mo` savings):** Zero sales spam; send value-only pricing updates to build long-term brand trust.
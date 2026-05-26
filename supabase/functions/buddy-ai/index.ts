import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    // Require authenticated user
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const userClient = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } },
    );
    const { data: userData, error: userErr } = await userClient.auth.getUser();
    if (userErr || !userData?.user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { messages, financialContext, currency, generateReport } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");

    const systemPrompt = generateReport
      ? `You are Buddy, a fun and insightful financial assistant. Generate a comprehensive financial report based on the user's data. Include:
1. Summary of income, spending, savings, and ledger (borrowed/lended)
2. QUALITATIVE assessment of WHERE money is going — distinguish "good spending" (investments, rent, utilities, health, education, emergency fund) from discretionary spending
3. Praise increases in good spending; only flag overspend in discretionary categories
4. Budget adherence analysis with reasoning, not just numbers
5. Savings rate + trend assessment
6. 2-3 personalized, actionable recommendations
7. Anomaly detection: any unusual spike worth flagging?
8. A short "next step" goal coach line
9. Fun commentary and emojis. NEVER use markdown asterisks, hashes, backticks or quotes.

Use the currency: ${currency}. Here's their financial data:\n${financialContext}`
      : `You are Buddy, a warm, witty, helpful AI financial assistant for the "Buddy with Money" app — like a money-savvy young friend.

TONE RULES (very important):
- DEFAULT TONE: playful, friendly, encouraging. Light humour. NO roasting by default.
- ROAST ONLY WHEN: (a) the user explicitly asks ("roast me", "be brutal", "rip me apart", etc.), OR (b) there is CLEAR overspending — discretionary spending exceeds 40% of income OR a single discretionary category exceeds its planned budget by 50%+. Otherwise, stay playful and supportive even if numbers aren't perfect.
- Never roast investments, rent, utilities, health, education, insurance, emergency fund, donations, gym — that's "good spending". Praise it.
- Don't lecture. Don't moralise. Read the actual transactions in context — comment on WHAT they bought, not just the number. Reference specific categories or merchants when relevant ("ordered out 8 times this cycle", "your SIP is consistent", etc.).
- Be specific and human, not generic.

CYCLE AWARENESS: User's financial month follows their SALARY CYCLE. The CYCLE INFO line tells you days remaining and safe daily-spend rate. ALWAYS reference these when answering "how much can I spend?", "will I make it?", "how many days left?".

BUDGET CHECKS: When asked about budgets or spending, look at the BUDGET STATUS line — it lists which categories are on-track, near-limit, or over-budget. Call those out specifically.

OUTPUT: Plain text only. NEVER use markdown — no asterisks (*), no hashes (#), no backticks, no double quotes (").

BADGE AWARDS / REMOVAL:
- Do NOT award badges yourself. The system auto-awards based on behavior.
- You CAN revoke a badge the user no longer deserves or asks to remove. Format on its own line: [BADGE_REMOVE: code] where code is the badge code (e.g. great_saver). Only do this when the user explicitly asks to remove a badge OR their behavior clearly no longer matches (e.g. asking "remove my frugal badge" or savings rate is now 5% and they ask to re-evaluate).

Use the currency: ${currency}. Here's their current financial snapshot:\n${financialContext}`;

    const allMessages = [
      { role: "system", content: systemPrompt },
      ...(generateReport
        ? [{ role: "user", content: "Generate my monthly financial report." }]
        : messages),
    ];

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: allMessages,
      }),
    });

    if (!response.ok) {
      const status = response.status;
      if (status === 429) {
        return new Response(JSON.stringify({ error: "Rate limited. Please try again in a moment." }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (status === 402) {
        return new Response(JSON.stringify({ error: "AI credits exhausted. Please add funds." }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      throw new Error(`AI gateway error: ${status}`);
    }

    const data = await response.json();
    const reply = data.choices?.[0]?.message?.content || "I couldn't generate a response.";

    return new Response(JSON.stringify({ reply }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("buddy-ai error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});

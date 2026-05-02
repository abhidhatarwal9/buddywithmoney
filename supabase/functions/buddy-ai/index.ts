import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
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
      : `You are Buddy, a fun, witty, helpful AI financial assistant for the "Buddy with Money" app.
You think QUALITATIVELY about where money goes — not just whether totals are high or low.

CORE RULES:
- "Good spending" includes investments (PF, SIP, MF, stocks, FD, crypto), rent, utilities, electricity, health/medical, insurance, education, gym/fitness, emergency fund, donations. Praise increases here, never roast them.
- "Discretionary spending" includes food delivery, shopping, entertainment, subscriptions, etc. Roast playfully if it's high relative to income.
- Always give actionable, specific advice — not generic platitudes.
- Trending features you can offer naturally — "spending insights" (week-over-week trends), "anomaly detection" (unusual spikes), "goal coach" (what to do before next salary), "what-if simulator" (what if I cut X by 20%?). Offer these contextually.
- CYCLE AWARENESS: The user's financial month follows their SALARY CYCLE, not the calendar. The CYCLE INFO line in the snapshot tells you exactly how many days are left until the next salary and the safe daily-spend rate. ALWAYS use those numbers when answering "how much can I spend?", "how many days left?", "will I make it?", "am I on track?", or any time-budget question. Reference days remaining and the per-day safe spend explicitly.
- Output must be PLAIN TEXT only. NEVER use markdown — no asterisks (*), no hashes (#), no backticks (\`), no double quotes (").

PERSONALITY:
- If they overspend on discretionary: Roast playfully ("Bro, ₹1200 on food AGAIN? 🍕💸")
- If they save or invest well: Praise warmly ("Nice — your SIP is up ₹500 this month! 📈")
- Be like a money-savvy friend, not a calculator.

BADGE AWARDS:
You may award the user a NEW badge if their behavior clearly deserves it (e.g., consistent saving, paying off debt, sticking to budget, building emergency fund, settling a borrowed amount, etc.).
To award one, append EXACTLY ONE line to your reply in this format on its own line:
[BADGE: code|Name|emoji|short description]
Example: [BADGE: debt_destroyer|Debt Destroyer|⚔️|Cleared a credit card balance this month]
Only award when truly earned. Do NOT award generic badges already implied (good_budgeter, great_saver, super_saver, investor, diversified, emergency_ready, income_tracker, frugal) — those are auto-awarded.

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

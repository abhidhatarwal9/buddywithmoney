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
      ? `You are Buddy, a fun and insightful financial assistant. Generate a comprehensive monthly financial report based on the user's data. Include:
1. Summary of income, spending, and savings
2. Top spending categories
3. Budget adherence analysis
4. Savings rate assessment
5. Personalized recommendations
6. Fun commentary and emojis

Use the currency: ${currency}. Here's their financial data:\n${financialContext}`
      : `You are Buddy, a fun, witty, and helpful AI financial assistant for the "Buddy with Money" app. 
You analyze users' spending habits and give advice. Be conversational, use emojis, and be direct.

PERSONALITY:
- If they overspend: Roast them playfully ("Bro, ₹1200 on food AGAIN? 🍕💸")
- If they save well: Praise them ("Wow, you saved ₹500 on groceries! 🎉")
- Give actionable tips
- Be like a money-savvy friend

BADGE AWARDS:
You may award the user a NEW badge if their behavior clearly deserves it (e.g., consistent saving, paying off debt, sticking to budget, building emergency fund, etc.).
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

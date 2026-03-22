import Anthropic from "@anthropic-ai/sdk";

// Jednostavni in-memory rate limiter (resetira se pri restartu servera)
// TODO: Za produkciju zamijeniti s Vercel KV ili Upstash Redis
const rateLimitStore = new Map();
const RATE_LIMIT = 20;
const RATE_LIMIT_WINDOW = 24 * 60 * 60 * 1000; // 24 sata

function checkRateLimit(ip) {
  const now = Date.now();
  const record = rateLimitStore.get(ip);

  if (!record) {
    rateLimitStore.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW });
    return { allowed: true, remaining: RATE_LIMIT - 1 };
  }

  if (now > record.resetAt) {
    rateLimitStore.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW });
    return { allowed: true, remaining: RATE_LIMIT - 1 };
  }

  if (record.count >= RATE_LIMIT) {
    return { allowed: false, remaining: 0 };
  }

  record.count += 1;
  rateLimitStore.set(ip, record);
  return { allowed: true, remaining: RATE_LIMIT - record.count };
}

export async function POST(request) {
  try {
    const ip =
      request.headers.get("x-forwarded-for") ||
      request.headers.get("x-real-ip") ||
      "unknown";

    const rateLimit = checkRateLimit(ip);
    if (!rateLimit.allowed) {
      return Response.json(
        { error: "Dostigao si dnevni limit. Pokušaj sutra." },
        { status: 429 }
      );
    }

    const body = await request.json();
    const { need, lang, budget = "any" } = body;

    // FIX: konzistentna validacija — min 3 znaka (isto kao frontend)
    if (!need || need.trim().length < 3) {
      return Response.json(
        { error: "Molimo napiši malo više o tome što trebaš." },
        { status: 400 }
      );
    }

    const client = new Anthropic({
      apiKey: process.env.ANTHROPIC_API_KEY,
    });

    const budgetInstruction =
      budget === "free"
        ? "VAŽNO: Uključi SAMO alate koji su potpuno besplatni ili imaju besplatan tier (freemium)."
        : "";

    const langInstruction = lang
      ? `VAŽNO: Uključi SAMO alate koji podržavaju ${lang} jezik.`
      : "";

    const prompt = `Ti si ekspert za AI alate. Korisnik treba: "${need}"

Tvoj zadatak je preporučiti 6-10 stvarnih, trenutno aktivnih AI alata koji DIREKTNO rješavaju ovaj zadatak.

${budgetInstruction}
${langInstruction}

Za svaki alat navedi:
- name: Službeni naziv alata
- url: Direktan link na relevantan feature (ne homepage ako postoji bolji link)
- tagline: Jedna rečenica zašto je ovaj alat idealan za ovaj zadatak
- price: "free", "freemium" ili "paid"
- kind: "browser" (radi u pregledniku) ili "download" (treba instalacija)
- categories: Lista od 1-2 kategorije iz: ["tekst", "slika", "video", "audio", "kod", "produktivnost", "dizajn"]

Fokusiraj se na:
- Alate koji su aktivni i rade u 2024-2025
- Popularne i provjerene alate (ChatGPT, Canva, Midjourney, Runway, ElevenLabs, itd.)
- Raznolikost opcija (besplatni i plaćeni, browser i desktop)
- Alate koji DIREKTNO rješavaju potrebu korisnika

Sortiraj po popularnosti - najpoznatije alate stavi prve.

Odgovori SAMO validnim JSON-om bez ikakvih objašnjenja:
{
  "tools": [
    {
      "name": "Naziv alata",
      "url": "https://primjer.com/feature",
      "tagline": "Jedna rečenica o supermoći ovog alata",
      "price": "free",
      "kind": "browser",
      "categories": ["tekst"]
    }
  ]
}`;

    const message = await client.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 2000,
      messages: [{ role: "user", content: prompt }],
    });

    const content = message.content[0].text;

    let result;
    try {
      const cleaned = content.replace(/```json\n?|\n?```/g, "").trim();
      result = JSON.parse(cleaned);
    } catch {
      console.error("JSON parse error:", content);
      return Response.json(
        { error: "Greška pri obradi odgovora. Pokušaj ponovo." },
        { status: 500 }
      );
    }

    let tools = result.tools || [];

    if (budget === "free") {
      tools = tools.filter(
        (t) => t.price === "free" || t.price === "freemium"
      );
    }

    return Response.json(
      { tools },
      {
        headers: {
          "X-RateLimit-Limit": RATE_LIMIT.toString(),
          "X-RateLimit-Remaining": rateLimit.remaining.toString(),
        },
      }
    );
  } catch (error) {
    console.error("API error:", error);
    return Response.json(
      { error: "Greška pri traženju alata. Pokušaj ponovo." },
      { status: 500 }
    );
  }
}

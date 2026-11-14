// Schrijft per nieuwsbericht een heel kort Nederlandstalig blogbericht
// met Workers AI. Probeermodellen met fallback; geen API-keys nodig.

const MODELS = [
  "@cf/meta/llama-3.3-70b-instruct-fp8-fast",
  "@cf/meta/llama-3.1-8b-instruct",
];

const SYSTEM_PROMPT = [
  "Je bent redacteur van een Nederlands AI-nieuwsblog.",
  "Per bericht schrijf je een heel kort blogbericht in natuurlijk Nederlands:",
  "precies 2 of 3 zinnen, samen hooguit 50 woorden.",
  "Feitelijke, zakelijke toon. Geen opsommingen, geen aanhalingstekens rond",
  "het hele antwoord, en niet beginnen met 'Dit artikel' of 'In dit stuk'.",
  "Je antwoordt met uitsluitend het blogbericht zelf",
].join(" ");

export async function summarize(ai: Ai, title: string, description: string): Promise<string> {
  const user = [
    "Titel: " + title,
    "Beschrijving uit het bronartikkel: " + (description || "(geen beschrijving beschikbaar)"),
  ].join("\n\n");

  let lastError: unknown = null;
  for (const model of MODELS) {
    try {
      const result = (await ai.run(model, {
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: user },
        ],
        max_tokens: 220,
        temperature: 0.4,
      })) as { response?: string };
      const text = (result.response ?? "")
        .trim()
        .replace(/^["'“]+/, "")
        .replace(/["'”]+$/, "")
        .trim();
      if (text) return text;
      lastError = new Error("leeg antwoord van model");
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError ?? new Error("samenvatting mislukt");
}

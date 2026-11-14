// Bronnen van AI-nieuws. Voeg hier feeds toe of haal ze weg;
// de cron-pick-up doet de rest. `keywords` filtert een algemene feed
// op AI-onderwerpen (weglaten = alles doorlaten, voor AI-specifieke feeds).

export interface Feed {
  name: string;
  url: string;
  keywords?: string[];
}

export const FEEDS: Feed[] = [
  { name: "TechCrunch AI", url: "https://techcrunch.com/category/artificial-intelligence/feed/" },
  { name: "The Verge AI", url: "https://www.theverge.com/rss/ai-artificial-intelligence/index.xml" },
  { name: "VentureBeat AI", url: "https://venturebeat.com/category/ai/feed/" },
  { name: "Ars Technica AI", url: "https://arstechnica.com/ai/feed/" },
  {
    name: "MIT Technology Review",
    url: "https://www.technologyreview.com/feed/",
    keywords: [
      "ai",
      "artificial intelligence",
      "kunstmatige intelligentie",
      "llm",
      "machine learning",
      "deep learning",
      "openai",
      "anthropic",
      "chatgpt",
      "claude",
      "gemini",
      "deepmind",
      "copilot",
      "neural network",
    ],
  },
];

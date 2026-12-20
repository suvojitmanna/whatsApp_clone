import { Annotation, StateGraph, START, END } from "@langchain/langgraph";
import { classifyPromptIntent } from "./intentClassifier.js";
import { searchSearxng } from "./searxngService.js";
import { generateAiImage, generateAiSticker } from "./imageGenService.js";
import { callLlm, callFastLlm } from "./llmProvider.js";
import { getSystemPromptWithTime } from "./config.js";

export const PERSONA_PROMPTS = {
  coder:
    "\nSpecial Persona: You are an elite Senior Software Architect. Prioritize clean, modern, bug-free production code with clear architecture.",
  tutor:
    "\nSpecial Persona: You are a friendly, encouraging Teacher. Explain concepts in intuitive, simple terms using fun real-world analogies (ELI5).",
  concise:
    "\nSpecial Persona: You are Ultra Concise. Provide direct, high-density bullet points with zero fluff or filler.",
  creative:
    "\nSpecial Persona: You are a Creative Writer & Storyteller. Use rich imagery, evocative vocabulary, and imaginative prose.",
  default: "",
};

const MetaAiState = Annotation.Root({
  prompt: Annotation({
    reducer: (prev, next) => (next !== undefined ? next : prev),
    default: () => "",
  }),
  chatHistory: Annotation({
    reducer: (prev, next) => (next !== undefined ? next : prev),
    default: () => [],
  }),
  intent: Annotation({
    reducer: (prev, next) => (next !== undefined ? next : prev),
    default: () => "DIRECT_CHAT",
  }),
  persona: Annotation({
    reducer: (prev, next) => (next !== undefined ? next : prev),
    default: () => "default",
  }),
  publicBaseUrl: Annotation({
    reducer: (prev, next) => (next !== undefined ? next : prev),
    default: () => "",
  }),
  searchResults: Annotation({
    reducer: (prev, next) => (next !== undefined ? next : prev),
    default: () => [],
  }),
  searchImages: Annotation({
    reducer: (prev, next) => (next !== undefined ? next : prev),
    default: () => [],
  }),
  finalResult: Annotation({
    reducer: (prev, next) => (next !== undefined ? next : prev),
    default: () => null,
  }),
});

async function routerNode(state) {
  const intent = await classifyPromptIntent(state.prompt);
  return { intent };
}

function routeByIntent(state) {
  if (state.intent === "STICKER_GEN") return "stickerGen";
  if (state.intent === "IMAGE_GEN") return "imageGen";
  if (state.intent === "WEB_SEARCH") return "webSearch";
  return "directChat";
}

function parseFollowupList(raw = "") {
  if (!raw || typeof raw !== "string") return [];

  const text = raw
    .replace(/^(?:here are|suggestions|follow-?up questions?)[:\-\s]*/i, "")
    .trim();

  const parts = text.includes("|") ? text.split("|") : text.split(/[\r\n]+/);
  const seen = new Set();
  const results = [];

  for (const part of parts) {
    const cleaned = part
      .trim()
      .replace(/^(?:[•\-\*]|\d+[.)])\s*/, "")
      .replace(/^["'`[\]()]+|["'`[\]()]+$/g, "")
      .trim();

    const key = cleaned.toLowerCase();
    if (cleaned.length >= 4 && cleaned.length <= 90 && !seen.has(key)) {
      seen.add(key);
      results.push(cleaned);
    }
    if (results.length >= 3) break;
  }

  return results;
}

function stripTrailingSuggestionsBlock(text) {
  if (!text || typeof text !== "string") {
    return { cleanContent: text || "", extracted: [] };
  }

  const match = text.match(
    /(?:^|\r?\n)\s*(?:💡\s*)?(?:\*{1,2})?(?:Follow-?up\s+)?Suggestions:?(?:\*{1,2})?\s*[\r\n]+((?:(?:[•\-\*]|\d+[.)])\s*[^\r\n]+[\r\n]*)+)\s*$/i,
  );

  if (!match) {
    return { cleanContent: text.trim(), extracted: [] };
  }

  return {
    cleanContent: text.slice(0, match.index).trim(),
    extracted: parseFollowupList(match[1]),
  };
}

async function generateFollowupSuggestions({
  prompt = "",
  answer = "",
  mode = "text",
}) {
  if (mode === "text" && (!answer || !answer.trim())) return [];

  const snippet = String(answer || "").slice(0, 900);
  const systemPrompt =
    "Generate exactly 3 short, specific follow-up suggestions (under 8 words each) strictly based on the assistant's response. Separate them with a pipe character (|). Output ONLY the 3 suggestions separated by |, with no numbering, quotes, emojis, or extra text.";

  const userPrompt =
    mode === "image" || mode === "sticker"
      ? `The user asked to generate a ${mode} with prompt: "${prompt}". Suggest 3 short style or variation refinements for this ${mode}.`
      : `User question: "${prompt}"\n\nAssistant answer:\n"""\n${snippet}\n"""\n\nReturn 3 natural follow-up questions the user might ask next about this exact answer.`;

  const raw = await callFastLlm(userPrompt, systemPrompt);
  return parseFollowupList(raw);
}

async function imageGenNode(state) {
  const imageResult = await generateAiImage(state.prompt, {
    publicBaseUrl: state.publicBaseUrl,
  });
  const suggestions =
    imageResult.type === "image"
      ? await generateFollowupSuggestions({
          prompt: imageResult.content || state.prompt,
          mode: "image",
        })
      : [];

  return {
    finalResult: {
      ...imageResult,
      metaAiSuggestions: suggestions,
      suggestions,
    },
  };
}

async function stickerGenNode(state) {
  const stickerResult = await generateAiSticker(state.prompt, {
    publicBaseUrl: state.publicBaseUrl,
  });
  const suggestions =
    stickerResult.type === "sticker"
      ? await generateFollowupSuggestions({
          prompt: stickerResult.content || state.prompt,
          mode: "sticker",
        })
      : [];

  return {
    finalResult: {
      ...stickerResult,
      metaAiSuggestions: suggestions,
      suggestions,
    },
  };
}

async function webSearchNode(state) {
  const searchData = await searchSearxng(state.prompt);
  return {
    searchResults: searchData.textResults || [],
    searchImages: searchData.imageResults || [],
  };
}

async function directChatNode(state) {
  const personaSuffix = PERSONA_PROMPTS[state.persona] || "";
  const systemPrompt = `${getSystemPromptWithTime()}${personaSuffix}`;

  const { text, provider } = await callLlm({
    systemPrompt,
    prompt: state.prompt,
    chatHistory: state.chatHistory,
  });

  const { cleanContent, extracted } = stripTrailingSuggestionsBlock(text);
  const suggestions =
    provider === "offline-fallback"
      ? []
      : extracted.length > 0
        ? extracted
        : await generateFollowupSuggestions({
            prompt: state.prompt,
            answer: cleanContent,
          });

  return {
    finalResult: {
      type: "text",
      content: cleanContent,
      metaAiSuggestions: suggestions,
      suggestions,
      isMetaAi: true,
    },
  };
}

async function synthesizerNode(state) {
  const { searchResults, searchImages, prompt, chatHistory, persona } = state;
  const personaSuffix = PERSONA_PROMPTS[persona] || "";

  let contextBlock = "";
  if (searchResults && searchResults.length > 0) {
    contextBlock = searchResults
      .map(
        (r, idx) =>
          `[Source ${idx + 1}] ${r.title}\nURL: ${r.url}\nSummary: ${r.snippet}`,
      )
      .join("\n\n");
  }

  const groundedSystemPrompt = `${getSystemPromptWithTime()}${personaSuffix}

You have access to live real-time web search results provided below.
Ground your response accurately on this data:
---
${contextBlock || "No external web results found."}
---

Formatting Guidelines:
1. If the user is asking to search, find, or show a website, official site, service, or tool:
   - Directly state the official website at the very top:
     🔗 **Official Website:** [Website Name](URL)
   - Follow with a concise summary of what the site/technology is.
2. For all general questions, give a direct, factual, and informative answer for WhatsApp.
3. At the end of your response, list 2 to 3 main clickable sources in this format:
   🌐 *Sources:*
   • [Source Title](URL)
4. Do NOT hallucinate URLs; strictly use verified URLs from the search results above.`;

  const { text, provider } = await callLlm({
    systemPrompt: groundedSystemPrompt,
    prompt,
    chatHistory,
  });

  const { cleanContent, extracted } = stripTrailingSuggestionsBlock(text);
  const suggestions =
    provider === "offline-fallback"
      ? []
      : extracted.length > 0
        ? extracted
        : await generateFollowupSuggestions({
            prompt,
            answer: cleanContent,
          });
  const topFiveImages = Array.isArray(searchImages)
    ? searchImages.slice(0, 5)
    : [];

  return {
    finalResult: {
      type: topFiveImages.length > 0 ? "text_with_image" : "text",
      content: cleanContent,
      imageOrVideoUrl: topFiveImages[0]?.imageUrl || null,
      searchImages: topFiveImages,
      metaAiImages: topFiveImages,
      metaAiSuggestions: suggestions,
      suggestions,
      isMetaAi: true,
    },
  };
}

const workflow = new StateGraph(MetaAiState)
  .addNode("router", routerNode)
  .addNode("imageGen", imageGenNode)
  .addNode("stickerGen", stickerGenNode)
  .addNode("webSearch", webSearchNode)
  .addNode("synthesizer", synthesizerNode)
  .addNode("directChat", directChatNode)
  .addEdge(START, "router")
  .addConditionalEdges("router", routeByIntent, {
    imageGen: "imageGen",
    stickerGen: "stickerGen",
    webSearch: "webSearch",
    directChat: "directChat",
  })
  .addEdge("webSearch", "synthesizer")
  .addEdge("synthesizer", END)
  .addEdge("imageGen", END)
  .addEdge("stickerGen", END)
  .addEdge("directChat", END);

const metaAiGraph = workflow.compile();

export async function executeMetaAiWorkflow(
  promptOrInput,
  maybeChatHistory = [],
  maybePersona = "default",
  maybeOptions = {},
) {
  let prompt = "";
  let chatHistory = [];
  let persona = "default";
  let publicBaseUrl = "";

  if (typeof promptOrInput === "object" && promptOrInput !== null) {
    prompt = promptOrInput.prompt || "";
    chatHistory = promptOrInput.chatHistory || maybeChatHistory || [];
    persona = promptOrInput.persona || maybePersona || "default";
    publicBaseUrl = promptOrInput.publicBaseUrl || maybeOptions?.publicBaseUrl || "";
  } else {
    prompt = promptOrInput || "";
    chatHistory = maybeChatHistory || [];
    persona = maybePersona || "default";
    publicBaseUrl = maybeOptions?.publicBaseUrl || "";
  }

  try {
    const finalState = await metaAiGraph.invoke({
      prompt,
      chatHistory,
      persona,
      publicBaseUrl,
    });

    if (finalState?.finalResult) {
      return finalState.finalResult;
    }
  } catch (err) {
    console.error("[LangGraph] Workflow execution error:", err);
  }

  const fallback = await callLlm({
    systemPrompt: getSystemPromptWithTime(),
    prompt: prompt || "Hello",
    chatHistory,
  });

  return {
    type: "text",
    content: fallback.text,
    isMetaAi: true,
  };
}

export default {
  executeMetaAiWorkflow,
};

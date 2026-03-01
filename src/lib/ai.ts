"use client";

const PACKY_BASE_URL = "https://api-slb.packyapi.com/v1";

export interface ChatMessage {
  role: "user" | "assistant" | "system";
  content: string;
}

export interface StreamCallbacks {
  onToken: (token: string) => void;
  onDone: () => void;
  onError: (error: string) => void;
}

export function getStoredApiKey(): string {
  if (typeof window === "undefined") return "";
  return localStorage.getItem("packy_api_key") || "";
}

export function getStoredModel(): string {
  if (typeof window === "undefined") return "";
  return localStorage.getItem("packy_model") || "claude-sonnet-4-5";
}

export function setStoredApiKey(key: string): void {
  localStorage.setItem("packy_api_key", key);
}

export function setStoredModel(model: string): void {
  localStorage.setItem("packy_model", model);
}

export async function streamChat(
  messages: ChatMessage[],
  callbacks: StreamCallbacks
): Promise<void> {
  const apiKey = getStoredApiKey();
  const model = getStoredModel();

  if (!apiKey) {
    callbacks.onError("请先在设置页面配置 API Key");
    return;
  }

  try {
    const response = await fetch(`${PACKY_BASE_URL}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages,
        stream: true,
        max_tokens: 2000,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      callbacks.onError(`API 错误 (${response.status}): ${errorText}`);
      return;
    }

    const reader = response.body?.getReader();
    if (!reader) {
      callbacks.onError("无法读取响应流");
      return;
    }

    const decoder = new TextDecoder();
    let buffer = "";

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() || "";

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || trimmed === "data: [DONE]") continue;
        if (!trimmed.startsWith("data: ")) continue;

        try {
          const json = JSON.parse(trimmed.slice(6));
          const token = json.choices?.[0]?.delta?.content;
          if (token) {
            callbacks.onToken(token);
          }
        } catch {
          // Skip malformed JSON lines
        }
      }
    }

    callbacks.onDone();
  } catch (error) {
    callbacks.onError(
      error instanceof Error ? error.message : "网络请求失败，请检查 API Key 和网络连接"
    );
  }
}

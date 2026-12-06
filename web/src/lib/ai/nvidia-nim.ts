export const NVIDIA_NIM_ENDPOINT =
  "https://integrate.api.nvidia.com/v1/chat/completions";

export const NVIDIA_MODELS = [
  {
    id: "nvidia/nemotron-3.5-lightning-30b-a3b",
    label: "NVIDIA Nemotron 3.5 Lightning 30B",
    badge: "Fast Reasoning",
  },
  {
    id: "mistralai/mistral-large-4-1t-a52b",
    label: "Mistral Large 4",
    badge: "Direct Output",
  },
  {
    id: "nvidia/nemotron-3-ultra-550b-a55b",
    label: "NVIDIA Nemotron 3 Ultra 550B",
    badge: "Deep Strategy",
  },
  {
    id: "nvidia/nemotron-3.5-super-vl-120b-a12b",
    label: "NVIDIA Nemotron 3.5 Super 120B",
    badge: "Enterprise",
  },
] as const;

export type NvidiaModelId = (typeof NVIDIA_MODELS)[number]["id"];

export function isNvidiaConfigured(): boolean {
  return Boolean(process.env.NVIDIA_API_KEY?.trim());
}

export async function runNvidiaCompletion(params: {
  model: string;
  systemPrompt: string;
  userPrompt: string;
  temperature?: number;
  maxTokens?: number;
}): Promise<{ text: string; model: string; live: boolean }> {
  const apiKey = process.env.NVIDIA_API_KEY?.trim();
  if (!apiKey) {
    return {
      live: false,
      model: params.model,
      text: "NVIDIA_API_KEY is not configured in web/.env.local. Deterministic guardrail mode active: verify PO#, tax docs (W-9/COI/GST), and route draft to human approval queue.",
    };
  }

  const res = await fetch(NVIDIA_NIM_ENDPOINT, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: params.model,
      messages: [
        { role: "system", content: params.systemPrompt },
        { role: "user", content: params.userPrompt },
      ],
      temperature: params.temperature ?? 0.35,
      max_tokens: params.maxTokens ?? 1200,
      stream: false,
    }),
  });

  if (!res.ok) {
    const errBody = await res.text().catch(() => "");
    throw new Error(`NVIDIA NIM error (${res.status}): ${errBody.slice(0, 200)}`);
  }

  const json = (await res.json()) as {
    choices?: Array<{ message?: { content?: string; reasoning_content?: string } }>;
  };
  const msg = json.choices?.[0]?.message;
  return {
    live: true,
    model: params.model,
    text: (msg?.content || msg?.reasoning_content || "").trim(),
  };
}

export function streamNvidiaBrainstorm(params: {
  model: string;
  systemPrompt: string;
  userPrompt: string;
}): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  const apiKey = process.env.NVIDIA_API_KEY?.trim();

  return new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (payload: Record<string, unknown>) => {
        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify(payload)}\n\n`)
        );
      };

      if (!apiKey) {
        send({
          error:
            "NVIDIA_API_KEY is not configured in web/.env.local. Add it to enable live NVIDIA NIM streaming.",
        });
        controller.close();
        return;
      }

      try {
        const res = await fetch(NVIDIA_NIM_ENDPOINT, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: params.model,
            messages: [
              { role: "system", content: params.systemPrompt },
              { role: "user", content: params.userPrompt },
            ],
            temperature: 0.4,
            max_tokens: 1400,
            stream: true,
          }),
        });

        if (!res.ok || !res.body) {
          const errText = await res.text().catch(() => "");
          send({
            error: `NVIDIA NIM returned ${res.status}: ${errText.slice(0, 200)}`,
          });
          controller.close();
          return;
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";

          for (const rawLine of lines) {
            const line = rawLine.trim();
            if (!line.startsWith("data:")) continue;
            const dataStr = line.slice(5).trim();
            if (dataStr === "[DONE]") {
              send({ done: true, model: params.model });
              continue;
            }
            try {
              const parsed = JSON.parse(dataStr) as {
                choices?: Array<{
                  delta?: { content?: string; reasoning_content?: string };
                }>;
              };
              const delta = parsed.choices?.[0]?.delta;
              const token = delta?.content ?? delta?.reasoning_content;
              if (token) {
                send({ token });
              }
            } catch {
              // ignore partial keepalive chunks
            }
          }
        }

        send({ done: true, model: params.model });
      } catch (err) {
        send({
          error: err instanceof Error ? err.message : "Streaming connection failed.",
        });
      } finally {
        controller.close();
      }
    },
  });
}

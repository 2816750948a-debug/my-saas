import { z } from "zod";

const aiSchema = z.object({
  prompt: z.string().trim().min(1, "请输入测试内容").max(1000, "单次输入不超过 1000 字"),
});

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "无效的 JSON 请求体" }, { status: 400 });
  }

  const parsed = aiSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message || "参数错误" },
      { status: 400 }
    );
  }

  const apiKey = process.env.AI_API_KEY?.trim();
  const baseUrl = (process.env.AI_BASE_URL?.trim() || "https://api.deepseek.com/v1").replace(/\/$/, "");
  const model = process.env.AI_MODEL?.trim() || "deepseek-chat";
  const encoder = new TextEncoder();

  // 如果配置了真实 AI_API_KEY，则代理上游 OpenAI 兼容流式接口
  if (apiKey) {
    try {
      const upstream = await fetch(`${baseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          stream: true,
          messages: [
            { role: "system", content: "你是一个简洁专业的技术助手，请用中文回复。" },
            { role: "user", content: parsed.data.prompt },
          ],
        }),
      });

      if (!upstream.ok || !upstream.body) {
        const text = await upstream.text();
        return Response.json(
          { error: `上游 AI 接口返回错误 (${upstream.status})：${text.slice(0, 200)}` },
          { status: 502 }
        );
      }

      const reader = upstream.body.getReader();
      const decoder = new TextDecoder();

      const stream = new ReadableStream({
        async start(controller) {
          let buffer = "";
          try {
            while (true) {
              const { done, value } = await reader.read();
              if (done) break;
              buffer += decoder.decode(value, { stream: true });
              const lines = buffer.split("\n");
              buffer = lines.pop() || "";

              for (const line of lines) {
                const trimmed = line.trim();
                if (!trimmed.startsWith("data:")) continue;
                const payload = trimmed.slice(5).trim();
                if (payload === "[DONE]") continue;
                try {
                  const json = JSON.parse(payload);
                  const delta = json.choices?.[0]?.delta?.content;
                  if (delta) {
                    controller.enqueue(encoder.encode(delta));
                  }
                } catch {
                  // 忽略不完整 JSON 分片
                }
              }
            }
          } finally {
            controller.close();
          }
        },
      });

      return new Response(stream, {
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
          "Cache-Control": "no-cache, no-transform",
          "X-AI-Mode": "live",
        },
      });
    } catch (err) {
      return Response.json(
        { error: err instanceof Error ? err.message : "调用上游 AI 接口失败" },
        { status: 502 }
      );
    }
  }

  // 未配置 AI_API_KEY 时：演示真实的 Next.js 服务端流式输出（验证公网流式链路通畅）
  const region = process.env.VERCEL_REGION || "local";
  const reply = [
    `[服务端流式演示模式 · 节点 ${region}]\n`,
    `我已收到你的问题：「${parsed.data.prompt}」。\n\n`,
    `✅ 这条回复由 Next.js Route Handler 通过 HTTP ReadableStream 实时逐字推送，证明你的公网流式代理通道已经完全打通。\n\n`,
    `👉 接入真实大模型只需在 Vercel 环境变量中填入：\n`,
    `• AI_API_KEY（支持 DeepSeek / 硅基流动 / OpenRouter / OpenAI 等）\n`,
    `• AI_BASE_URL（默认 https://api.deepseek.com/v1）\n`,
    `• AI_MODEL（默认 deepseek-chat）`,
  ].join("");

  const chunks = Array.from(reply);
  const stream = new ReadableStream({
    async start(controller) {
      for (let i = 0; i < chunks.length; i += 2) {
        const piece = chunks.slice(i, i + 2).join("");
        controller.enqueue(encoder.encode(piece));
        await new Promise((resolve) => setTimeout(resolve, 25));
      }
      controller.close();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      "X-AI-Mode": "demo",
    },
  });
}

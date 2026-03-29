export async function onRequestPost(context) {
  const { type, count, difficulty } = await context.request.json();

  const diffLabel = {
    beginner: '初級(TOEIC 600分以下)',
    intermediate: '中級(TOEIC 600-800分)',
    advanced: '高級(TOEIC 800分以上)',
  }[difficulty] || '中級';

  const typeLabel = {
    mixed: '文法與單字混合',
    grammar: '純文法',
    vocab: '純單字',
  }[type] || '混合';

  const prompt = `你是一位專業的多益(TOEIC)英語測驗出題老師。請生成 ${count} 題${typeLabel}的多益填空選擇題，難度為${diffLabel}。

每題必須嚴格遵守以下 JSON 格式，直接輸出 JSON array，不要有任何說明文字或 markdown：

[
  {
    "type": "grammar 或 vocab",
    "question": "英文題目，空格用 ----- 表示",
    "options": ["A) 選項一", "B) 選項二", "C) 選項三", "D) 選項四"],
    "answer": 0,
    "explanation": "中文解析，說明為何選此答案"
  }
]

注意：
- answer 為正確答案的 index（0=A, 1=B, 2=C, 3=D）
- 題目要有真實的多益風格（商務情境）
- 四個選項要有適當的干擾性
- 解析要清楚說明文法規則或單字用法
- 請確保 JSON 格式完全正確`;

  try {
    // context.env.ANTHROPIC_API_KEY 從 Cloudflare 環境變數讀取
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': context.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-haiku-4-5-20251001',
        max_tokens: 2048,
        messages: [{ role: 'user', content: prompt }],
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      return new Response(JSON.stringify({ error: data.error?.message || 'API error' }), {
        status: response.status,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const text = data.content.map(b => b.text || '').join('');
    const clean = text.replace(/```json|```/g, '').trim();
    const questions = JSON.parse(clean);

    return new Response(JSON.stringify({ questions }), {
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}

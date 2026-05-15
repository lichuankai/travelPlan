import { useMemo, useState } from "react";
import ReactMarkdown from "react-markdown";
import { DAY_OPTIONS, PACE_OPTIONS, type PaceId } from "./constants";
import { callDeepSeekChat } from "./lib/callDeepSeek";
import { TRAVEL_PLAN_SYSTEM_PROMPT } from "./prompts";
import "./App.css";

function buildUserPrompt(params: {
  places: string[];
  days: number;
  paceLabel: string;
  extra: string;
}): string {
  const placeLine =
    params.places.length === 1
      ? `目的地（单点深度游）：${params.places[0]}`
      : `目的地（多城/多点串联，共 ${params.places.length} 处）：${params.places.join(" → ")}`;
  const extra = params.extra.trim() ? `补充说明：${params.extra.trim()}` : "补充说明：无";
  const foodRule =
    params.places.length === 1
      ? `美食要求：为「${params.places[0]}」推荐恰好 10 项当地美食，每项须含推荐理由与适合场景。`
      : `美食要求：以下每个目的地各推荐恰好 10 项当地美食（共 ${params.places.length} 地 × 10 项）：${params.places.join("、")}；按目的地分节，每项须含推荐理由与适合场景。`;
  return `${placeLine}
游玩天数：${params.days} 日
行程节奏：${params.paceLabel}
${foodRule}
${extra}

请严格按系统要求的 Markdown 结构输出；逐日路线与美食推荐均须写明理由。`;
}

export default function App() {
  const [placeInput, setPlaceInput] = useState("");
  const [places, setPlaces] = useState<string[]>([]);
  const [days, setDays] = useState<(typeof DAY_OPTIONS)[number]>(3);
  const [paceId, setPaceId] = useState<PaceId>("balanced");
  const [extra, setExtra] = useState("");
  const [result, setResult] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const paceLabel = useMemo(
    () => PACE_OPTIONS.find((o) => o.id === paceId)?.label ?? "适中",
    [paceId],
  );

  const addPlace = () => {
    const name = placeInput.trim();
    if (!name) return;
    if (places.some((p) => p === name)) {
      setPlaceInput("");
      return;
    }
    setPlaces((prev) => [...prev, name]);
    setPlaceInput("");
  };

  const removePlace = (name: string) => {
    setPlaces((prev) => prev.filter((p) => p !== name));
  };

  const onPlaceKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      addPlace();
    }
  };

  const onGenerate = async () => {
    if (places.length === 0) {
      setError("请至少添加一个目的地（城市/景区/区域均可）。");
      return;
    }
    setError(null);
    setResult("");
    setLoading(true);
    try {
      const text = await callDeepSeekChat(
        TRAVEL_PLAN_SYSTEM_PROMPT,
        buildUserPrompt({ places, days, paceLabel, extra }),
      );
      setResult(text);
    } catch (e) {
      setError(e instanceof Error ? e.message : "请求失败");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="tp-app">
      <header className="tp-hero">
        <div className="tp-hero-top">
          <a className="tp-back" href="/">
            ← 返回门户
          </a>
        </div>
        <h1 className="tp-title">AI 旅行路线规划</h1>
        <p className="tp-sub">
          选择单个或多个目的地与游玩天数，生成逐日路线（含安排理由）；每个目的地各推荐 10 道当地美食（含推荐理由与适合场景）。
        </p>
      </header>

      <main className="tp-card">
        <section className="tp-section">
          <h2>目的地</h2>
          <p className="tp-hint">可添加 1 个或多个地点；按 Enter 或点「添加」入库。</p>
          <div className="tp-place-row">
            <input
              className="tp-input"
              type="text"
              placeholder="例如：成都、西湖、东京涩谷"
              value={placeInput}
              onChange={(e) => setPlaceInput(e.target.value)}
              onKeyDown={onPlaceKeyDown}
            />
            <button type="button" className="tp-btn tp-btn-secondary" onClick={addPlace}>
              添加
            </button>
          </div>
          {places.length > 0 && (
            <ul className="tp-place-list">
              {places.map((p) => (
                <li key={p} className="tp-place-tag">
                  <span>{p}</span>
                  <button type="button" className="tp-place-remove" onClick={() => removePlace(p)} aria-label={`移除 ${p}`}>
                    ×
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="tp-section">
          <h2>游玩天数</h2>
          <div className="tp-segmented" role="group" aria-label="游玩天数">
            {DAY_OPTIONS.map((n) => (
              <button
                key={n}
                type="button"
                className={`tp-seg-btn ${days === n ? "tp-seg-btn--on" : ""}`}
                onClick={() => setDays(n)}
              >
                {n} 日
              </button>
            ))}
          </div>
        </section>

        <section className="tp-section">
          <h2>行程节奏</h2>
          <div className="tp-chips">
            {PACE_OPTIONS.map((o) => (
              <button
                key={o.id}
                type="button"
                className={`tp-chip ${paceId === o.id ? "tp-chip--on" : ""}`}
                onClick={() => setPaceId(o.id)}
              >
                {o.label}
              </button>
            ))}
          </div>
        </section>

        <section className="tp-section">
          <h2>补充说明（可选）</h2>
          <textarea
            className="tp-textarea"
            rows={4}
            placeholder="例如：带老人小孩、不吃辣、偏好博物馆、预算中等、从机场落地第一天下午开始…"
            value={extra}
            onChange={(e) => setExtra(e.target.value)}
          />
        </section>

        <div className="tp-actions">
          <button type="button" className="tp-btn tp-btn-primary" disabled={loading} onClick={onGenerate}>
            {loading ? "正在规划…" : "生成旅行方案"}
          </button>
        </div>

        {error && (
          <div className="tp-alert" role="alert">
            <strong>出错了：</strong>
            {error}
            <p className="tp-alert-detail">
              开发环境请在项目根或 <code>travelPlan/.env.local</code> 配置 <code>DEEPSEEK_API_KEY</code>，并执行{" "}
              <code>npm run dev</code>。
            </p>
          </div>
        )}

        {result && (
          <section className="tp-result">
            <h2 className="tp-result-title">旅行方案</h2>
            <article className="tp-markdown">
              <ReactMarkdown>{result}</ReactMarkdown>
            </article>
          </section>
        )}
      </main>

      <footer className="tp-footer">
        <small>Powered by DeepSeek · 路线与美食仅供参考，出行前请核对开放信息与交通。</small>
      </footer>
    </div>
  );
}

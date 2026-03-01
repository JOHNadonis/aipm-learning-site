"use client";

import { useState, useEffect } from "react";
import { getStoredApiKey, getStoredModel, setStoredApiKey, setStoredModel } from "@/lib/ai";

const SUGGESTED_MODELS = [
  { id: "claude-sonnet-4-5", label: "Claude Sonnet 4.5", desc: "推荐，中文对话质量高" },
  { id: "claude-opus-4-5", label: "Claude Opus 4.5", desc: "最强，适合复杂题目" },
  { id: "gpt-4o", label: "GPT-4o", desc: "OpenAI旗舰模型" },
  { id: "gpt-4o-mini", label: "GPT-4o Mini", desc: "快速，成本低" },
  { id: "gpt-5.2", label: "GPT-5.2", desc: "文档中的Codex模型" },
];

export default function SettingsForm() {
  const [apiKey, setApiKey] = useState("");
  const [model, setModel] = useState("claude-sonnet-4-5");
  const [customModel, setCustomModel] = useState("");
  const [saved, setSaved] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; msg: string } | null>(null);

  useEffect(() => {
    setApiKey(getStoredApiKey());
    const storedModel = getStoredModel();
    const isBuiltIn = SUGGESTED_MODELS.some((m) => m.id === storedModel);
    if (isBuiltIn || !storedModel) {
      setModel(storedModel || "claude-sonnet-4-5");
    } else {
      setModel("custom");
      setCustomModel(storedModel);
    }
  }, []);

  const handleSave = () => {
    const finalModel = model === "custom" ? customModel : model;
    setStoredApiKey(apiKey.trim());
    setStoredModel(finalModel.trim());
    setSaved(true);
    setTestResult(null);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleTest = async () => {
    const key = apiKey.trim();
    const finalModel = model === "custom" ? customModel : model;
    if (!key) {
      setTestResult({ ok: false, msg: "请先输入 API Key" });
      return;
    }
    setTesting(true);
    setTestResult(null);
    try {
      const res = await fetch("https://api-slb.packyapi.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${key}`,
        },
        body: JSON.stringify({
          model: finalModel,
          messages: [{ role: "user", content: "Reply: OK" }],
          max_tokens: 10,
        }),
      });
      if (res.ok) {
        setTestResult({ ok: true, msg: "✅ 连接成功！API Key 有效，模型响应正常" });
      } else {
        const text = await res.text();
        setTestResult({ ok: false, msg: `❌ 请求失败 (${res.status}): ${text.slice(0, 150)}` });
      }
    } catch (e) {
      setTestResult({ ok: false, msg: `❌ 网络错误: ${e instanceof Error ? e.message : "未知错误"}` });
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-6 py-10">
      <h1 className="text-2xl font-bold text-[#1d1d1f] mb-2">AI 助手配置</h1>
      <p className="text-sm text-[#6e6e73] mb-8">
        配置 PackyAPI 的密钥和模型，用于驱动 4 个 AI 学习助教
      </p>

      {/* API Key */}
      <div className="mb-8">
        <label className="block text-sm font-semibold text-[#1d1d1f] mb-2">
          PackyAPI Key
        </label>
        <p className="text-xs text-[#6e6e73] mb-3">
          从{" "}
          <a href="https://www.packyapi.com" target="_blank" rel="noopener noreferrer"
            className="text-[#0071e3] hover:underline">
            packyapi.com
          </a>{" "}
          控制台获取 API 令牌。Key 仅保存在浏览器本地，不会上传任何服务器。
        </p>
        <input
          type="password"
          value={apiKey}
          onChange={(e) => setApiKey(e.target.value)}
          placeholder="sk-..."
          className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-[#f5f5f7] focus:bg-white focus:border-[#0071e3] focus:ring-2 focus:ring-[#0071e3]/20 outline-none text-sm transition-all font-mono"
        />
      </div>

      {/* Model selection */}
      <div className="mb-8">
        <label className="block text-sm font-semibold text-[#1d1d1f] mb-2">AI 模型</label>
        <div className="space-y-2">
          {SUGGESTED_MODELS.map((m) => (
            <label key={m.id}
              className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all
                ${model === m.id ? "border-[#0071e3] bg-blue-50" : "border-gray-200 hover:border-gray-300 bg-white"}`}
            >
              <input type="radio" name="model" value={m.id}
                checked={model === m.id} onChange={() => setModel(m.id)}
                className="text-[#0071e3] accent-[#0071e3]" />
              <div>
                <div className="text-sm font-medium text-[#1d1d1f]">{m.label}</div>
                <div className="text-xs text-[#6e6e73]">{m.desc}</div>
              </div>
            </label>
          ))}

          <label className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all
            ${model === "custom" ? "border-[#0071e3] bg-blue-50" : "border-gray-200 hover:border-gray-300 bg-white"}`}
          >
            <input type="radio" name="model" value="custom"
              checked={model === "custom"} onChange={() => setModel("custom")}
              className="text-[#0071e3] accent-[#0071e3]" />
            <div className="flex-1">
              <div className="text-sm font-medium text-[#1d1d1f] mb-1">自定义模型</div>
              {model === "custom" && (
                <input type="text" value={customModel}
                  onChange={(e) => setCustomModel(e.target.value)}
                  placeholder="输入模型名称，如 deepseek-chat"
                  className="w-full px-3 py-1.5 rounded-lg border border-gray-200 bg-white focus:border-[#0071e3] focus:outline-none text-sm"
                  onClick={(e) => e.stopPropagation()} />
              )}
            </div>
          </label>
        </div>
      </div>

      {/* Test result */}
      {testResult && (
        <div className={`mb-4 p-3 rounded-xl text-sm ${
          testResult.ok
            ? "bg-green-50 text-green-800 border border-green-200"
            : "bg-red-50 text-red-800 border border-red-200"
        }`}>
          {testResult.msg}
        </div>
      )}

      {/* Buttons */}
      <div className="flex items-center gap-3">
        <button onClick={handleSave}
          className="px-6 py-2.5 bg-[#0071e3] text-white text-sm font-medium rounded-xl hover:bg-[#0077ed] transition-colors">
          {saved ? "✓ 已保存" : "保存配置"}
        </button>
        <button onClick={handleTest} disabled={testing}
          className="px-6 py-2.5 bg-[#f5f5f7] text-[#1d1d1f] text-sm font-medium rounded-xl hover:bg-[#e8e8ed] transition-colors disabled:opacity-50">
          {testing ? "测试中..." : "测试连接"}
        </button>
      </div>

      <p className="text-xs text-[#86868b] mt-4">
        🔒 API Key 保存在浏览器 localStorage，不会传输到任何第三方服务器
      </p>
    </div>
  );
}

---
title: "Exploring Plan Space Conversation"
authors: "Guilhem Fouilhé, Rebecca Eifler, Antonin Poché, Sylvie Thiébaux, Nicholas Asher"
year: 2026
category: "product"
importance: "recommended"
oneLiner: "用对话探索规划空间，而不是直接给用户一个"最优解"。"
---

# Exploring Plan Space Conversation

> **原标题**：Exploring Plan Space Conversation
> **作者**：Guilhem Fouilhé, Rebecca Eifler, Antonin Poché, Sylvie Thiébaux, Nicholas Asher
> **发表年份**：2026
> **论文链接**：https://arxiv.org/abs/2603.02070

---

**痛点定义** AI 规划系统给出"最优计划"后，用户无法理解为什么这样规划、有没有其他选择、trade-off 在哪——黑盒决策让人类无法参与。

**前人困境**
- 传统规划系统只输出一个计划，不解释推理过程
- 模板化解释（template-based）僵硬，无法应对用户的个性化问题
- 用户想问"为什么不能这样做"时，系统答不上来
- 规划空间巨大，人类无法直接浏览所有可能性

## INSIGHT

**核心直觉** 把 LLM 当成"规划空间导游"——用户用自然语言提问，LLM 翻译成规划查询，再把结果翻译回人话。

**关键步骤**
1. **Multi-agent LLM 架构** 一个 agent 理解用户意图，一个 agent 查询规划器，一个 agent 生成解释——分工协作，避免单个 LLM 搞不定复杂任务
2. **Goal-conflict explanation** 当用户问"为什么不能同时做 A 和 B"，系统能识别目标冲突并解释 trade-off

## DELTA

**vs SOTA**
- 传统模板解释: 只能回答预设问题，用户体验僵硬
- 本文 LLM 对话: 用户可以自由提问，系统动态生成解释
- 用户研究显示: LLM 对话式解释显著提升用户理解和满意度

**新拼图**
- 首次提出"规划空间对话式探索"范式
- 证明 LLM 可以作为规划系统和人类之间的"翻译层"
- 提供了 multi-agent 架构设计模式，可扩展到其他解释框架

## CRITIQUE

**隐形假设**
- 假设 LLM 能准确理解规划术语（但 LLM 可能幻觉）
- 假设用户会用自然语言提问（但有些问题可能无法用语言表达）
- 假设规划器能快速生成替代方案（但复杂问题可能超时）
- 假设对话历史能维持一致性（但长对话可能丢失上下文）

**未解之谜**
- LLM 幻觉问题: 如何保证解释的正确性？
- 计算成本: 每次对话都要调用规划器，能否实时响应？
- 可扩展性: 能否处理超大规模规划问题（数千个动作）？
- 用户引导: 如何帮助用户问出"好问题"？

## LOGIC FLOW

```
Problem: 用户无法理解 AI 规划决策
   |
   v
Observation: 用户想通过对话探索规划空间
   |
   v
Insight: LLM 可以当"规划空间导游"
   |
   v
Method: Multi-agent LLM 架构
   |
   +---> Agent 1: 理解用户意图
   |
   +---> Agent 2: 查询规划器（生成替代方案）
   |
   +---> Agent 3: 生成自然语言解释
   |
   +---> 维护对话上下文
   |
   v
Result: 用户可以自由提问，理解 trade-off
   |
   v
Validation: 用户研究证明优于模板解释
```

## NAPKIN SKETCH

```
传统规划系统（黑盒）:

  User --> [Planning System] --> "Here is THE plan"
                |
                v
           User confused


本文系统（对话式）:

  User: "Why not do A and B together?"
    |
    v
  LLM Agent 1: Parse intent --> "goal conflict query"
    |
    v
  LLM Agent 2: Query planner --> Find conflicting goals
    |
    v
  LLM Agent 3: Generate explanation
    |
    v
  "A and B conflict because X. You can either:
   - Do A first, then B (cost: +10)
   - Do B first, then A (cost: +15)
   - Skip B and focus on A (cost: +5)"
    |
    v
  User: "OK, let's do A first. What if I also want C?"
    |
    v
  [Conversation continues...]
```


---

## 延伸阅读

- 相关论文待补充

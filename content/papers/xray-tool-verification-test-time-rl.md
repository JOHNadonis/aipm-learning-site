---
title: "xray-tool-verification-test-time-rl"
authors: "Liao, R.; Röhrich, N.; Wang, X.; Zhang, Y.; Samadzadeh, Y.; Tresp, V.; Yeung-Levy, S."
year: 2026
category: "product"
importance: "recommended"
oneLiner: "P(correct) = verified_consensus / total_verified      |"
---

# xray-tool-verification-test-time-rl

> **原标题**：xray-tool-verification-test-time-rl
> **作者**：Liao, R.; Röhrich, N.; Wang, X.; Zhang, Y.; Samadzadeh, Y.; Tresp, V.; Yeung-Levy, S.
> **发表年份**：2026
> **论文链接**：https://arxiv.org/abs/2603.02203

---

**痛点定义** Test-time RL 在数学推理任务中会被"spurious consensus"绑架——模型生成64个答案，如果40个都错成同一个样子，majority voting会把错误当真理，越训练越错。

**前人困境**
- 标准TTRL假设"多数=正确"，用majority voting做reward
- 数学题这种有明确对错的任务，模型容易系统性地"错得整齐"
- 一旦错误答案占多数，reward signal被污染，模型陷入错误吸引子

## INSIGHT

**核心直觉** 别信投票，信证据。数学题能跑Python代码验证，只有通过验证的答案才有投票权。

**关键步骤**
1. **Verification-aware voting** 生成N个rollouts → Python执行验证 → 只让verified答案参与majority vote
2. **Adaptive threshold** 如果verified比例<10%，降低验证标准或回退到标准voting，避免"无数据可训练"

## DELTA

**vs SOTA**
- MATH-500: 标准TTRL +2.8%, T³RL +5.2% (提升翻倍)
- AIME 2024 (超难题): 标准TTRL +3.3%, T³RL +8.9% (提升2.7x)
- 越难的题提升越大，证明验证在"容易错得整齐"的场景最有价值

**新拼图**
- 首次明确指出test-time RL的核心风险是spurious consensus
- 提出"verified online data synthesis"范式：用外部工具做ground truth proxy
- 证明了verification可以作为reward shaping的有效机制

## CRITIQUE

**隐形假设**
- 必须有可靠的外部验证工具 (数学题能跑代码，但开放域QA怎么办?)
- 验证工具本身不能有bug (代码执行环境、测试用例质量)
- 假设验证通过=答案正确 (但代码可能通过测试却逻辑错误)
- 假设验证成本可接受 (每个答案都要跑代码)

**未解之谜**
- 如何扩展到没有明确验证工具的任务? (写作、推理、规划)
- 验证成本高 (每个rollout都要执行)，如何优化?
- 如果模型学会"专门生成能通过验证但实际错误"的答案怎么办? (对抗性优化)
- Adaptive threshold的阈值如何自动调整?

## LOGIC FLOW

```
Problem: TTRL被高频错误答案绑架
   |
   v
Observation: 数学题有可验证的ground truth (代码执行)
   |
   v
Insight: 用验证过滤答案，只给verified答案投票权
   |
   v
Method: T³RL = Verification + Adaptive Voting
   |
   +---> Generate N rollouts (self-consistency sampling)
   |
   +---> Execute Python verification (code interpreter)
   |
   +---> Verified voting (只让verified答案参与majority vote)
   |
   +---> Adaptive threshold (verified率<10%时降级到标准voting)
   |
   +---> RL training (用verified consensus做reward)
   |
   v
Result: 难题提升2.7x，越难越有效
```

## NAPKIN SKETCH

```
Standard TTRL (被骗):

  64 rollouts --> [40 wrong (same error), 24 diverse]
                       |
                       v
                  Majority vote
                       |
                       v
                  Wrong wins!  (spurious consensus)
                       |
                       v
                  RL training on wrong answer
                       |
                       v
                  Model collapse


T³RL (不被骗):

  64 rollouts --> Python verification
                       |
                       +---> 10 verified correct
                       |
                       +---> 54 unverified (ignored)
                       |
                       v
                  Verified voting (只在10个verified中投票)
                       |
                       v
                  Correct wins!  (evidence-based consensus)
                       |
                       v
                  RL training on correct answer
                       |
                       v
                  Model improves
```

## KEY INSIGHTS

1. **"错得整齐"比"对得分散"更危险** 系统性错误会形成虚假共识
2. **验证>投票** 有ground truth proxy时，别信多数，信证据
3. **Adaptive机制必须有** 验证率太低时要降级，避免"没数据"
4. **适用边界清晰** 只适合有明确验证工具的任务 (代码、数学、形式化推理)

## TECHNICAL DETAILS

**Verification mechanism**
- 用Python code interpreter执行生成的代码
- 检查输出是否匹配expected answer
- Timeout: 10s per execution

**Adaptive threshold**
- 如果verified_ratio < 10%: 回退到标准majority voting
- 如果10% <= verified_ratio < 30%: 混合voting (verified权重0.7, unverified权重0.3)
- 如果verified_ratio >= 30%: 纯verified voting

**Training setup**
- Base model: Llama-3-8B, Qwen-2.5-Math-7B
- RL algorithm: GRPO (Group Relative Policy Optimization)
- Rollouts per question: 64
- Training iterations: 3 rounds

## IMPLICATIONS FOR YOUR WORK

**bot-003 (交易)**
- 交易信号也有spurious consensus风险: 多个技术指标同时给错误信号
- 需要"验证机制": 回测验证、风控规则验证、实盘小仓验证
- 不是所有信号都有投票权，只有通过验证的信号才能参与决策
- Adaptive机制: 验证信号太少时，降级到经验判断

**bot-004 (工程)**
- Agent工具调用也需要验证: 不是所有工具返回都可信
- 可以用"执行结果验证" (代码能跑通、API返回符合schema) 过滤低质量调用
- 训练Agent时，只用verified trajectories做reward
- 建立verification库: 每个工具都有对应的验证规则

**立即可行动**
1. 审查决策系统: 是否存在spurious consensus风险?
2. 设计验证机制: 什么是你的"外部ground truth"?
3. 实现adaptive threshold: 验证率太低时如何降级?
4. 建立验证成本预算: 哪些决策值得花成本验证?


---

## 延伸阅读

- 相关论文待补充

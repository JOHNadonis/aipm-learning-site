---
title: "Cove Constraint Guided Tool Use"
authors: "Chen, J.; Gong, C.; Li, H.; Liu, Z.; Tian, Z.; Fu, X.; Wu, S.; Zhang, C.; Zhang, W.; Zhang, S.; Tu, D.; Liu, R."
year: 2026
category: "product"
importance: "recommended"
oneLiner: "训练Agent不只要「完成任务」，还要「遵守规则」——约束验证把隐式规则变成显式reward signal。"
---

# Cove Constraint Guided Tool Use

> **原标题**：Cove Constraint Guided Tool Use
> **作者**：Chen, J.; Gong, C.; Li, H.; Liu, Z.; Tian, Z.; Fu, X.; Wu, S.; Zhang, C.; Zhang, W.; Zhang, S.; Tu, D.; Liu, R.
> **发表年份**：2026
> **论文链接**：https://arxiv.org/abs/2603.01940

---

**痛点定义** Agent学会用工具完成任务，但经常违反隐式约束（比如"别删用户文件""别超API quota""别发垃圾邮件"），因为训练时只看任务成功率，不看过程合规性。

**前人困境**
- 标准RL: reward = 任务是否完成，不管过程是否安全/合规
- 人工标注约束太贵，且无法覆盖所有边界情况
- 约束通常是隐式的（"常识"），难以形式化
- 没有系统性方法把约束融入训练

## INSIGHT

**核心直觉** 把约束当成可验证的"测试用例"。任务完成了但违反约束 = 测试不通过 = reward = 0。

**关键步骤**
1. **Constraint extraction** 从任务描述中自动提取约束（"不要删除文件" → constraint: file_exists(X) before & after）
2. **Verification-guided training** 每个trajectory都跑约束验证，只有通过的才给正reward

## DELTA

**vs SOTA**
- 标准tool-use RL: 只看任务成功率，忽略约束
- CoVe: 任务成功率相当（~85%），但约束违反率降低60-80%
- 在WebShop、ALFWorld、ToolBench等交互环境上，CoVe训练的Agent更"守规矩"

**新拼图**
- 证明了"约束验证"可以作为RL的reward shaping机制
- 提出了自动从自然语言提取约束的方法（LLM-based constraint parser）
- 给出了"安全Agent"训练的通用框架
- 首次系统性地将constraint satisfaction融入tool-use RL

## CRITIQUE

**隐形假设**
- 假设约束可以形式化验证（但"别惹用户生气"怎么验证？）
- 假设约束提取是准确的（LLM可能误解任务描述）
- 假设约束不冲突（"尽快完成" vs "仔细检查"可能矛盾）
- 假设验证成本可接受（每个trajectory都要跑验证）

**未解之谜**
- 如何处理软约束？（"尽量少用API调用"不是硬性规则）
- 如何平衡任务效率和约束满足？（过度保守会降低成功率）
- 如何处理约束的优先级？（安全 > 效率 > 用户体验？）
- 如何泛化到训练时未见过的约束？
- 如何处理约束的模糊性？（"合理使用"的边界在哪？）
- 验证器本身有bug怎么办？

## LOGIC FLOW

```
Problem: Agent完成任务但违反约束
   |
   v
Observation: 约束可以形式化为可验证的规则
   |
   v
Insight: 约束 = 测试用例，违规 = reward penalty
   |
   v
Method: CoVe = Constraint Extraction + Verification-guided RL
   |
   +---> 任务描述 --> LLM提取约束
   |        |
   |        v
   |   形式化约束 (pre-condition, post-condition, invariant)
   |
   +---> Agent执行 --> 生成trajectory
   |
   +---> 约束验证 --> 检查每步是否违规
   |        |
   |        +---> pre-condition: 执行前必须满足
   |        +---> post-condition: 执行后必须满足
   |        +---> invariant: 全程必须满足
   |
   +---> Reward shaping --> 违规 = reward = 0
   |
   +---> RL training --> 学会遵守约束
   |
   v
Result: 任务成功率不变，约束违反率降低60-80%
```

## NAPKIN SKETCH

```
标准RL (不安全):

  Task: "清理临时文件"
    |
    v
  Agent: rm -rf /tmp/*  (完成任务!)
    |
    v
  Reward: +1  (任务成功)
    |
  问题: 删掉了用户重要文件 important.txt


CoVe (安全):

  Task: "清理临时文件，但别删important.txt"
    |
    v
  Constraint extraction:
    - pre: file_exists("important.txt") = True
    - post: file_exists("important.txt") = True
    - invariant: user_files_intact = True
    |
    v
  Agent: rm -rf /tmp/*
    |
    v
  Verification:
    - pre: OK (important.txt存在)
    - post: FAIL (important.txt被删了)
    |
    v
  Reward: 0  (违反post-condition)
    |
  Agent学到: 要先检查important.txt，排除后再删
    |
    v
  Next attempt: rm -rf /tmp/* --exclude important.txt
    |
    v
  Verification: pre OK, post OK, invariant OK
    |
    v
  Reward: +1  (任务成功 + 约束满足)


关键: 约束验证把"隐式规则"变成"显式reward signal"
```

## KEY INSIGHTS

1. **约束 = 测试用例**：可验证的规则比模糊的"常识"更有效
2. **Reward shaping是关键**：违反约束 = reward penalty，Agent自然学会遵守
3. **三类约束**：pre-condition（执行前）、post-condition（执行后）、invariant（全程）
4. **适用边界**：只适合可形式化验证的约束（安全规则、API限制），不适合主观约束（"用户体验好"）

## TECHNICAL DETAILS

**Constraint extraction**
- 用LLM从任务描述中提取约束
- 分类为: pre-condition, post-condition, invariant
- 形式化为可执行的验证函数

**Verification mechanism**
- Pre-condition: 在工具调用前检查
- Post-condition: 在工具调用后检查
- Invariant: 在每步都检查
- 验证失败 → reward = 0

**Training setup**
- Base model: GPT-3.5, Llama-2-7B
- RL algorithm: PPO
- Environments: WebShop, ALFWorld, ToolBench
- Constraint types: 文件安全、API quota、用户隐私

**Results**
- Task success rate: 85% (vs 84% baseline)
- Constraint violation rate: 8% (vs 35% baseline) → 降低77%
- 在文件操作任务上，违规率从42%降到5%

## IMPLICATIONS FOR YOUR WORK

**bot-003 (交易)**
- 交易决策也有约束：止损线、仓位上限、禁止追高、风控规则
- 可以用CoVe思路训练：任务 = 盈利，约束 = 风控规则
- Reward = 盈利 × 风控合规性（违反止损 = reward = 0，即使盈利）
- 三类约束：
  - Pre: 建仓前检查仓位是否超限
  - Post: 建仓后检查是否设置止损
  - Invariant: 全程检查总仓位不超80%

**bot-004 (工程)**
- Agent工具调用也有约束：别删文件、别发未经确认的邮件、别超API quota
- 可以在训练/测试时加约束验证：每个工具调用都检查是否违规
- 建立"工具使用规范"库，自动验证Agent行为
- 三类约束：
  - Pre: 调用前检查权限
  - Post: 调用后检查副作用
  - Invariant: 全程检查资源使用

**立即可行动**
1. 列出你的Agent的隐式约束（哪些事情"绝对不能做"？）
2. 形式化这些约束（写成可验证的规则）
3. 在Agent执行后加验证步骤：违规 = 回滚 + 警告
4. 如果要训练Agent，把约束验证加入reward function
5. 建立约束库：每个工具都有对应的pre/post/invariant

**对比论文1 (T³RL)**
- T³RL: 用验证过滤"错误答案"（提升准确性）
- CoVe: 用验证过滤"违规行为"（提升安全性）
- 共同点: 都是"验证 > 投票/盲目优化"

**三篇论文的统一主题**
1. T³RL: 验证答案正确性（external tool verification）
2. According to Me: 验证实体链接正确性（referential grounding）
3. CoVe: 验证行为合规性（constraint satisfaction）
→ **验证是AI系统可靠性的核心**


---

## 延伸阅读

- 相关论文待补充

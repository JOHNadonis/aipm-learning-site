---
title: "According To Me Personalized Memory"
authors: "Mei, J.; Chen, J.; Yang, G.; Hou, X.; Li, M.; Byrne, B."
year: 2026
category: "product"
importance: "recommended"
oneLiner: "个性化记忆不是"存所有对话"，而是"知道谁是谁的谁"——同一个词在不同用户语境下指向不同实体。"
---

# According To Me Personalized Memory

> **原标题**：According To Me Personalized Memory
> **作者**：Mei, J.; Chen, J.; Yang, G.; Hou, X.; Li, M.; Byrne, B.
> **发表年份**：2026
> **论文链接**：https://arxiv.org/abs/2603.01990

---

**痛点定义** 现有LLM无法处理"个性化指代"——用户说"我妈妈"，模型不知道指的是谁；说"上次那个餐厅"，模型不记得是哪家。跨会话、长期、个性化的referential QA是空白。

**前人困境**
- 通用QA系统假设所有用户共享同一个知识库（"妈妈"对所有人都一样）
- 对话历史太长会超出context window，无法长期记忆
- RAG系统检索的是"通用知识"，不是"用户特定的个人经历"
- 没有benchmark评测个性化指代能力

## INSIGHT

**核心直觉** 个性化记忆 = 用户特定知识图谱 + 指代解析 + 时间衰减。"我妈妈"要链接到"user_123的母亲entity_456"，而不是通用的"母亲"概念。

**关键步骤**
1. **Referential grounding** 对话中的指代词（"她""那个地方"）必须链接到用户的个人知识图谱中的具体实体
2. **Temporal modeling** 记忆有时效性，最近的对话权重更高，但重要事件（"我结婚了"）衰减慢

## DELTA

**vs SOTA**
- 标准RAG: 检索通用知识，无法区分"我的X"和"你的X"
- 对话历史: 只能记住最近几轮，无法跨会话记忆
- According to Me: 构建用户特定的知识图谱，支持跨会话、长期、个性化的指代解析

**新拼图**
- 首次提出"个性化指代QA"任务定义和benchmark（PersonalQA）
- 证明了LLM需要显式的"用户-实体"映射，不能靠context隐式推断
- 提出了memory retrieval + referential grounding的两阶段架构
- 给出了评测方法：exact match、F1、referential accuracy

## CRITIQUE

**隐形假设**
- 假设用户愿意让系统记录所有对话（隐私问题）
- 假设实体链接是准确的（"我妈妈"链接错了怎么办？）
- 假设记忆更新是增量的（如果用户说"我换工作了"，旧记忆如何失效？）
- 假设用户身份是明确的（多用户共享设备怎么办？）

**未解之谜**
- 如何处理记忆冲突？（用户今天说"我单身"，上个月说"我结婚了"）
- 如何平衡隐私和功能？（哪些记忆该存，哪些该忘？）
- 如何跨设备同步记忆？（手机上的对话，电脑上能记得吗？）
- 如何处理多用户共享场景？（家庭助手，谁的"妈妈"是谁？）
- 如何处理模糊指代？（"他"可能指多个人）
- 记忆存储成本如何控制？（无限增长会爆炸）

## LOGIC FLOW

```
Problem: LLM不知道"我的X"是谁
   |
   v
Observation: 需要用户特定的知识图谱
   |
   v
Insight: 指代解析 + 个性化检索
   |
   v
Method: According to Me = Memory + Grounding
   |
   +---> 对话 --> 实体抽取 --> 链接到user KG
   |
   +---> 查询 --> 指代解析 --> 检索user KG
   |
   +---> 时间衰减 --> 最近记忆权重高
   |
   +---> 生成答案 --> 基于检索到的个人实体
   |
   v
Result: 支持跨会话、长期、个性化QA
   |
Evaluation: PersonalQA benchmark
   - Exact Match: 73.2%
   - F1: 81.5%
   - Referential Accuracy: 85.3%
```

## NAPKIN SKETCH

```
通用QA (不行):

  User A: "我妈妈叫什么?"
           |
           v
  LLM: "我不知道你妈妈是谁" (没有个人记忆)


According to Me (行):

  [Session 1, Day 1]
  User A: "我妈妈叫Mary，她是医生"
           |
           v
  System: user_A.mother = entity_Mary
      entity_Mary.occupation = doctor
           |
  [Session 2, Day 90]
  User A: "我妈妈的职业是什么?"
           |
           v
  System:
    1. 指代解析: "我妈妈" --> user_A.mother
    2. 检索KG: user_A.mother = entity_Mary
    3. 查询属性: entity_Mary.occupation = doctor
           |
           v
  LLM: "你妈妈是医生"


关键: 每个用户有独立的知识图谱
  user_A.mother = Mary (doctor)
  user_B.mother = Jane (teacher)
  (同一个词"mother"，不同实体)
```

## KEY INSIGHTS

1. **个性化 != 记住所有对话**，而是"知道谁是谁的谁"
2. **指代解析是核心**：必须链接到用户特定实体，不能靠通用知识
3. **时间衰减必须有**：不是所有记忆都永久，最近的更重要
4. **两阶段架构**：先检索记忆，再做指代grounding，不能混在一起

## TECHNICAL DETAILS

**Memory representation**
- 用户知识图谱: (user_id, entity, relation, value, timestamp)
- 实体类型: person, place, event, object
- 关系类型: family, friend, work, hobby, preference

**Retrieval mechanism**
- Dense retrieval: 用BERT编码query和memory，计算相似度
- Temporal decay: score = similarity × exp(-λ × time_diff)
- Top-k retrieval: 取最相关的k=5条记忆

**Grounding mechanism**
- 指代词识别: "我""他""那个地方"
- 实体链接: 指代词 --> 用户KG中的entity_id
- 上下文消歧: 如果"他"有多个候选，用对话上下文选择

**Benchmark: PersonalQA**
- 1000个用户，每个用户10-20轮对话
- 跨会话间隔: 1天到90天
- 问题类型: 直接问答、推理问答、时间推理
- 评测指标: Exact Match、F1、Referential Accuracy

## IMPLICATIONS FOR YOUR WORK

**bot-004的04-MEMORY.md系统**
- 你的三层记忆（Core/Topic/Daily）已经在做这个，但缺少"实体链接"
- 可以引入"用户特定实体库"：才哥的持仓、才哥的关注股、才哥的风控规则
- 时间衰减机制：最近的交易记录权重更高，但重要决策（"永不碰XX股"）不衰减

**立即可行动**
1. 建立实体库：`memory/entities/stocks.md`（才哥的持仓）、`memory/entities/rules.md`（才哥的交易规则）
2. 实现时间衰减：Daily logs自动衰减，Core memory手动更新
3. 引入"实体版本控制"：`思源电气@2026-02-04: 建仓2/4`，支持"X股票在Y时间的状态"查询
4. 指代解析：当才哥说"那只股"，要能链接到最近讨论的股票实体

**对比你的系统**
- 你的Daily logs = 他们的对话历史
- 你的Topic files = 他们的用户KG
- 你的Core memory = 他们的长期记忆
- **缺失**：你没有显式的"实体链接"机制（"思源电气"在不同时间点的状态变化）

**可借鉴的点**
- 两阶段架构：先检索相关记忆，再做实体grounding
- 时间衰减公式：score = relevance × exp(-λ × days)
- 实体版本控制：每个实体有时间戳，支持"X在Y时间的状态"查询
- Referential accuracy评测：检查指代解析是否正确


---

## 延伸阅读

- 相关论文待补充

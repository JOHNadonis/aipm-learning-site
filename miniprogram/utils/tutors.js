// AI 导师配置 - 从 Next.js 版本迁移（精简 systemPrompt）

const TUTORS = [
  {
    id: 'socrates',
    name: '2σ苏格拉底导师',
    icon: '🎓',
    description: '主动提问，根据你的回答校准难度，达到80%掌握才推进',
    color: 'blue',
  },
  {
    id: 'examiner',
    name: '闭卷考官',
    icon: '📝',
    description: '出题→等答→评分→讲解，检索练习巩固记忆',
    color: 'purple',
  },
  {
    id: 'coach',
    name: '面试教练',
    icon: '💼',
    description: 'STAR框架深度追问，模拟真实面试，逼出知识边界',
    color: 'green',
  },
  {
    id: 'explainer',
    name: '概念解析师',
    icon: '💡',
    description: '费曼技巧：类比→对比→数字感知，直到你能教给别人',
    color: 'orange',
  },
];

const DEFAULT_TUTOR_ID = 'socrates';

function getTutorById(id) {
  return TUTORS.find(t => t.id === id);
}

module.exports = { TUTORS, DEFAULT_TUTOR_ID, getTutorById };

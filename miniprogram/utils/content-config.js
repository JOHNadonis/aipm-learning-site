// 课程配置 - 从 Next.js 版本迁移

const MODULE_CONFIG = {
  M1: { title: '规范体系', color: 'blue', description: 'GB50174 / TIA-942 / Uptime Tier 三套规范全解' },
  M2: { title: '电气系统', color: 'orange', description: '供电架构 / UPS / HVDC / 柴发 / 高密度供电' },
  M3: { title: '制冷系统', color: 'cyan', description: '制冷原理 / 液冷技术 / PUE 测算与优化' },
  M4: { title: '弱电深化', color: 'purple', description: '综合布线 / 动环监控 / 安防消防 / DCIM' },
  M5: { title: '机房规划', color: 'green', description: '功能分区 / 承重核算 / PUE 能效 / 智算中心特殊规划' },
  M6: { title: '查漏补缺', color: 'yellow', description: '知识体系总图 / 平谷项目复盘 / 薄弱环节专项突破' },
  M7: { title: '面试冲刺', color: 'red', description: '闭卷笔试 / 结构化面试 / 综合终考与答辩' },
};

const MODULE_ICONS = {
  M1: '📋', M2: '⚡', M3: '❄️',
  M4: '🔌', M5: '🏗️', M6: '🔍', M7: '🎯',
};

module.exports = { MODULE_CONFIG, MODULE_ICONS };

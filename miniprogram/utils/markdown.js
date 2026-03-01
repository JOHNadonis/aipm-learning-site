// 简易 Markdown → 小程序 rich-text nodes 转换器
// 支持: h1-h4, bold, italic, code, codeblock, list, table, blockquote, hr, link, image

function parseMarkdown(md) {
  if (!md) return [];
  const lines = md.split('\n');
  const nodes = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    // 空行
    if (!line.trim()) { i++; continue; }

    // 代码块
    if (line.trim().startsWith('```')) {
      const lang = line.trim().slice(3).trim();
      const codeLines = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      i++; // skip closing ```
      nodes.push({ type: 'code', lang, content: codeLines.join('\n') });
      continue;
    }

    // 标题
    const hMatch = line.match(/^(#{1,4})\s+(.+)$/);
    if (hMatch) {
      const level = hMatch[1].length;
      nodes.push({ type: 'heading', level, content: inlineFormat(hMatch[2]) });
      i++; continue;
    }

    // 水平线
    if (/^[-*_]{3,}\s*$/.test(line.trim())) {
      nodes.push({ type: 'hr' });
      i++; continue;
    }

    // 引用块
    if (line.trim().startsWith('>')) {
      const quoteLines = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].replace(/^>\s?/, ''));
        i++;
      }
      nodes.push({ type: 'blockquote', content: inlineFormat(quoteLines.join('\n')) });
      continue;
    }

    // 表格
    if (line.includes('|') && i + 1 < lines.length && /^\s*\|?[\s-:|]+\|/.test(lines[i + 1])) {
      const tableRows = [];
      while (i < lines.length && lines[i].includes('|')) {
        const cells = lines[i].split('|').map(c => c.trim()).filter(c => c !== '');
        if (!/^[-:\s]+$/.test(cells.join(''))) {
          tableRows.push(cells);
        }
        i++;
      }
      if (tableRows.length > 0) {
        nodes.push({ type: 'table', header: tableRows[0], rows: tableRows.slice(1) });
      }
      continue;
    }

    // 无序列表
    if (/^\s*[-*+]\s+/.test(line)) {
      const listItems = [];
      while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) {
        listItems.push(inlineFormat(lines[i].replace(/^\s*[-*+]\s+/, '')));
        i++;
      }
      nodes.push({ type: 'ul', items: listItems });
      continue;
    }

    // 有序列表
    if (/^\s*\d+[.)]\s+/.test(line)) {
      const listItems = [];
      while (i < lines.length && /^\s*\d+[.)]\s+/.test(lines[i])) {
        listItems.push(inlineFormat(lines[i].replace(/^\s*\d+[.)]\s+/, '')));
        i++;
      }
      nodes.push({ type: 'ol', items: listItems });
      continue;
    }

    // 普通段落
    const paraLines = [];
    while (i < lines.length && lines[i].trim() &&
      !lines[i].trim().startsWith('#') && !lines[i].trim().startsWith('```') &&
      !lines[i].trim().startsWith('>') && !/^[-*_]{3,}\s*$/.test(lines[i].trim()) &&
      !/^\s*[-*+]\s+/.test(lines[i]) && !/^\s*\d+[.)]\s+/.test(lines[i])) {
      paraLines.push(lines[i]);
      i++;
    }
    if (paraLines.length) {
      nodes.push({ type: 'paragraph', content: inlineFormat(paraLines.join(' ')) });
    }
  }

  return nodes;
}

// 行内格式化：bold, italic, code, link, image
function inlineFormat(text) {
  if (!text) return '';
  return text
    .replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '【图片:$1】')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1')
    .replace(/`([^`]+)`/g, '「$1」')
    .replace(/\*\*([^*]+)\*\*/g, '⟨b⟩$1⟨/b⟩')
    .replace(/\*([^*]+)\*/g, '⟨i⟩$1⟨/i⟩');
}

module.exports = { parseMarkdown };
import { visit } from 'unist-util-visit';

export default function remarkReading() {
  return (tree) => {
    // The page title owns h1. Keep the heading text intact for existing deep links.
    const headings = [];
    visit(tree, 'heading', (node) => { headings.push(node); });
    const offset = headings.some((h) => h.depth === 1) ? 1 : 0;
    let previous = 1;
    for (const heading of headings) {
      heading.depth = Math.min(6, previous + 1, heading.depth + offset);
      previous = heading.depth;
    }

    // Opening invocations in these notes are bold with explicit line breaks.
    for (const node of tree.children) {
      if (node.type !== 'paragraph') continue;
      const strong = node.children[0];
      if (strong?.type === 'strong' && strong.children[0]?.value?.trim() === '上师知'
          && strong.children.some((child) => child.type === 'break')) {
        node.data = { hProperties: { className: ['invocation'] } };
      }
      break;
    }
    let referenceLevel = 0;
    for (const node of tree.children) {
      if (node.type === 'heading') {
        if (node.depth <= referenceLevel) referenceLevel = 0;
        const [label] = node.children;
        if (node.children.length === 1 && label.type === 'text'
            && /^(?:[0-9]+[.．、]\s*)?参考资料$/.test(label.value.trim())) {
          referenceLevel = node.depth;
        }
      } else if (referenceLevel && ['list', 'paragraph'].includes(node.type)) {
        node.data ??= {};
        node.data.hProperties = { ...node.data.hProperties, className: ['reference-note'] };
      }
    }
  };
}

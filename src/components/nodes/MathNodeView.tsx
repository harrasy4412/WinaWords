import { NodeViewWrapper, type NodeViewProps } from '@tiptap/react';
import katex from 'katex';
import { useDocStore } from '../../store/useDocStore';

export function MathNodeView({ node, getPos, selected }: NodeViewProps) {
  const setMathModalOpen = useDocStore((s) => s.setMathModalOpen);
  const latex = (node.attrs.latex as string) || 'x = \\frac{-b \\pm \\sqrt{b^2-4ac}}{2a}';
  const displayMode = Boolean(node.attrs.displayMode);

  const html = katex.renderToString(latex, {
    throwOnError: false,
    displayMode,
  });

  const handleOpenEdit = () => {
    const pos = typeof getPos === 'function' ? getPos() : undefined;
    if (typeof pos === 'number') {
      setMathModalOpen(true, { pos, latex, displayMode });
    }
  };

  return (
    <NodeViewWrapper
      as={displayMode ? 'div' : 'span'}
      onClick={handleOpenEdit}
      title="Klik untuk menyunting rumus matematika"
      className={`${
        displayMode ? 'my-3 py-2 px-3 block text-center' : 'inline-block px-1 py-0.5 align-baseline'
      } rounded cursor-pointer transition-colors ${
        selected
          ? 'bg-blue-50 ring-2 ring-blue-500'
          : 'hover:bg-slate-100/80'
      }`}
      contentEditable={false}
    >
      <span dangerouslySetInnerHTML={{ __html: html }} />
    </NodeViewWrapper>
  );
}

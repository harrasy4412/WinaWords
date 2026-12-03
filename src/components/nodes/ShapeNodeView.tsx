import { useState } from 'react';
import { NodeViewWrapper, type NodeViewProps } from '@tiptap/react';
import { Move, Trash2 } from 'lucide-react';

export type ShapeKind = 'rect' | 'circle' | 'arrow' | 'line' | 'textbox';

export function ShapeNodeView({ node, updateAttributes, deleteNode, selected }: NodeViewProps) {
  const shapeType = (node.attrs.shapeType as ShapeKind) || 'rect';
  const width = (node.attrs.width as number) || 220;
  const height = (node.attrs.height as number) || (shapeType === 'line' ? 32 : 110);
  const offsetX = (node.attrs.offsetX as number) || 0;
  const offsetY = (node.attrs.offsetY as number) || 0;
  const fillColor = (node.attrs.fillColor as string) || '#eff6ff';
  const strokeColor = (node.attrs.strokeColor as string) || '#1d4ed8';
  const text = (node.attrs.text as string) || '';

  const [isEditingText, setIsEditingText] = useState(false);

  const startDrag = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const startX = e.clientX;
    const startY = e.clientY;
    const origX = offsetX;
    const origY = offsetY;

    const onMove = (ev: MouseEvent) => {
      updateAttributes({
        offsetX: Math.round(origX + (ev.clientX - startX)),
        offsetY: Math.round(origY + (ev.clientY - startY)),
      });
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const startResize = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const startX = e.clientX;
    const startY = e.clientY;
    const origW = width;
    const origH = height;

    const onMove = (ev: MouseEvent) => {
      updateAttributes({
        width: Math.max(60, Math.min(680, Math.round(origW + (ev.clientX - startX)))),
        height: Math.max(24, Math.min(480, Math.round(origH + (ev.clientY - startY)))),
      });
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  return (
    <NodeViewWrapper
      as="div"
      className="relative my-3 inline-block select-none"
      style={{
        width: `${width}px`,
        height: `${height}px`,
        transform: `translate(${offsetX}px, ${offsetY}px)`,
      }}
      contentEditable={false}
    >
      {/* Floating Control Toolbar */}
      {selected && (
        <div className="no-print absolute -top-9 left-0 z-30 flex items-center gap-1.5 px-2 py-1 rounded bg-slate-900 text-white text-[11px] shadow-lg whitespace-nowrap">
          <button
            type="button"
            onMouseDown={startDrag}
            title="Seret untuk memindahkan posisi"
            className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 cursor-move"
          >
            <Move className="w-3 h-3" />
            <span>Geser</span>
          </button>

          <label className="flex items-center gap-1 cursor-pointer" title="Warna isi">
            <span>Isi</span>
            <input
              type="color"
              value={fillColor}
              onChange={(e) => updateAttributes({ fillColor: e.target.value })}
              className="w-4 h-4 p-0 border-0 rounded cursor-pointer"
            />
          </label>

          <label className="flex items-center gap-1 cursor-pointer" title="Warna garis">
            <span>Garis</span>
            <input
              type="color"
              value={strokeColor}
              onChange={(e) => updateAttributes({ strokeColor: e.target.value })}
              className="w-4 h-4 p-0 border-0 rounded cursor-pointer"
            />
          </label>

          <button
            type="button"
            onClick={deleteNode}
            title="Hapus Bentuk"
            className="p-1 rounded hover:bg-red-600 text-red-300 hover:text-white cursor-pointer"
          >
            <Trash2 className="w-3 h-3" />
          </button>
        </div>
      )}

      {/* Rendered Shape / Text Box */}
      <div
        onDoubleClick={() => setIsEditingText(true)}
        className={`w-full h-full relative flex items-center justify-center ${
          selected ? 'ring-2 ring-blue-600 ring-offset-2 rounded-xs' : ''
        }`}
      >
        {shapeType === 'rect' && (
          <div
            className="w-full h-full rounded-sm flex items-center justify-center p-3 text-center"
            style={{
              backgroundColor: fillColor,
              border: `2px solid ${strokeColor}`,
            }}
          >
            {renderShapeText(text, isEditingText, setIsEditingText, (val) =>
              updateAttributes({ text: val }),
            )}
          </div>
        )}

        {shapeType === 'circle' && (
          <div
            className="w-full h-full rounded-full flex items-center justify-center p-4 text-center"
            style={{
              backgroundColor: fillColor,
              border: `2px solid ${strokeColor}`,
            }}
          >
            {renderShapeText(text, isEditingText, setIsEditingText, (val) =>
              updateAttributes({ text: val }),
            )}
          </div>
        )}

        {shapeType === 'textbox' && (
          <div
            className="w-full h-full rounded-xs flex items-start justify-start p-3 text-left"
            style={{
              backgroundColor: fillColor === '#eff6ff' ? '#ffffff' : fillColor,
              border: `1.5px solid ${strokeColor}`,
            }}
          >
            {renderShapeText(
              text,
              isEditingText,
              setIsEditingText,
              (val) => updateAttributes({ text: val }),
              'Klik ganda untuk mengetik di kotak teks...',
            )}
          </div>
        )}

        {shapeType === 'arrow' && (
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="w-full h-full overflow-visible"
          >
            <line
              x1={8}
              y1={height / 2}
              x2={Math.max(20, width - 22)}
              y2={height / 2}
              stroke={strokeColor}
              strokeWidth={3}
              strokeLinecap="round"
            />
            <polygon
              points={`${width - 6},${height / 2} ${width - 24},${height / 2 - 9} ${width - 24},${height / 2 + 9}`}
              fill={strokeColor}
            />
          </svg>
        )}

        {shapeType === 'line' && (
          <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-full">
            <line
              x1={4}
              y1={height / 2}
              x2={width - 4}
              y2={height / 2}
              stroke={strokeColor}
              strokeWidth={2.5}
              strokeLinecap="round"
            />
          </svg>
        )}

        {/* Resize Handle */}
        {selected && (
          <div
            onMouseDown={startResize}
            title="Seret untuk mengubah ukuran"
            className="no-print absolute -right-1.5 -bottom-1.5 w-3.5 h-3.5 bg-blue-600 border-2 border-white rounded-xs cursor-nwse-resize shadow"
          />
        )}
      </div>
    </NodeViewWrapper>
  );
}

function renderShapeText(
  text: string,
  isEditing: boolean,
  setEditing: (v: boolean) => void,
  onChange: (v: string) => void,
  placeholder = 'Klik ganda untuk teks',
) {
  if (isEditing) {
    return (
      <textarea
        autoFocus
        value={text}
        onChange={(e) => onChange(e.target.value)}
        onBlur={() => setEditing(false)}
        placeholder={placeholder}
        className="w-full h-full bg-transparent resize-none focus:outline-none text-xs text-slate-900 text-inherit leading-snug"
      />
    );
  }
  return (
    <span className="text-xs text-slate-800 whitespace-pre-wrap break-words leading-snug">
      {text || <span className="opacity-45 italic">{placeholder}</span>}
    </span>
  );
}

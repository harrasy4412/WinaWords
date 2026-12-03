import { useRef, useState } from 'react';
import { NodeViewWrapper, type NodeViewProps } from '@tiptap/react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Captions,
  Check,
  Crop,
  RotateCcw,
  RotateCw,
  Trash2,
  X,
} from 'lucide-react';

export function ImageNodeView({ node, updateAttributes, deleteNode, selected }: NodeViewProps) {
  const src = node.attrs.src as string;
  const alt = (node.attrs.alt as string) || '';
  const width = (node.attrs.width as number | null) || null;
  const rotation = (node.attrs.rotation as number) || 0;
  const wrap = (node.attrs.wrap as 'inline' | 'left' | 'right') || 'inline';
  const caption = (node.attrs.caption as string) || '';

  const [showAltEdit, setShowAltEdit] = useState(false);
  const [altDraft, setAltDraft] = useState(alt);
  const [showCaptionInput, setShowCaptionInput] = useState(Boolean(caption));
  const [isCropping, setIsCropping] = useState(false);
  const [cropRect, setCropRect] = useState({ x: 10, y: 10, w: 80, h: 80 }); // percentages

  const imgRef = useRef<HTMLImageElement | null>(null);

  const startResize = (e: React.MouseEvent, corner: 'se' | 'e') => {
    e.preventDefault();
    e.stopPropagation();
    const imgEl = imgRef.current;
    if (!imgEl) return;
    const startX = e.clientX;
    const startWidth = imgEl.getBoundingClientRect().width;

    const onMouseMove = (moveEvt: MouseEvent) => {
      const dx = moveEvt.clientX - startX;
      const nextWidth = Math.max(60, Math.min(720, Math.round(startWidth + dx)));
      updateAttributes({ width: nextWidth });
    };

    const onMouseUp = () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    void corner;
  };

  const applyCrop = async () => {
    try {
      const img = new window.Image();
      img.src = src;
      await new Promise<void>((res, rej) => {
        img.onload = () => res();
        img.onerror = () => rej(new Error('load failed'));
      });

      const sx = (cropRect.x / 100) * img.naturalWidth;
      const sy = (cropRect.y / 100) * img.naturalHeight;
      const sw = Math.max(10, (cropRect.w / 100) * img.naturalWidth);
      const sh = Math.max(10, (cropRect.h / 100) * img.naturalHeight);

      const canvas = document.createElement('canvas');
      canvas.width = Math.round(sw);
      canvas.height = Math.round(sh);
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
      const croppedDataUrl = canvas.toDataURL('image/png');
      updateAttributes({ src: croppedDataUrl });
      setIsCropping(false);
    } catch {
      setIsCropping(false);
    }
  };

  const wrapClass =
    wrap === 'left'
      ? 'float-left mr-4 mb-2 clear-none'
      : wrap === 'right'
        ? 'float-right ml-4 mb-2 clear-none'
        : 'mx-auto my-3 block';

  return (
    <NodeViewWrapper
      as="figure"
      className={`relative group max-w-full ${wrapClass}`}
      style={{ width: width ? `${width}px` : 'fit-content' }}
      data-wrap={wrap}
    >
      {/* Floating Toolbar when selected */}
      {selected && (
        <div
          className="no-print absolute -top-10 left-1/2 -translate-x-1/2 z-30 flex items-center gap-0.5 px-1.5 py-1 rounded-md bg-slate-900 text-white shadow-lg text-xs whitespace-nowrap"
          contentEditable={false}
        >
          <button
            type="button"
            onClick={() => updateAttributes({ wrap: 'inline' })}
            title="Rata Tengah (Inline)"
            className={`p-1 rounded cursor-pointer ${wrap === 'inline' ? 'bg-blue-600' : 'hover:bg-slate-700'}`}
          >
            <AlignCenter className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => updateAttributes({ wrap: 'left' })}
            title="Bungkus Teks Kiri"
            className={`p-1 rounded cursor-pointer ${wrap === 'left' ? 'bg-blue-600' : 'hover:bg-slate-700'}`}
          >
            <AlignLeft className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => updateAttributes({ wrap: 'right' })}
            title="Bungkus Teks Kanan"
            className={`p-1 rounded cursor-pointer ${wrap === 'right' ? 'bg-blue-600' : 'hover:bg-slate-700'}`}
          >
            <AlignRight className="w-3.5 h-3.5" />
          </button>

          <span className="w-px h-4 bg-slate-700 mx-0.5" />

          <button
            type="button"
            onClick={() => updateAttributes({ rotation: (rotation - 90 + 360) % 360 })}
            title="Putar 90° Kiri"
            className="p-1 rounded hover:bg-slate-700 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => updateAttributes({ rotation: (rotation + 90) % 360 })}
            title="Putar 90° Kanan"
            className="p-1 rounded hover:bg-slate-700 cursor-pointer"
          >
            <RotateCw className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setIsCropping(true)}
            title="Pangkas Gambar (Crop)"
            className="p-1 rounded hover:bg-slate-700 cursor-pointer"
          >
            <Crop className="w-3.5 h-3.5" />
          </button>

          <span className="w-px h-4 bg-slate-700 mx-0.5" />

          <button
            type="button"
            onClick={() => setShowCaptionInput((v) => !v)}
            title="Tampilkan/Ubah Keterangan"
            className={`p-1 rounded cursor-pointer ${showCaptionInput ? 'bg-blue-600' : 'hover:bg-slate-700'}`}
          >
            <Captions className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              setAltDraft(alt);
              setShowAltEdit((v) => !v);
            }}
            className="px-1.5 py-0.5 rounded hover:bg-slate-700 text-[10px] font-medium cursor-pointer"
            title="Ubah Alt Text"
          >
            ALT
          </button>
          <button
            type="button"
            onClick={deleteNode}
            title="Hapus Gambar"
            className="p-1 rounded hover:bg-red-600 text-red-300 hover:text-white cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Alt Text Quick Popover */}
      {selected && showAltEdit && (
        <div
          className="no-print absolute top-2 left-2 z-30 bg-white border border-slate-300 rounded shadow-md p-2 flex items-center gap-1.5"
          contentEditable={false}
        >
          <input
            type="text"
            value={altDraft}
            onChange={(e) => setAltDraft(e.target.value)}
            placeholder="Deskripsi alt text..."
            className="px-2 py-1 text-xs border border-slate-300 rounded w-44 text-slate-900 focus:outline-none focus:border-blue-600"
          />
          <button
            type="button"
            onClick={() => {
              updateAttributes({ alt: altDraft });
              setShowAltEdit(false);
            }}
            className="p-1 bg-blue-700 text-white rounded cursor-pointer"
          >
            <Check className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Image Container */}
      <div
        className={`relative inline-block max-w-full ${
          selected ? 'ring-2 ring-blue-600 ring-offset-2' : ''
        }`}
      >
        <img
          ref={imgRef}
          src={src}
          alt={alt}
          style={{
            width: width ? `${width}px` : 'auto',
            maxWidth: '100%',
            transform: rotation ? `rotate(${rotation}deg)` : undefined,
          }}
          className="block rounded-xs select-none"
          draggable={false}
        />

        {/* Resize Handles */}
        {selected && (
          <>
            <div
              onMouseDown={(e) => startResize(e, 'se')}
              title="Seret untuk mengubah ukuran"
              className="no-print absolute -right-1.5 -bottom-1.5 w-3.5 h-3.5 bg-blue-600 border-2 border-white rounded-xs cursor-nwse-resize shadow"
            />
            <div
              onMouseDown={(e) => startResize(e, 'e')}
              title="Seret untuk mengubah lebar"
              className="no-print absolute -right-1.5 top-1/2 -translate-y-1/2 w-2.5 h-5 bg-blue-600 border border-white rounded-xs cursor-ew-resize shadow"
            />
          </>
        )}
      </div>

      {/* Caption */}
      {(showCaptionInput || caption) && (
        <figcaption className="mt-1.5 text-center text-[9.5pt] text-slate-500 italic" contentEditable={false}>
          <input
            type="text"
            value={caption}
            onChange={(e) => updateAttributes({ caption: e.target.value })}
            placeholder="Tulis keterangan gambar..."
            className="w-full text-center bg-transparent border-b border-transparent focus:border-slate-300 focus:outline-none text-slate-600 italic text-[9.5pt]"
          />
        </figcaption>
      )}

      {/* Crop Modal */}
      {isCropping && (
        <div
          className="no-print fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4"
          contentEditable={false}
        >
          <div className="bg-white dark:bg-slate-900 rounded-lg shadow-2xl border border-slate-200 dark:border-slate-700 w-full max-w-md p-4 text-slate-900 dark:text-slate-100 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-semibold">Pangkas Gambar</h4>
              <button
                type="button"
                onClick={() => setIsCropping(false)}
                className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="relative bg-slate-100 dark:bg-slate-950 rounded overflow-hidden flex items-center justify-center max-h-64">
              <img src={src} alt={alt} className="max-h-64 object-contain" />
              <div
                className="absolute border-2 border-blue-500 bg-blue-500/15 pointer-events-none"
                style={{
                  left: `${cropRect.x}%`,
                  top: `${cropRect.y}%`,
                  width: `${cropRect.w}%`,
                  height: `${cropRect.h}%`,
                }}
              />
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <label className="space-y-1">
                <span>Kiri ({cropRect.x}%)</span>
                <input
                  type="range"
                  min={0}
                  max={80}
                  value={cropRect.x}
                  onChange={(e) => {
                    const x = Number(e.target.value);
                    setCropRect((r) => ({ ...r, x, w: Math.min(r.w, 100 - x) }));
                  }}
                  className="w-full accent-blue-600"
                />
              </label>
              <label className="space-y-1">
                <span>Atas ({cropRect.y}%)</span>
                <input
                  type="range"
                  min={0}
                  max={80}
                  value={cropRect.y}
                  onChange={(e) => {
                    const y = Number(e.target.value);
                    setCropRect((r) => ({ ...r, y, h: Math.min(r.h, 100 - y) }));
                  }}
                  className="w-full accent-blue-600"
                />
              </label>
              <label className="space-y-1">
                <span>Lebar ({cropRect.w}%)</span>
                <input
                  type="range"
                  min={10}
                  max={100 - cropRect.x}
                  value={cropRect.w}
                  onChange={(e) => setCropRect((r) => ({ ...r, w: Number(e.target.value) }))}
                  className="w-full accent-blue-600"
                />
              </label>
              <label className="space-y-1">
                <span>Tinggi ({cropRect.h}%)</span>
                <input
                  type="range"
                  min={10}
                  max={100 - cropRect.y}
                  value={cropRect.h}
                  onChange={(e) => setCropRect((r) => ({ ...r, h: Number(e.target.value) }))}
                  className="w-full accent-blue-600"
                />
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsCropping(false)}
                className="px-3 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => void applyCrop()}
                className="px-3 py-1.5 text-xs font-medium rounded bg-[#1e40af] text-white hover:bg-blue-800 cursor-pointer"
              >
                Terapkan Pemangkasan
              </button>
            </div>
          </div>
        </div>
      )}
    </NodeViewWrapper>
  );
}

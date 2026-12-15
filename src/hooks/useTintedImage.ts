import { useMemo } from 'react';

export function useTintedImage(source: HTMLImageElement | undefined, color: string): HTMLCanvasElement | undefined {
  return useMemo(() => {
    if (!source) return undefined;
    const canvas = document.createElement('canvas');
    canvas.width = source.naturalWidth;
    canvas.height = source.naturalHeight;
    const context = canvas.getContext('2d');
    if (!context) return undefined;
    context.drawImage(source, 0, 0);
    context.globalCompositeOperation = 'source-in';
    context.fillStyle = color;
    context.fillRect(0, 0, canvas.width, canvas.height);
    return canvas;
  }, [source, color]);
}

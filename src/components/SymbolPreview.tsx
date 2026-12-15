import type { CSSProperties } from 'react';

interface SymbolPreviewProps {
  dataUrl: string | undefined;
  color: string;
  className?: string;
}

export function SymbolPreview({ dataUrl, color, className = '' }: SymbolPreviewProps) {
  const style: CSSProperties = {
    backgroundColor: color,
    WebkitMaskImage: dataUrl ? `url("${dataUrl}")` : undefined,
    maskImage: dataUrl ? `url("${dataUrl}")` : undefined,
  };
  return <span className={`symbol-preview ${className}`} style={style} aria-hidden="true" />;
}

import { useEffect, useState } from 'react';

export function useImage(dataUrl: string | undefined): HTMLImageElement | undefined {
  const [image, setImage] = useState<HTMLImageElement>();

  useEffect(() => {
    if (!dataUrl) {
      setImage(undefined);
      return;
    }
    const element = new Image();
    element.onload = () => setImage(element);
    element.src = dataUrl;
    return () => {
      element.onload = null;
    };
  }, [dataUrl]);

  return image;
}

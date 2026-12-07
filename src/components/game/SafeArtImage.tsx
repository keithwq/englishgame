"use client";

import { useState } from "react";

type SafeArtImageProps = {
  src: string;
  alt: string;
  className?: string;
  fallbackEmoji?: string;
  fallbackClassName?: string;
  width?: number;
  height?: number;
  decoding?: "async" | "sync" | "auto";
  draggable?: boolean;
};

/**
 * 绘本立绘与头像通用容错图片组件：
 * - 通过 `key={src}` 与 `failedSrc === src` 派生，切换图片路径时自动复位异常状态；
 * - 若图片加载失败则退回温和的表情符号徽章，避免页面裸露系统裂图图标与被裁切的 alt 文本。
 */
export default function SafeArtImage({
  src,
  alt,
  className,
  fallbackEmoji = "✨",
  fallbackClassName,
  width,
  height,
  decoding,
  draggable,
}: SafeArtImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  if (!src || failedSrc === src) {
    return (
      <span
        role="img"
        aria-label={alt}
        data-img-fallback="true"
        className={fallbackClassName ?? className}
      >
        {fallbackEmoji}
      </span>
    );
  }

  return (
    <img
      key={src}
      src={src}
      alt={alt}
      width={width}
      height={height}
      decoding={decoding}
      draggable={draggable}
      className={className}
      onError={() => setFailedSrc(src)}
    />
  );
}

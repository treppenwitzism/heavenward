import type { ReactNode } from "react";
import { iconUrl, type IconGroup } from "./iconFiles";

interface IconProps {
  group: IconGroup;
  id: string;
  size: 16 | 32;      
  scale?: number;     
  label?: string;     
  fallback?: ReactNode; 
}

export function Icon({ group, id, size, scale, label, fallback = null }: IconProps) {
  const url = iconUrl(group, id);
  if (!url) return <>{fallback}</>;
  const style = scale ? { width: size * scale, height: size * scale } : undefined;
  return <img className={`icon icon-${size}`} src={url} alt={label ?? ""} style={style} />;
}
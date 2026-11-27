import {
  Bot,
  Crosshair,
  Flame,
  Headphones,
  Palette,
  Play,
  Scissors,
  Shield,
  Sparkles,
} from 'lucide-react';
import { IconKey } from '../types';

interface ProductIconProps {
  iconKey: IconKey;
  className?: string;
}

export function ProductIcon({ iconKey, className = 'w-5 h-5' }: ProductIconProps) {
  switch (iconKey) {
    case 'flame':
      return <Flame className={className} strokeWidth={2.2} />;
    case 'crosshair':
      return <Crosshair className={className} strokeWidth={2.2} />;
    case 'play':
      return <Play className={className} strokeWidth={2.2} />;
    case 'palette':
      return <Palette className={className} strokeWidth={2.2} />;
    case 'scissors':
      return <Scissors className={className} strokeWidth={2.2} />;
    case 'headphones':
      return <Headphones className={className} strokeWidth={2.2} />;
    case 'shield':
      return <Shield className={className} strokeWidth={2.2} />;
    case 'bot':
      return <Bot className={className} strokeWidth={2.2} />;
    default:
      return <Sparkles className={className} strokeWidth={2.2} />;
  }
}

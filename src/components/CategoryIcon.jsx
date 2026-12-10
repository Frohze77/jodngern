import {
  Utensils,
  Home,
  Car,
  ShoppingBag,
  HeartPulse,
  Sparkles,
  MoreHorizontal,
  Briefcase,
  Laptop,
  TrendingUp,
  Store,
  Gift,
  Wallet,
} from 'lucide-react';

const ICON_MAP = {
  Utensils,
  Home,
  Car,
  ShoppingBag,
  HeartPulse,
  Sparkles,
  MoreHorizontal,
  Briefcase,
  Laptop,
  TrendingUp,
  Store,
  Gift,
  Wallet,
};

export default function CategoryIcon({ name, className = 'w-4 h-4' }) {
  const Icon = ICON_MAP[name] || MoreHorizontal;
  return <Icon className={className} />;
}

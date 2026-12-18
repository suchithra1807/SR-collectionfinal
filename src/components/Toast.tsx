import { useShop } from '@/context/ShopContext';
import { CheckCircle2 } from 'lucide-react';

export default function Toast() {
  const { toast } = useShop();
  if (!toast) return null;
  return (
    <div className="pointer-events-none fixed bottom-6 left-1/2 z-50 -translate-x-1/2 animate-fade-up">
      <div className="flex items-center gap-2 rounded-sm border border-caramel bg-mocha px-5 py-3 text-sm text-ivory shadow-lg">
        <CheckCircle2 size={16} className="text-gold-400" />
        {toast}
      </div>
    </div>
  );
}

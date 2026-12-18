import { Share2 } from 'lucide-react';
import { useShop } from '@/context/ShopContext';

/**
 * Shares a piece. Uses the phone's share sheet (WhatsApp, Instagram and so on) when available,
 * and copies the link otherwise.
 */
export default function ShareButton({ url, title, className = '' }: { url: string; title: string; className?: string }) {
  const { showToast } = useShop();

  const share = async () => {
    try {
      if (typeof navigator !== 'undefined' && navigator.share) {
        await navigator.share({ title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      showToast('Link copied. Paste it anywhere to share.');
    } catch (err) {
      if ((err as { name?: string })?.name === 'AbortError') return;
      showToast('Could not share right now. Please try again.');
    }
  };

  return (
    <button type="button" onClick={() => void share()} className={`btn-outline w-full ${className}`}>
      <Share2 size={16} /> Share this piece
    </button>
  );
}

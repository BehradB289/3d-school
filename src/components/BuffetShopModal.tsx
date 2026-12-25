import React, { useEffect } from 'react';
import { Coffee, Cookie, Sandwich, ShoppingBag, Star, Utensils, X } from 'lucide-react';
import { BUFFET_ITEMS } from '../school/buffetSystem';
import { toPersianDigits } from '../school/iranTimeLighting';
import type { BuffetItemId, HeldSnackState } from '../school/types';

interface BuffetShopModalProps {
  open: boolean;
  spendablePoints: number;
  totalPoints: number;
  heldSnack: HeldSnackState | null;
  onBuyItem: (itemId: BuffetItemId) => void;
  onClose: () => void;
}

const ITEM_ICON: Record<BuffetItemId, React.ReactNode> = {
  donut: <Cookie className="w-6 h-6 text-amber-300" aria-hidden="true" />,
  sandwich: <Sandwich className="w-6 h-6 text-rose-300" aria-hidden="true" />,
  juice: <Coffee className="w-6 h-6 text-orange-300" aria-hidden="true" />,
};

export const BuffetShopModal: React.FC<BuffetShopModalProps> = ({
  open,
  spendablePoints,
  totalPoints,
  heldSnack,
  onBuyItem,
  onClose,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      dir="rtl"
      data-testid="buffet-shop-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/72 p-3 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section
        aria-label="منوی بوفه دونات مدرسه"
        className="w-full max-w-md max-h-[90vh] flex flex-col rounded-2xl bg-[#0b1627] border border-teal-400/40 shadow-2xl overflow-hidden text-right"
      >
        <div className="px-4 sm:px-5 py-3.5 sm:py-4 bg-gradient-to-l from-teal-600/35 to-amber-500/20 border-b border-white/10 flex items-center justify-between gap-2.5 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-teal-400/20 border border-teal-300/45 flex items-center justify-center text-teal-200 shrink-0">
              <ShoppingBag className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-black text-white truncate">
                بوفه و دونات مدرسه
              </h2>
              <p className="text-[11px] text-teal-200/90 leading-snug">
                با امتیازهای نمایشگاه خوراکی بخر و واقعی میل کن!
              </p>
            </div>
          </div>
          <button
            type="button"
            data-testid="buffet-close-btn"
            aria-label="بستن منوی بوفه"
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-slate-200 flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-3.5 sm:p-4 space-y-3 overflow-y-auto">
          <div className="flex items-center justify-between gap-2 px-3 sm:px-3.5 py-2.5 rounded-xl bg-slate-900 border border-amber-400/30">
            <div className="flex items-center gap-1.5 text-[11px] sm:text-xs text-slate-200 font-bold">
              <Star className="w-4 h-4 text-amber-400 fill-amber-400 shrink-0" aria-hidden="true" />
              <span>موجودی بوفه:</span>
            </div>
            <div className="text-left">
              <span
                data-testid="buffet-spendable-points"
                className="text-xs sm:text-sm font-black text-amber-300"
              >
                {toPersianDigits(String(spendablePoints))} امتیاز
              </span>
              {totalPoints !== spendablePoints && (
                <span className="block text-[10px] text-slate-400">
                  مجموع کسب‌شده (برای سالن‌ها): {toPersianDigits(String(totalPoints))}
                </span>
              )}
            </div>
          </div>

          <div className="space-y-2">
            {BUFFET_ITEMS.map((item) => {
              const affordable = spendablePoints >= item.cost;
              return (
                <div
                  key={item.id}
                  data-testid={`buffet-item-card-${item.id}`}
                  className="rounded-xl bg-slate-900/90 border border-white/12 p-2.5 sm:p-3 flex items-center justify-between gap-2.5"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center shrink-0 border border-white/15"
                      style={{ backgroundColor: `${item.accentHex}22` }}
                    >
                      {ITEM_ICON[item.id]}
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-xs sm:text-sm font-extrabold text-white leading-snug">
                        {item.name}
                      </h3>
                      <p className="text-[10px] sm:text-[11px] text-slate-300 leading-snug">
                        {item.subtitle}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    data-testid={`buffet-buy-${item.id}`}
                    disabled={!affordable}
                    onClick={() => onBuyItem(item.id)}
                    className={`shrink-0 px-3 py-2 rounded-xl text-xs font-black transition-colors flex flex-col items-center min-w-[72px] sm:min-w-[82px] ${
                      affordable
                        ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 cursor-pointer shadow-md'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed border border-white/10'
                    }`}
                  >
                    <span>خرید</span>
                    <span className="text-[10px] font-bold">
                      {toPersianDigits(String(item.cost))} امتیاز
                    </span>
                  </button>
                </div>
              );
            })}
          </div>

          {heldSnack && (
            <p className="text-[11px] text-emerald-300 bg-emerald-950/60 border border-emerald-400/30 rounded-xl px-3 py-2 text-center font-bold leading-relaxed">
              هم‌اکنون «{heldSnack.name}» در دست شماست — پس از بستن منو می‌توانید آن را میل کنید!
            </p>
          )}
        </div>
      </section>
    </div>
  );
};

interface HeldSnackBarProps {
  snack: HeldSnackState | null;
  onTakeBite: () => void;
  onDiscard: () => void;
}

export const HeldSnackBar: React.FC<HeldSnackBarProps> = ({ snack, onTakeBite, onDiscard }) => {
  if (!snack) return null;

  return (
    <div
      dir="rtl"
      data-testid="held-snack-bar"
      className="fixed bottom-4 sm:bottom-5 left-1/2 -translate-x-1/2 z-30 max-w-[calc(100vw-20px)] flex items-center gap-2 sm:gap-3 rounded-2xl bg-[#091526]/95 border border-amber-400/50 px-3 sm:px-4 py-2 sm:py-2.5 shadow-2xl"
    >
      <div className="flex items-center gap-2 min-w-0">
        <Utensils className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
        <div className="text-right min-w-0">
          <p className="text-[11px] sm:text-xs font-black text-white leading-tight truncate">
            {snack.name}
          </p>
          <p
            data-testid="held-snack-bites"
            className="text-[10px] sm:text-[11px] text-amber-200 font-bold whitespace-nowrap"
          >
            {toPersianDigits(String(snack.bitesLeft))} از {toPersianDigits(String(snack.maxBites))}{' '}
            {snack.itemId === 'juice' ? 'جرعه' : 'لقمه'}
          </p>
        </div>
      </div>

      <button
        type="button"
        data-testid="eat-snack-btn"
        disabled={snack.isEating}
        onClick={onTakeBite}
        className="px-3 sm:px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-60 text-slate-950 text-[11px] sm:text-xs font-black cursor-pointer transition-colors whitespace-nowrap shrink-0"
      >
        {snack.actionVerb} (E)
      </button>

      <button
        type="button"
        aria-label="کنار گذاشتن خوراکی"
        onClick={onDiscard}
        className="w-8 h-8 rounded-xl bg-white/10 hover:bg-white/20 text-slate-200 flex items-center justify-center cursor-pointer shrink-0"
      >
        <X className="w-4 h-4" aria-hidden="true" />
      </button>
    </div>
  );
};

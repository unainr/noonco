import { useState } from 'react';
import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import {
  type CartItem,
  computeCartSummary,
  FREE_SHIPPING_THRESHOLD,
} from '../lib/cart';
import { COLORS } from '../lib/flavours';

interface CartDrawerProps {
  open: boolean;
  items: readonly CartItem[];
  onClose: () => void;
  onUpdateQty: (id: string, delta: number) => void;
  onRemoveItem: (id: string) => void;
  onQuickAddDefault: () => void;
  onClearCart: () => void;
}

export function CartDrawer({
  open,
  items,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onQuickAddDefault,
  onClearCart,
}: CartDrawerProps) {
  const [orderPlaced, setOrderPlaced] = useState<{
    orderNumber: string;
    total: number;
    count: number;
  } | null>(null);

  if (!open) return null;

  const summary = computeCartSummary(items);
  const progressPct = Math.min(
    100,
    Math.round((summary.subtotal / FREE_SHIPPING_THRESHOLD) * 100),
  );

  const handleCheckout = () => {
    if (items.length === 0) return;
    setOrderPlaced({
      orderNumber: 'NC-4082',
      total: summary.subtotal,
      count: summary.totalItems,
    });
    onClearCart();
  };

  const handleClose = () => {
    setOrderPlaced(null);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Shopping bag"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 70,
        display: 'flex',
        justifyContent: 'flex-end',
        backgroundColor: 'rgba(19, 22, 26, 0.34)',
        pointerEvents: 'auto',
      }}
      onClick={handleClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: 'min(440px, 100vw)',
          height: '100%',
          backgroundColor: COLORS.stage,
          color: COLORS.ink,
          borderLeft: `1px solid ${COLORS.hairline}`,
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '-12px 0 36px rgba(19, 22, 26, 0.08)',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '22px 24px',
            borderBottom: `1px solid ${COLORS.hairline}`,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <ShoppingBag size={18} strokeWidth={1.8} />
            <span
              style={{
                fontFamily: '"Anton", sans-serif',
                fontSize: '20px',
                letterSpacing: '0.02em',
              }}
            >
              YOUR BAG ({summary.totalItems})
            </span>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close bag"
            style={{
              width: '36px',
              height: '36px',
              borderRadius: '9999px',
              border: `1px solid ${COLORS.hairline}`,
              backgroundColor: COLORS.stage,
              color: COLORS.ink,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
            }}
          >
            <X size={16} />
          </button>
        </div>

        {/* Free shipping progress */}
        <div
          style={{
            padding: '14px 24px',
            backgroundColor: COLORS.surfaceAlt,
            borderBottom: `1px solid ${COLORS.hairline}`,
          }}
        >
          <div
            style={{
              fontFamily: '"Archivo Narrow", sans-serif',
              fontSize: '12px',
              fontWeight: 600,
              letterSpacing: '0.04em',
              color: COLORS.ink,
              marginBottom: '8px',
            }}
          >
            {summary.qualifiesFreeShipping
              ? 'FREE CHILLED EXPRESS SHIPPING UNLOCKED'
              : `ADD $${summary.amountToFreeShipping} MORE FOR FREE CHILLED SHIPPING`}
          </div>
          <div
            style={{
              height: '4px',
              width: '100%',
              backgroundColor: COLORS.hairline,
              borderRadius: '9999px',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                width: `${progressPct}%`,
                height: '100%',
                backgroundColor: summary.qualifiesFreeShipping
                  ? COLORS.emerald
                  : COLORS.coral,
                transition: 'width 0.25s ease',
              }}
            />
          </div>
        </div>

        {/* Body */}
        <div
          style={{
            flex: 1,
            overflowY: 'auto',
            padding: '24px',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
          }}
        >
          {orderPlaced ? (
            <div
              style={{
                padding: '24px',
                borderRadius: '14px',
                backgroundColor: COLORS.surfaceAlt,
                border: `1px solid ${COLORS.hairline}`,
              }}
            >
              <div
                style={{
                  fontFamily: '"Archivo Narrow", sans-serif',
                  fontSize: '12px',
                  fontWeight: 600,
                  letterSpacing: '0.06em',
                  color: COLORS.emerald,
                  marginBottom: '8px',
                }}
              >
                ORDER CONFIRMED
              </div>
              <h3
                style={{
                  fontFamily: '"Anton", sans-serif',
                  fontSize: '26px',
                  margin: '0 0 10px 0',
                  lineHeight: 1.1,
                }}
              >
                ORDER #{orderPlaced.orderNumber}
              </h3>
              <p
                style={{
                  fontFamily: '"Newsreader", serif',
                  fontSize: '15px',
                  lineHeight: 1.5,
                  color: COLORS.muted,
                  margin: '0 0 20px 0',
                }}
              >
                Preparing {orderPlaced.count} chilled case{orderPlaced.count === 1 ? '' : 's'} ($
                {orderPlaced.total}) for cold-pack dispatch.
              </p>
              <button
                type="button"
                onClick={handleClose}
                style={{
                  width: '100%',
                  height: '44px',
                  borderRadius: '9999px',
                  border: 'none',
                  backgroundColor: COLORS.ink,
                  color: COLORS.stage,
                  fontFamily: '"Anton", sans-serif',
                  fontSize: '14px',
                  letterSpacing: '0.04em',
                  cursor: 'pointer',
                }}
              >
                CONTINUE SHOPPING
              </button>
            </div>
          ) : items.length === 0 ? (
            <div
              style={{
                marginTop: '32px',
                textAlign: 'center',
                padding: '28px 20px',
                borderRadius: '14px',
                border: `1px solid ${COLORS.hairline}`,
              }}
            >
              <p
                style={{
                  fontFamily: '"Newsreader", serif',
                  fontSize: '17px',
                  color: COLORS.muted,
                  margin: '0 0 18px 0',
                }}
              >
                Your chilled bag is currently empty.
              </p>
              <button
                type="button"
                onClick={onQuickAddDefault}
                style={{
                  padding: '0 22px',
                  height: '42px',
                  borderRadius: '9999px',
                  border: 'none',
                  backgroundColor: COLORS.ink,
                  color: COLORS.stage,
                  fontFamily: '"Anton", sans-serif',
                  fontSize: '14px',
                  letterSpacing: '0.03em',
                  cursor: 'pointer',
                }}
              >
                ADD PEACH 12-PACK — $28
              </button>
            </div>
          ) : (
            items.map((item) => (
              <div
                key={item.id}
                style={{
                  padding: '16px',
                  borderRadius: '12px',
                  border: `1px solid ${COLORS.hairline}`,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    gap: '12px',
                  }}
                >
                  <div>
                    <div
                      style={{
                        fontFamily: '"Archivo Narrow", sans-serif',
                        fontSize: '15px',
                        fontWeight: 600,
                        color: COLORS.ink,
                      }}
                    >
                      {item.title}
                    </div>
                    <div
                      style={{
                        fontFamily: '"Newsreader", serif',
                        fontSize: '13px',
                        color: COLORS.muted,
                        marginTop: '2px',
                      }}
                    >
                      {item.size} × 330 ml chilled cans
                    </div>
                  </div>
                  <div
                    style={{
                      fontFamily: '"Archivo Narrow", sans-serif',
                      fontSize: '16px',
                      fontWeight: 600,
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    ${item.unitPrice * item.quantity}
                  </div>
                </div>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <div
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      border: `1px solid ${COLORS.hairline}`,
                      borderRadius: '9999px',
                      height: '32px',
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => onUpdateQty(item.id, -1)}
                      aria-label={`Decrease quantity of ${item.title}`}
                      style={{
                        width: '32px',
                        height: '30px',
                        border: 'none',
                        background: 'transparent',
                        color: COLORS.ink,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                      }}
                    >
                      <Minus size={13} />
                    </button>
                    <span
                      style={{
                        minWidth: '24px',
                        textAlign: 'center',
                        fontFamily: '"Archivo Narrow", sans-serif',
                        fontSize: '14px',
                        fontWeight: 600,
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => onUpdateQty(item.id, 1)}
                      aria-label={`Increase quantity of ${item.title}`}
                      style={{
                        width: '32px',
                        height: '30px',
                        border: 'none',
                        background: 'transparent',
                        color: COLORS.ink,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                      }}
                    >
                      <Plus size={13} />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => onRemoveItem(item.id)}
                    aria-label={`Remove ${item.title}`}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      border: 'none',
                      background: 'transparent',
                      color: COLORS.muted,
                      fontFamily: '"Archivo Narrow", sans-serif',
                      fontSize: '12px',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    <Trash2 size={13} />
                    Remove
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && !orderPlaced && (
          <div
            style={{
              padding: '20px 24px 24px',
              borderTop: `1px solid ${COLORS.hairline}`,
              backgroundColor: COLORS.stage,
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'baseline',
                marginBottom: '14px',
              }}
            >
              <span
                style={{
                  fontFamily: '"Archivo Narrow", sans-serif',
                  fontSize: '13px',
                  fontWeight: 600,
                  letterSpacing: '0.04em',
                  color: COLORS.muted,
                }}
              >
                SUBTOTAL
              </span>
              <span
                style={{
                  fontFamily: '"Anton", sans-serif',
                  fontSize: '26px',
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                ${summary.subtotal}
              </span>
            </div>

            <button
              type="button"
              onClick={handleCheckout}
              style={{
                width: '100%',
                height: '48px',
                borderRadius: '9999px',
                border: 'none',
                backgroundColor: COLORS.ink,
                color: COLORS.stage,
                fontFamily: '"Anton", sans-serif',
                fontSize: '15px',
                letterSpacing: '0.04em',
                cursor: 'pointer',
              }}
            >
              CHECKOUT — ${summary.subtotal}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

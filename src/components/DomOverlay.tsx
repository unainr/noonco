import { useState, type CSSProperties } from 'react';
import { Check } from 'lucide-react';
import {
  PACK_OPTIONS,
  type PackFlavourChoice,
  type PackSize,
} from '../lib/cart';
import { COLORS, FLAVOURS, type FlavourKey } from '../lib/flavours';
import type { FrameMetrics } from '../lib/layout';
import type { DomColorTarget } from '../lib/scene';
import { type AntonMetrics, getAntonDomTop, getAntonFontSize } from '../lib/typography';

export interface DomTargetFlavours {
  logo: FlavourKey;
  nav0: FlavourKey;
  nav1: FlavourKey;
  nav2: FlavourKey;
  nav3: FlavourKey;
  cart: FlavourKey;
  heroOrder: FlavourKey;
}

export function computeDomColorTargets(frame: FrameMetrics): DomColorTarget[] {
  const { ox, scale, isMobile } = frame;
  if (isMobile) {
    return [
      { id: 'logo', centerX: ox + 55 * scale },
      { id: 'cart', centerX: ox + (292 + 39) * scale },
      { id: 'heroOrder', centerX: ox + (20 + 82) * scale },
    ];
  }
  return [
    { id: 'logo', centerX: ox + (56 + 65) * scale },
    { id: 'nav0', centerX: ox + (480 + 36) * scale },
    { id: 'nav1', centerX: ox + (595 + 45) * scale },
    { id: 'nav2', centerX: ox + (732 + 28) * scale },
    { id: 'nav3', centerX: ox + (825 + 38) * scale },
    { id: 'cart', centerX: ox + (1260 + 62) * scale },
    { id: 'heroOrder', centerX: ox + (1175 + 105) * scale },
  ];
}

interface DomOverlayProps {
  frame: FrameMetrics;
  metrics: AntonMetrics;
  activeFlavour: FlavourKey;
  targetFlavours: DomTargetFlavours;
  cartCount: number;
  selectedPackFlavour: PackFlavourChoice;
  onSelectPackFlavour: (flavour: PackFlavourChoice) => void;
  onSwitchFlavour: (toFlavour?: FlavourKey) => void;
  onAddPack: (flavour: PackFlavourChoice, size: PackSize) => void;
  onOpenCart: () => void;
  onScrollToSection: (idx: number) => void;
}

const TRANSITION_STYLE: CSSProperties = {
  transition: 'color 0.35s ease, background-color 0.35s ease, border-color 0.35s ease',
};

export function DomOverlay({
  frame,
  metrics,
  activeFlavour,
  targetFlavours,
  cartCount,
  selectedPackFlavour,
  onSelectPackFlavour,
  onSwitchFlavour,
  onAddPack,
  onOpenCart,
  onScrollToSection,
}: DomOverlayProps) {
  const [recentlyAddedSize, setRecentlyAddedSize] = useState<PackSize | null>(null);

  const { vw, vh, ox, oy, scale, isMobile } = frame;
  const f = FLAVOURS[activeFlavour];

  const px = (x: number) => ox + x * scale;
  const py = (y: number) => oy + y * scale;
  const antonSize = (capDesign: number) => getAntonFontSize(capDesign * scale, metrics);
  const antonTop = (capCenterYDesign: number, capDesign: number) =>
    getAntonDomTop(py(capCenterYDesign), capDesign * scale, metrics);

  const navItems: Array<{
    id: keyof DomTargetFlavours;
    label: string;
    x: number;
    section: number;
  }> = [
    { id: 'nav0', label: 'FLAVOURS', x: 480, section: 0 },
    { id: 'nav1', label: 'BOTANICALS', x: 595, section: 2 },
    { id: 'nav2', label: 'PACKS', x: 732, section: 3 },
    { id: 'nav3', label: 'STOCKISTS', x: 825, section: 4 },
  ];

  const pillBase: CSSProperties = {
    position: 'absolute',
    borderRadius: '9999px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontFamily: '"Anton", sans-serif',
    fontWeight: 400,
    lineHeight: 1,
    border: 'none',
    cursor: 'pointer',
    pointerEvents: 'auto',
    padding: 0,
    whiteSpace: 'nowrap',
    ...TRANSITION_STYLE,
  };

  // Hero coordinates
  const logoCap = isMobile ? 20 : 28;
  const logoX = isMobile ? 20 : 56;
  const logoY = isMobile ? 34 : 46;

  const cartW = (isMobile ? 78 : 124) * scale;
  const cartH = (isMobile ? 34 : 44) * scale;
  const cartX = px(isMobile ? 292 : 1260);
  const cartY = py(isMobile ? 34 : 46) - cartH / 2;
  const cartCap = isMobile ? 12 : 14;

  const heroOrderW = (isMobile ? 168 : 210) * scale;
  const heroOrderH = (isMobile ? 44 : 52) * scale;
  const heroOrderX = px(isMobile ? 20 : 1174);
  const heroOrderY = py(isMobile ? 768 : 776) - heroOrderH / 2;
  const heroOrderCap = isMobile ? 13 : 15;

  const wordBtnW = (isMobile ? 344 : 1180) * scale;
  const wordBtnH = 0.4 * wordBtnW;
  const wordBtnX = px(isMobile ? 195 : 725) - wordBtnW / 2;
  const wordBtnY = py(isMobile ? 430 : 453) - wordBtnH / 2;

  // Section 1 coordinates (Right flank PURE / SPARK)
  const s1AccentCap = isMobile ? 44 : 116;
  const s1Line1Right = vw - px(1384);
  const s1Line1Top = antonTop(208, s1AccentCap);
  const s1Line2Top = antonTop(338, s1AccentCap);

  const handlePackBuy = (size: PackSize) => {
    onAddPack(selectedPackFlavour, size);
    setRecentlyAddedSize(size);
    window.setTimeout(() => {
      setRecentlyAddedSize((prev) => (prev === size ? null : prev));
    }, 1200);
  };

  return (
    <main
      style={{
        position: 'relative',
        zIndex: 1,
        width: '100%',
        pointerEvents: 'none',
      }}
    >
      {/* SECTION 0: HERO */}
      <section
        aria-label={`${f.word} hero`}
        style={{
          position: 'relative',
          width: '100%',
          height: `${vh}px`,
          pointerEvents: 'none',
          overflow: 'hidden',
        }}
      >
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            onScrollToSection(0);
          }}
          style={{
            position: 'absolute',
            left: `${px(logoX)}px`,
            top: `${antonTop(logoY, logoCap)}px`,
            fontFamily: '"Anton", sans-serif',
            fontWeight: 400,
            fontSize: `${antonSize(logoCap)}px`,
            lineHeight: 1,
            color: FLAVOURS[targetFlavours.logo].logoColor,
            textDecoration: 'none',
            pointerEvents: 'auto',
            whiteSpace: 'nowrap',
            ...TRANSITION_STYLE,
          }}
        >
          NOON&amp;CO
        </a>

        {!isMobile && (
          <nav aria-label="Primary navigation">
            {navItems.map((item) => (
              <a
                key={item.id}
                href={`#section-${item.section}`}
                onClick={(e) => {
                  e.preventDefault();
                  onScrollToSection(item.section);
                }}
                style={{
                  position: 'absolute',
                  left: `${px(item.x)}px`,
                  top: `${antonTop(46, 15)}px`,
                  fontFamily: '"Archivo Narrow", sans-serif',
                  fontWeight: 600,
                  fontSize: `${15 * scale}px`,
                  letterSpacing: '0.04em',
                  lineHeight: 1,
                  color: FLAVOURS[targetFlavours[item.id]].navColor,
                  textDecoration: 'none',
                  textTransform: 'uppercase',
                  pointerEvents: 'auto',
                  whiteSpace: 'nowrap',
                  ...TRANSITION_STYLE,
                }}
              >
                {item.label}
              </a>
            ))}
          </nav>
        )}

        <button
          type="button"
          onClick={onOpenCart}
          aria-label={cartCount > 0 ? `Open bag (${cartCount} items)` : 'Open bag'}
          style={{
            ...pillBase,
            left: `${cartX}px`,
            top: `${cartY}px`,
            width: `${cartW}px`,
            height: `${cartH}px`,
            backgroundColor: FLAVOURS[targetFlavours.cart].pillBg,
            color: FLAVOURS[targetFlavours.cart].pillText,
            fontSize: `${antonSize(cartCap)}px`,
            letterSpacing: '0.03em',
          }}
        >
          {cartCount > 0 ? `BAG (${cartCount})` : 'BAG'}
        </button>

        {/* Interactive Flavour Segmented Control in Hero */}
        <div
          role="group"
          aria-label="Select soda flavour"
          style={{
            position: 'absolute',
            left: `${px(isMobile ? 20 : 56)}px`,
            top: `${py(isMobile ? 86 : 112)}px`,
            display: 'inline-flex',
            alignItems: 'center',
            gap: `${4 * scale}px`,
            padding: `${4 * scale}px`,
            borderRadius: '9999px',
            backgroundColor: COLORS.surfaceAlt,
            border: `1px solid ${COLORS.hairline}`,
            pointerEvents: 'auto',
          }}
        >
          {(['peach', 'guava'] as const).map((key) => {
            const isActive = activeFlavour === key;
            const cfg = FLAVOURS[key];
            return (
              <button
                key={key}
                type="button"
                onClick={() => onSwitchFlavour(key)}
                aria-pressed={isActive}
                style={{
                  border: 'none',
                  borderRadius: '9999px',
                  height: `${(isMobile ? 34 : 36) * scale}px`,
                  padding: `0 ${(isMobile ? 14 : 18) * scale}px`,
                  fontFamily: '"Archivo Narrow", sans-serif',
                  fontWeight: 600,
                  fontSize: `${(isMobile ? 12 : 13) * scale}px`,
                  letterSpacing: '0.05em',
                  whiteSpace: 'nowrap',
                  cursor: 'pointer',
                  backgroundColor: isActive ? cfg.accentColor : 'transparent',
                  color: isActive ? '#ffffff' : COLORS.muted,
                  ...TRANSITION_STYLE,
                }}
              >
                {cfg.word} · {cfg.displayName.toUpperCase()}
              </button>
            );
          })}
        </div>

        {/* Clickable giant word area for signature liquid wipe */}
        <button
          type="button"
          data-testid="switch-flavour-btn"
          onClick={() => onSwitchFlavour()}
          aria-label={`Switch flavour from ${f.word}`}
          style={{
            position: 'absolute',
            left: `${wordBtnX}px`,
            top: `${wordBtnY}px`,
            width: `${wordBtnW}px`,
            height: `${wordBtnH}px`,
            background: 'transparent',
            border: 'none',
            cursor: 'pointer',
            pointerEvents: 'auto',
          }}
        />

        <button
          type="button"
          onClick={() => onAddPack(activeFlavour, 12)}
          style={{
            ...pillBase,
            left: `${heroOrderX}px`,
            top: `${heroOrderY}px`,
            width: `${heroOrderW}px`,
            height: `${heroOrderH}px`,
            backgroundColor: FLAVOURS[targetFlavours.heroOrder].pillBg,
            color: FLAVOURS[targetFlavours.heroOrder].pillText,
            fontSize: `${antonSize(heroOrderCap)}px`,
            letterSpacing: '0.03em',
          }}
        >
          ADD 12-PACK — $28
        </button>

        <div className="sr-only-copy">
          <h1>{f.word}</h1>
          <p>
            {f.copyLine1} {f.copyLine2}
          </p>
        </div>
      </section>

      {/* SECTION 1: CRAFT & NUTRITION SPLIT */}
      <section
        aria-label="Craft and nutrition"
        style={{
          position: 'relative',
          width: '100%',
          height: `${vh}px`,
          pointerEvents: 'none',
          overflow: 'hidden',
        }}
      >
        {/* Desktop Right Accent Callout */}
        {!isMobile && (
          <>
            <div
              aria-hidden="true"
              style={{
                position: 'absolute',
                right: `${s1Line1Right}px`,
                top: `${s1Line1Top}px`,
                fontFamily: '"Anton", sans-serif',
                fontWeight: 400,
                fontSize: `${antonSize(s1AccentCap)}px`,
                lineHeight: 1,
                color: f.accentColor,
                whiteSpace: 'nowrap',
                userSelect: 'none',
                transition: 'color 0.35s ease',
              }}
            >
              PURE
            </div>
            <div
              aria-hidden="true"
              style={{
                position: 'absolute',
                right: `${s1Line1Right}px`,
                top: `${s1Line2Top}px`,
                fontFamily: '"Anton", sans-serif',
                fontWeight: 400,
                fontSize: `${antonSize(s1AccentCap)}px`,
                lineHeight: 1,
                color: f.accentColor,
                whiteSpace: 'nowrap',
                userSelect: 'none',
                transition: 'color 0.35s ease',
              }}
            >
              SPARK
            </div>
          </>
        )}

        {/* Nutrition 3-Column Metrics Card Row */}
        <div
          style={{
            position: 'absolute',
            left: `${px(isMobile ? 20 : 56)}px`,
            top: `${py(isMobile ? 555 : 624)}px`,
            width: `${(isMobile ? 350 : 520) * scale}px`,
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: `${12 * scale}px`,
            pointerEvents: 'auto',
          }}
        >
          {[
            { value: '0G', label: 'ADDED SUGAR' },
            { value: '35', label: 'CALORIES' },
            { value: '18%', label: 'REAL JUICE' },
          ].map((stat) => (
            <div
              key={stat.label}
              style={{
                padding: `${(isMobile ? 12 : 16) * scale}px ${(isMobile ? 10 : 14) * scale}px`,
                backgroundColor: COLORS.surfaceAlt,
                border: `1px solid ${COLORS.hairline}`,
                borderRadius: `${12 * scale}px`,
              }}
            >
              <div
                style={{
                  fontFamily: '"Anton", sans-serif',
                  fontSize: `${(isMobile ? 28 : 34) * scale}px`,
                  lineHeight: 1,
                  color: COLORS.ink,
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                {stat.value}
              </div>
              <div
                style={{
                  fontFamily: '"Archivo Narrow", sans-serif',
                  fontSize: `${(isMobile ? 10 : 12) * scale}px`,
                  fontWeight: 600,
                  letterSpacing: '0.05em',
                  color: COLORS.muted,
                  marginTop: `${6 * scale}px`,
                  whiteSpace: 'nowrap',
                }}
              >
                {stat.label}
              </div>
            </div>
          ))}
        </div>

        {/* Section 1 CTA */}
        <button
          type="button"
          onClick={() => onAddPack(activeFlavour, 12)}
          style={{
            ...pillBase,
            left: `${px(isMobile ? 20 : 56)}px`,
            top: `${py(isMobile ? 765 : 776) - (isMobile ? 22 : 26) * scale}px`,
            width: `${(isMobile ? 190 : 210) * scale}px`,
            height: `${(isMobile ? 44 : 52) * scale}px`,
            backgroundColor: COLORS.ink,
            color: COLORS.stage,
            fontSize: `${antonSize(isMobile ? 13 : 15)}px`,
            letterSpacing: '0.03em',
          }}
        >
          TASTE {f.word} 12-PACK
        </button>

        <div className="sr-only-copy">
          <h2>COLD-PRESSED ORCHARD FRUIT, ZERO SYRUP.</h2>
          <p>0g added sugar, 35 calories, 18% real fruit juice per 330 ml can.</p>
        </div>
      </section>

      {/* SECTION 2: DAYLIGHT PROCESS (Photo Left + Botanicals Right rendered on WebGL canvas) */}
      <section
        aria-label="Daylight cold-pressed process"
        style={{
          position: 'relative',
          width: '100%',
          height: `${vh}px`,
          pointerEvents: 'none',
          overflow: 'hidden',
        }}
      >
        <div className="sr-only-copy">
          <h2>BOTANICALS IN SUNLIGHT.</h2>
          <p>
            White peach &amp; guava cold-pressed juice, steeped ginger &amp; lime, and alpine mineral fizz.
          </p>
        </div>
      </section>

      {/* SECTION 3: PACK BUILDER & YAW SHOWCASE */}
      <section
        aria-label="Shop cases and pack sizes"
        style={{
          position: 'relative',
          width: '100%',
          height: `${vh}px`,
          pointerEvents: 'none',
          overflow: 'hidden',
        }}
      >
        {/* Top Row: Headline Left + Flavour Tabs Right */}
        <div
          style={{
            position: 'absolute',
            left: `${px(isMobile ? 20 : 56)}px`,
            right: `${px(isMobile ? 20 : 56)}px`,
            top: `${py(isMobile ? 42 : 68)}px`,
            display: 'flex',
            flexDirection: isMobile ? 'column' : 'row',
            justifyContent: 'space-between',
            alignItems: isMobile ? 'flex-start' : 'flex-end',
            gap: `${14 * scale}px`,
            pointerEvents: 'auto',
          }}
        >
          <div>
            <div
              style={{
                fontFamily: '"Archivo Narrow", sans-serif',
                fontSize: `${(isMobile ? 11 : 13) * scale}px`,
                fontWeight: 600,
                letterSpacing: '0.06em',
                color: COLORS.muted,
                marginBottom: `${8 * scale}px`,
              }}
            >
              03  /  CHOOSE YOUR CASE
            </div>
            <h2
              style={{
                fontFamily: '"Anton", sans-serif',
                fontSize: `${antonSize(isMobile ? 38 : 66)}px`,
                lineHeight: 0.96,
                margin: 0,
                color: COLORS.ink,
              }}
            >
              STOCK THE FRIDGE.
            </h2>
          </div>

          <div
            role="group"
            aria-label="Choose case flavour"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: `${4 * scale}px`,
              padding: `${4 * scale}px`,
              borderRadius: '9999px',
              backgroundColor: COLORS.surfaceAlt,
              border: `1px solid ${COLORS.hairline}`,
            }}
          >
            {(
              [
                { id: 'peach', label: 'WHITE PEACH' },
                { id: 'guava', label: 'PINK GUAVA' },
                { id: 'variety', label: 'VARIETY MIX' },
              ] as const
            ).map((tab) => {
              const selected = selectedPackFlavour === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onSelectPackFlavour(tab.id)}
                  aria-pressed={selected}
                  style={{
                    border: 'none',
                    borderRadius: '9999px',
                    height: `${(isMobile ? 32 : 38) * scale}px`,
                    padding: `0 ${(isMobile ? 11 : 18) * scale}px`,
                    fontFamily: '"Archivo Narrow", sans-serif',
                    fontWeight: 600,
                    fontSize: `${(isMobile ? 11 : 13) * scale}px`,
                    letterSpacing: '0.04em',
                    whiteSpace: 'nowrap',
                    cursor: 'pointer',
                    backgroundColor: selected ? COLORS.ink : 'transparent',
                    color: selected ? COLORS.stage : COLORS.muted,
                    ...TRANSITION_STYLE,
                  }}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Bottom Pack Builder Grid */}
        <div
          style={{
            position: 'absolute',
            left: `${px(isMobile ? 20 : 56)}px`,
            right: `${px(isMobile ? 20 : 56)}px`,
            top: `${py(isMobile ? 516 : 576)}px`,
            display: 'grid',
            gridTemplateColumns: isMobile ? '1fr' : 'repeat(3, 1fr)',
            gap: `${(isMobile ? 10 : 20) * scale}px`,
            pointerEvents: 'auto',
          }}
        >
          {PACK_OPTIONS.map((pack) => {
            const added = recentlyAddedSize === pack.size;
            return (
              <div
                key={pack.size}
                style={{
                  backgroundColor: COLORS.stage,
                  border: `1px solid ${COLORS.hairline}`,
                  borderRadius: `${(isMobile ? 14 : 18) * scale}px`,
                  padding: isMobile
                    ? `${12 * scale}px ${14 * scale}px`
                    : `${22 * scale}px ${24 * scale}px`,
                  display: 'flex',
                  flexDirection: isMobile ? 'row' : 'column',
                  alignItems: isMobile ? 'center' : 'stretch',
                  justifyContent: 'space-between',
                  gap: `${(isMobile ? 10 : 14) * scale}px`,
                  boxShadow: '0 6px 22px rgba(19, 22, 26, 0.04)',
                }}
              >
                <div>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'baseline',
                      justifyContent: 'space-between',
                      gap: '10px',
                    }}
                  >
                    <h3
                      style={{
                        fontFamily: '"Anton", sans-serif',
                        fontSize: `${(isMobile ? 20 : 28) * scale}px`,
                        lineHeight: 1,
                        margin: 0,
                        color: COLORS.ink,
                      }}
                    >
                      {pack.title.toUpperCase()}
                    </h3>
                    {!isMobile && (
                      <span
                        style={{
                          fontFamily: '"Anton", sans-serif',
                          fontSize: `${26 * scale}px`,
                          color: COLORS.ink,
                          fontVariantNumeric: 'tabular-nums',
                        }}
                      >
                        ${pack.price}
                      </span>
                    )}
                  </div>
                  <div
                    style={{
                      fontFamily: '"Archivo Narrow", sans-serif',
                      fontSize: `${(isMobile ? 11 : 12) * scale}px`,
                      fontWeight: 600,
                      letterSpacing: '0.04em',
                      color: COLORS.muted,
                      marginTop: `${(isMobile ? 4 : 6) * scale}px`,
                    }}
                  >
                    {pack.size} × 330 ML · {pack.perCan.toUpperCase()}
                  </div>
                  {!isMobile && (
                    <p
                      style={{
                        fontFamily: '"Newsreader", serif',
                        fontSize: `${15 * scale}px`,
                        lineHeight: 1.45,
                        color: COLORS.muted,
                        margin: `${10 * scale}px 0 0 0`,
                      }}
                    >
                      {pack.summary}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => handlePackBuy(pack.size)}
                  style={{
                    borderRadius: '9999px',
                    border: 'none',
                    height: `${(isMobile ? 38 : 44) * scale}px`,
                    padding: isMobile ? `0 ${14 * scale}px` : '0 18px',
                    backgroundColor: added ? COLORS.emerald : COLORS.ink,
                    color: '#ffffff',
                    fontFamily: '"Anton", sans-serif',
                    fontSize: `${(isMobile ? 13 : 14) * scale}px`,
                    letterSpacing: '0.04em',
                    whiteSpace: 'nowrap',
                    flexShrink: 0,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    ...TRANSITION_STYLE,
                  }}
                >
                  {added ? (
                    <>
                      <Check size={14} /> ADDED
                    </>
                  ) : isMobile ? (
                    `ADD · $${pack.price}`
                  ) : (
                    `ADD TO BAG — $${pack.price}`
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </main>
  );
}

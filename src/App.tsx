import { useCallback, useEffect, useRef, useState } from 'react';
import { CartDrawer } from './components/CartDrawer';
import {
  computeDomColorTargets,
  DomOverlay,
  type DomTargetFlavours,
} from './components/DomOverlay';
import { FooterSection } from './components/FooterSection';
import {
  addPackToCart,
  type CartItem,
  computeCartSummary,
  type PackFlavourChoice,
  type PackSize,
  removeCartItem,
  updateCartQuantity,
} from './lib/cart';
import { COLORS, type FlavourKey } from './lib/flavours';
import { computeFrame, type FrameMetrics } from './lib/layout';
import { mountNoonScene, type NoonSceneController } from './lib/scene';
import type { AntonMetrics } from './lib/typography';

const INITIAL_TARGET_FLAVOURS: DomTargetFlavours = {
  logo: 'peach',
  nav0: 'peach',
  nav1: 'peach',
  nav2: 'peach',
  nav3: 'peach',
  cart: 'peach',
  heroOrder: 'peach',
};

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<NoonSceneController | null>(null);

  const [frame, setFrame] = useState<FrameMetrics>(() =>
    computeFrame(
      typeof window !== 'undefined' ? window.innerWidth : 1440,
      typeof window !== 'undefined' ? window.innerHeight : 900,
    ),
  );
  const frameRef = useRef<FrameMetrics>(frame);
  frameRef.current = frame;

  const [metrics, setMetrics] = useState<AntonMetrics>({
    capRatio: 0.735,
    capTopOffsetRatio: 0.13,
  });
  const [activeFlavour, setActiveFlavour] = useState<FlavourKey>('peach');
  const [targetFlavours, setTargetFlavours] = useState<DomTargetFlavours>(
    INITIAL_TARGET_FLAVOURS,
  );
  const [selectedPackFlavour, setSelectedPackFlavour] =
    useState<PackFlavourChoice>('peach');
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [veilVisible, setVeilVisible] = useState(true);
  const [veilMounted, setVeilMounted] = useState(true);

  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;
    let cancelled = false;
    let veilTimer: number | null = null;

    mountNoonScene(mount, {
      onFirstFrame: () => {
        if (cancelled) return;
        requestAnimationFrame(() => {
          if (cancelled) return;
          setVeilVisible(false);
          veilTimer = window.setTimeout(() => {
            if (!cancelled) setVeilMounted(false);
          }, 650);
        });
      },
      onFrameMetrics: (nextFrame, nextMetrics) => {
        if (cancelled) return;
        frameRef.current = nextFrame;
        setFrame(nextFrame);
        setMetrics(nextMetrics);
      },
      onFlavourCommit: (flavour) => {
        if (cancelled) return;
        setActiveFlavour(flavour);
        document.body.dataset.flavour = flavour;
      },
      onDomTargetColour: (targetId, flavour) => {
        if (cancelled) return;
        setTargetFlavours((prev) => ({
          ...prev,
          [targetId]: flavour,
        }));
      },
      onGetDomColorTargets: () => computeDomColorTargets(frameRef.current),
      onSwitchStateChange: (active, target) => {
        if (cancelled) return;
        document.body.dataset.switching = active ? 'true' : 'false';
        document.body.dataset.targetFlavour = target;
      },
    }).then((controller) => {
      if (cancelled) {
        controller.dispose();
        return;
      }
      controllerRef.current = controller;
      document.body.dataset.flavour = 'peach';
      document.body.dataset.switching = 'false';
    });

    return () => {
      cancelled = true;
      if (veilTimer !== null) window.clearTimeout(veilTimer);
      controllerRef.current?.dispose();
      controllerRef.current = null;
    };
  }, []);

  const handleSwitchFlavour = useCallback((toFlavour?: FlavourKey) => {
    controllerRef.current?.triggerSwitch(toFlavour);
  }, []);

  const handleAddPack = useCallback((flavour: PackFlavourChoice, size: PackSize) => {
    setCartItems((prev) => addPackToCart(prev, flavour, size));
  }, []);

  const handleUpdateQty = useCallback((id: string, delta: number) => {
    setCartItems((prev) => updateCartQuantity(prev, id, delta));
  }, []);

  const handleRemoveItem = useCallback((id: string) => {
    setCartItems((prev) => removeCartItem(prev, id));
  }, []);

  const handleClearCart = useCallback(() => {
    setCartItems([]);
  }, []);

  const handleScrollToSection = useCallback((idx: number) => {
    controllerRef.current?.scrollToSection(idx);
  }, []);

  const cartSummary = computeCartSummary(cartItems);

  return (
    <div style={{ position: 'relative', minHeight: `${frame.vh * 4}px` }}>
      <div ref={canvasMountRef} />

      <DomOverlay
        frame={frame}
        metrics={metrics}
        activeFlavour={activeFlavour}
        targetFlavours={targetFlavours}
        cartCount={cartSummary.totalItems}
        selectedPackFlavour={selectedPackFlavour}
        onSelectPackFlavour={setSelectedPackFlavour}
        onSwitchFlavour={handleSwitchFlavour}
        onAddPack={handleAddPack}
        onOpenCart={() => setDrawerOpen(true)}
        onScrollToSection={handleScrollToSection}
      />

      <FooterSection
        isMobile={frame.isMobile}
        onScrollToSection={handleScrollToSection}
        onSelectFlavour={(flavour) => handleSwitchFlavour(flavour)}
      />

      <CartDrawer
        open={drawerOpen}
        items={cartItems}
        onClose={() => setDrawerOpen(false)}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onQuickAddDefault={() => handleAddPack('peach', 12)}
        onClearCart={handleClearCart}
      />

      {veilMounted && (
        <div
          aria-hidden="true"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 50,
            backgroundColor: COLORS.stage,
            opacity: veilVisible ? 1 : 0,
            transition: 'opacity 0.6s ease',
            pointerEvents: 'none',
          }}
        />
      )}
    </div>
  );
}

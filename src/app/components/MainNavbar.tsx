import { m, AnimatePresence } from "motion/react";
import { WalletMultiButton } from "@solana/wallet-adapter-react-ui";
import { Button } from "@/app/components/ui/button";
import { ClusterSwitcher } from "@/app/components/ClusterSwitcher";
import { NotificationCenter } from "@/app/components/NotificationCenter";
import { HealthPill } from "@/app/components/HealthPill";
import { useRfqAccounts } from "@/chain/accounts/lists";
import { LIVE_RFQ_STATES } from "@/app/lib/market-stats";
import {
  Plus,
  Menu,
  X,
  TrendingUp,
  Activity,
  Store,
  ListChecks,
  ChevronRight,
  ShieldCheck,
} from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import logo from "figma:asset/6d73120824de2c8c6632c71cddef1ae782b1c254.png";

export type DashboardView = "marketplace" | "my-activity" | "transparency";

interface MainNavbarProps {
  currentView: DashboardView;
  onNavigate: (view: DashboardView) => void;
  onCreateRFQ: () => void;
}

const NAV_ITEMS: Array<{
  id: DashboardView;
  label: string;
  icon: typeof Store;
  description: string;
}> = [
  { id: "marketplace", label: "Marketplace", icon: Store, description: "Browse and quote RFQs" },
  {
    id: "my-activity",
    label: "My Activity",
    icon: ListChecks,
    description: "Your RFQs, quotes, and rewards",
  },
  {
    id: "transparency",
    label: "Transparency",
    icon: ShieldCheck,
    description: "Public ledger of slashed bonds and fees",
  },
];

const ACTIVE_NAV_SPRING = { type: "spring", bounce: 0.2, duration: 0.6 } as const;
const INSTANT = { duration: 0 } as const;

interface IndicatorBox {
  x: number;
  y: number;
  width: number;
  height: number;
  /** Snap without a tween (first paint, resize, font swap) — only a view change slides. */
  instant: boolean;
}

/**
 * Measures the active nav button inside `containerRef` so a single indicator
 * can slide between items. This replaces a shared-layout `layoutId`, which
 * needs LazyMotion's `domMax` feature bundle; animating `x`/`width` works with
 * `domAnimation`. Both are positional keys, so `reducedMotion="user"` snaps
 * them instantly, exactly as it skipped the old layout animation.
 */
function useActiveIndicator(activeId: DashboardView) {
  const containerRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef(new Map<DashboardView, HTMLButtonElement>());
  const lastActive = useRef<DashboardView | null>(null);
  const [box, setBox] = useState<IndicatorBox | null>(null);

  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const slide = lastActive.current !== null && lastActive.current !== activeId;
    lastActive.current = activeId;

    const measure = (instant: boolean) => {
      const el = itemRefs.current.get(activeId);
      // Below `lg` the rail is display:none, so offsets read 0 — hide until visible.
      if (!el || el.offsetWidth === 0) {
        setBox(null);
        return;
      }
      const next = {
        x: el.offsetLeft,
        y: el.offsetTop,
        width: el.offsetWidth,
        height: el.offsetHeight,
      };
      setBox((prev) =>
        prev &&
        prev.x === next.x &&
        prev.y === next.y &&
        prev.width === next.width &&
        prev.height === next.height
          ? prev
          : { ...next, instant: instant || prev === null },
      );
    };

    measure(!slide);
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => measure(true));
    observer.observe(container);
    itemRefs.current.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [activeId]);

  const registerItem = (id: DashboardView) => (el: HTMLButtonElement | null) => {
    if (el) itemRefs.current.set(id, el);
    else itemRefs.current.delete(id);
  };

  return { containerRef, registerItem, box };
}

export function MainNavbar({ currentView, onNavigate, onCreateRFQ }: MainNavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const {
    containerRef: navRailRef,
    registerItem,
    box: indicator,
  } = useActiveIndicator(currentView);

  // Keyboard dismissal for the mobile menu: the backdrop is decorative (see
  // aria-hidden below), so Escape is the non-pointer way out besides the X.
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileMenuOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileMenuOpen]);

  // Same list query Marketplace uses — react-query dedupes on the shared key.
  const { data: rfqRows } = useRfqAccounts();
  const openCount = rfqRows?.filter((row) => row.account.state === "Open").length;
  const liveCount = rfqRows?.filter((row) => LIVE_RFQ_STATES.includes(row.account.state)).length;

  const handleNavigate = (view: DashboardView) => {
    onNavigate(view);
    setMobileMenuOpen(false);
  };

  const handleCreateRFQ = () => {
    onCreateRFQ();
    setMobileMenuOpen(false);
  };

  return (
    <>
      <m.nav
        initial={{ y: -100 }}
        animate={{ y: 0 }}
        className="fixed top-0 left-0 right-0 z-50 bg-surface-page/80 backdrop-blur-xl border-b border-white/10"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between">
            <div className="flex items-center gap-4 sm:gap-8">
              <button
                onClick={() => handleNavigate("marketplace")}
                className="flex items-center gap-2 sm:gap-3 group transition-opacity hover:opacity-80 relative z-10"
              >
                <img src={logo} alt="UnleakTrade Logo" className="h-8 w-8 sm:h-10 sm:w-10" />
                <span className="text-lg sm:text-xl lg:text-2xl font-normal tracking-tight">
                  <span className="text-white/60">Unleak</span>
                  <span className="text-white">Trade</span>
                </span>
              </button>

              <div ref={navRailRef} className="relative hidden lg:flex items-center gap-1">
                {indicator && (
                  <m.div
                    aria-hidden="true"
                    data-testid="active-nav-indicator"
                    className="pointer-events-none absolute left-0 bg-gradient-to-r from-cyan-500/20 to-blue-500/20 border border-cyan-500/30 rounded-lg"
                    style={{ top: indicator.y, height: indicator.height }}
                    initial={false}
                    animate={{ x: indicator.x, width: indicator.width }}
                    transition={indicator.instant ? INSTANT : ACTIVE_NAV_SPRING}
                  />
                )}
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      ref={registerItem(item.id)}
                      onClick={() => handleNavigate(item.id)}
                      className="relative px-4 py-2 rounded-lg text-sm font-medium transition-colors"
                    >
                      <span
                        className={`relative flex items-center gap-2 ${
                          currentView === item.id ? "text-white" : "text-white/60 hover:text-white"
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                        {item.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center gap-3 relative z-10">
              <Button
                onClick={handleCreateRFQ}
                size="sm"
                className="hidden lg:flex bg-gradient-to-r from-purple-500 via-purple-600 to-purple-700 hover:from-purple-600 hover:via-purple-700 hover:to-purple-800 text-white shadow-lg shadow-purple-500/30"
              >
                <Plus className="h-4 w-4 mr-2" />
                Create RFQ
              </Button>

              <div className="hidden md:block">
                <HealthPill />
              </div>

              <NotificationCenter />

              <div className="hidden lg:block">
                <ClusterSwitcher />
              </div>

              <div className="hidden lg:block">
                <WalletMultiButton />
              </div>

              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="lg:hidden p-3 rounded-lg bg-white/5 border border-white/10 hover:bg-white/10 transition-all"
                aria-label="Toggle menu"
              >
                <AnimatePresence mode="wait">
                  {mobileMenuOpen ? (
                    <m.div
                      key="close"
                      initial={{ rotate: -90, opacity: 0 }}
                      animate={{ rotate: 0, opacity: 1 }}
                      exit={{ rotate: 90, opacity: 0 }}
                      transition={{ duration: 0.2 }}
                    >
                      <X className="h-5 w-5 text-white" />
                    </m.div>
                  ) : (
                    <m.div
                      key="menu"
                      initial={{ rotate: 90, opacity: 0 }}
                      animate={{ rotate: 0, opacity: 1 }}
                      exit={{ rotate: -90, opacity: 0 }}
                      transition={{ duration: 0.2 }}
                    >
                      <Menu className="h-5 w-5 text-white" />
                    </m.div>
                  )}
                </AnimatePresence>
              </button>
            </div>
          </div>
        </div>
      </m.nav>

      {/* Backdrop + drawer entrances are CSS-driven (tw-animate-css) so a
          stalled JS tween can never leave the menu invisible or offscreen;
          close unmounts instantly. */}
      {mobileMenuOpen && (
        <>
          <div
            aria-hidden="true"
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 lg:hidden motion-safe:animate-in motion-safe:fade-in motion-safe:duration-200"
          />

          <div
            role="dialog"
            aria-modal="true"
            aria-label="Menu"
            className="fixed top-(--nav-h) right-0 bottom-0 w-full max-w-sm bg-surface-page/98 backdrop-blur-xl border-l border-white/10 z-40 lg:hidden overflow-y-auto motion-safe:animate-in motion-safe:slide-in-from-right motion-safe:duration-300"
          >
            <div className="px-6 pt-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] space-y-4">
              <div>
                <Button
                  onClick={handleCreateRFQ}
                  size="lg"
                  className="w-full bg-gradient-to-r from-purple-500 via-purple-600 to-purple-700 hover:from-purple-600 hover:via-purple-700 hover:to-purple-800 text-white shadow-lg shadow-purple-500/30 font-semibold"
                >
                  <Plus className="h-5 w-5 mr-2" />
                  Create RFQ
                </Button>
              </div>

              <div className="flex flex-col items-center gap-3">
                <HealthPill block />
                <ClusterSwitcher />
                <WalletMultiButton />
              </div>

              <div className="border-t border-white/10" />

              <div className="space-y-2">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const isActive = currentView === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleNavigate(item.id)}
                      className={`w-full px-5 py-4 rounded-xl text-left transition-all group ${
                        isActive
                          ? "bg-gradient-to-r from-cyan-500/20 to-blue-500/10 border border-cyan-500/30 shadow-lg shadow-cyan-500/10"
                          : "bg-white/5 hover:bg-white/10 border border-white/10 hover:border-white/20"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div
                            className={`p-2 rounded-lg ${
                              isActive ? "bg-cyan-500/20" : "bg-white/10 group-hover:bg-white/20"
                            }`}
                          >
                            <Icon
                              className={`h-5 w-5 ${
                                isActive ? "text-cyan-400" : "text-white/60 group-hover:text-white"
                              }`}
                            />
                          </div>
                          <div>
                            <div
                              className={`font-semibold ${
                                isActive ? "text-white" : "text-white/80 group-hover:text-white"
                              }`}
                            >
                              {item.label}
                            </div>
                            <div className="text-xs text-white/40 mt-0.5">{item.description}</div>
                          </div>
                        </div>
                        <ChevronRight
                          className={`h-5 w-5 transition-transform ${
                            isActive
                              ? "text-cyan-400 translate-x-0"
                              : "text-white/30 -translate-x-1 group-hover:translate-x-0 group-hover:text-white/60"
                          }`}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="border-t border-white/10" />

              <div className="space-y-3">
                <div className="text-xs text-white/40 uppercase tracking-wider font-semibold px-2">
                  Quick Stats
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-gradient-to-br from-green-500/10 to-emerald-500/5 backdrop-blur-sm border border-green-500/20 rounded-xl p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <div className="p-1.5 rounded-lg bg-green-500/20">
                        <Activity className="h-3.5 w-3.5 text-green-400" />
                      </div>
                      <div className="text-xs text-white/50">Open</div>
                    </div>
                    <div className="text-2xl font-bold text-white">{openCount ?? "—"}</div>
                    <div className="text-xs text-green-400 mt-0.5">RFQs</div>
                  </div>

                  <div className="bg-gradient-to-br from-cyan-500/10 to-blue-500/5 backdrop-blur-sm border border-cyan-500/20 rounded-xl p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <div className="p-1.5 rounded-lg bg-cyan-500/20">
                        <TrendingUp className="h-3.5 w-3.5 text-cyan-400" />
                      </div>
                      <div className="text-xs text-white/50">Live</div>
                    </div>
                    <div className="text-2xl font-bold text-white">{liveCount ?? "—"}</div>
                    <div className="text-xs text-cyan-400 mt-0.5">RFQs</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </>
  );
}

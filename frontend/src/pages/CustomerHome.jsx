import React, { useEffect, useState } from "react";
import { useLiveCarts } from "../lib/liveCarts";
import { api } from "../lib/api";
import CustomerLayout from "../layouts/CustomerLayout";
import HeroSection from "../components/customer/HeroSection";
import CartMapTracker from "../components/customer/CartMapTracker";
import MenuCatalog from "../components/customer/MenuCatalog";
import MenuDetailModal from "../components/customer/MenuDetailModal";
import VisitGuideSection from "../components/customer/VisitGuideSection";

/** Menu publik dari DB (GET /api/v1/menu), tanpa token. */
function useMenu() {
  const [state, setState] = useState({ menus: [], loading: true, error: "" });
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let alive = true;
    setState((s) => ({ ...s, loading: true, error: "" }));
    api("/menu", { auth: false })
      .then(
        (d) =>
          alive && setState({ menus: d.menu ?? [], loading: false, error: "" }),
      )
      .catch(
        (e) =>
          alive && setState({ menus: [], loading: false, error: e.message }),
      );
    return () => {
      alive = false;
    };
  }, [tick]);
  return { ...state, retry: () => setTick((t) => t + 1) };
}

export default function CustomerHome() {
  const [selectedMenu, setSelectedMenu] = useState(null);
  const { menus, loading, error, retry } = useMenu();

  const live = useLiveCarts();
  const activeCartCount = live.carts.filter((c) => c.status === "aktif").length;
  const totalCartCount = live.carts.length;

  return (
    <CustomerLayout
      activeCartCount={activeCartCount}
      totalCartCount={totalCartCount}
    >
      <HeroSection
        activeCartCount={activeCartCount}
        totalCartCount={totalCartCount}
        menus={menus}
      />

      <CartMapTracker
        carts={live.carts}
        loading={live.loading}
        error={live.error}
        connected={live.connected}
        onRetry={live.retry}
      />

      <MenuCatalog
        menus={menus}
        loading={loading}
        error={error}
        onRetry={retry}
        onSelectMenu={(menu) => setSelectedMenu(menu)}
      />

      <VisitGuideSection />

      <MenuDetailModal
        menu={selectedMenu}
        onClose={() => setSelectedMenu(null)}
      />
    </CustomerLayout>
  );
}

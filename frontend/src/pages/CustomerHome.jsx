import React, { useState } from 'react';
import { CARTS_DATA, MENU_DATA } from '../lib/customerData';
import CustomerLayout from '../layouts/CustomerLayout';
import HeroSection from '../components/customer/HeroSection';
import CartMapTracker from '../components/customer/CartMapTracker';
import MenuCatalog from '../components/customer/MenuCatalog';
import MenuDetailModal from '../components/customer/MenuDetailModal';
import VisitGuideSection from '../components/customer/VisitGuideSection';

export default function CustomerHome() {
  const [selectedMenu, setSelectedMenu] = useState(null);

  const activeCartCount = CARTS_DATA.filter((c) => c.status === 'aktif').length;
  const totalCartCount = CARTS_DATA.length;

  return (
    <CustomerLayout
      activeCartCount={activeCartCount}
      totalCartCount={totalCartCount}
    >
      <HeroSection
        activeCartCount={activeCartCount}
        totalCartCount={totalCartCount}
      />

      <CartMapTracker carts={CARTS_DATA} />

      <MenuCatalog
        menus={MENU_DATA}
        onSelectMenu={(menu) => setSelectedMenu(menu)}
      />

      <VisitGuideSection />

      <MenuDetailModal
        menu={selectedMenu}
        carts={CARTS_DATA}
        onClose={() => setSelectedMenu(null)}
      />
    </CustomerLayout>
  );
}
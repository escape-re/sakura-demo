import { Navigate, Route, Routes } from 'react-router-dom';

import type { SiteConfig } from '../config/site';
import { AboutPage } from '../pages/AboutPage';
import { AdminPage } from '../pages/AdminPage';
import { CartPage } from '../pages/CartPage';
import { CheckoutPage } from '../pages/CheckoutPage';
import { ContactsPage } from '../pages/ContactsPage';
import { HomePage } from '../pages/HomePage';
import { MenuPage } from '../pages/MenuPage';
import { NotFoundPage } from '../pages/NotFoundPage';
import { OrderPage } from '../pages/OrderPage';
import { PaymentPage } from '../pages/PaymentPage';
import { PrivacyPage } from '../pages/PrivacyPage';
import { ReviewsPage } from '../pages/ReviewsPage';
import { CartModeOnly, FeatureRoute } from './guards';

interface AppRoutesProps {
  readonly config: SiteConfig;
}

/**
 * The single route table from the spec. Used by the browser router in
 * production and by the memory router in tests, so paths never diverge.
 */
export function AppRoutes({ config }: AppRoutesProps) {
  const { features } = config;

  return (
    <Routes>
      <Route path="/" element={<HomePage config={config} />} />
      <Route path="/menu" element={<Navigate to="/menu/sushi" replace />} />
      <Route path="/menu/:category" element={<MenuPage config={config} />} />
      <Route path="/menu/:category/:subcategory" element={<MenuPage config={config} />} />
      <Route
        path="/cart"
        element={
          <CartModeOnly config={config}>
            <CartPage config={config} />
          </CartModeOnly>
        }
      />
      <Route
        path="/checkout"
        element={
          <CartModeOnly config={config}>
            <CheckoutPage config={config} />
          </CartModeOnly>
        }
      />
      <Route
        path="/payment"
        element={
          <CartModeOnly config={config}>
            <PaymentPage config={config} />
          </CartModeOnly>
        }
      />
      <Route
        path="/order/:number"
        element={
          <CartModeOnly config={config}>
            <OrderPage config={config} />
          </CartModeOnly>
        }
      />
      <Route
        path="/reviews"
        element={
          <FeatureRoute config={config} enabled={features.reviews}>
            <ReviewsPage config={config} />
          </FeatureRoute>
        }
      />
      <Route path="/about" element={<AboutPage config={config} />} />
      <Route path="/contacts" element={<ContactsPage config={config} />} />
      <Route path="/privacy" element={<PrivacyPage config={config} />} />
      <Route
        path="/admin"
        element={
          <FeatureRoute config={config} enabled={features.demoAdmin}>
            <AdminPage config={config} />
          </FeatureRoute>
        }
      />
      <Route path="*" element={<NotFoundPage config={config} />} />
    </Routes>
  );
}

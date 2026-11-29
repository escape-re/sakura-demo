import { Navigate, Route, Routes, useParams } from 'react-router-dom';

import type { SiteConfig } from '../config/site';
import { resolveMenuRoute } from '../menu';
import { AdminPage } from '../pages/AdminPage';
import { CartPage } from '../pages/CartPage';
import { CheckoutPage } from '../pages/CheckoutPage';
import { HomePage } from '../pages/HomePage';
import { InfoPage } from '../pages/InfoPage';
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
 * Old menu URLs survive as hashes into the single home-page menu block.
 * Unknown categories and subcategories fall back to the block itself.
 */
function menuAnchor(categoryId: string | undefined, subcategoryId: string | undefined): string {
  const resolved = resolveMenuRoute(categoryId, subcategoryId);

  if (resolved === null) {
    return 'menu';
  }

  return resolved.subcategory === null
    ? `menu-${resolved.category.id}`
    : `menu-${resolved.category.id}-${resolved.subcategory.id}`;
}

/** `/menu`, `/menu/:category` and `/menu/:category/:subcategory` redirect to `/#...`. */
function MenuRedirect() {
  const { category, subcategory } = useParams<{ category?: string; subcategory?: string }>();

  return <Navigate to={`/#${menuAnchor(category, subcategory)}`} replace />;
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
      <Route path="/menu" element={<MenuRedirect />} />
      <Route path="/menu/:category" element={<MenuRedirect />} />
      <Route path="/menu/:category/:subcategory" element={<MenuRedirect />} />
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
      <Route path="/info" element={<InfoPage config={config} />} />
      <Route path="/about" element={<Navigate to="/info" replace />} />
      <Route path="/contacts" element={<Navigate to="/info" replace />} />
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

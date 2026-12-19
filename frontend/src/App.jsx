import { lazy, Suspense, useEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { PageLoader } from './components/ui';
import MainLayout from './layouts/MainLayout';
import { AdminRoute, CustomerRoute, GuestRoute } from './routes/guards';

const Home = lazy(() => import('./pages/Home'));
const Products = lazy(() => import('./pages/Products'));
const CctvCameras = lazy(() => import('./pages/CctvCameras'));
const ProductDetails = lazy(() => import('./pages/ProductDetails'));
const Cart = lazy(() => import('./pages/Cart'));
const Checkout = lazy(() => import('./pages/Checkout'));
const OrderSuccess = lazy(() => import('./pages/OrderSuccess'));
const KhaltiCallback = lazy(() => import('./pages/KhaltiCallback'));
const Login = lazy(() => import('./pages/auth/Login'));
const Register = lazy(() => import('./pages/auth/Register'));
const ForgotPassword = lazy(() => import('./pages/auth/ForgotPassword'));
const ResetPassword = lazy(() => import('./pages/auth/ResetPassword'));
const About = lazy(() => import('./pages/About'));
const Contact = lazy(() => import('./pages/Contact'));
const Faq = lazy(() => import('./pages/Faq'));
const PolicyPage = lazy(() => import('./pages/PolicyPage'));
const TrackOrder = lazy(() => import('./pages/TrackOrder'));
const Wishlist = lazy(() => import('./pages/Wishlist'));
const Invoice = lazy(() => import('./pages/Invoice'));
const NotFound = lazy(() => import('./pages/NotFound'));

const AccountLayout = lazy(() => import('./layouts/AccountLayout'));
const AccountOverview = lazy(() => import('./customer/AccountOverview'));
const Profile = lazy(() => import('./customer/Profile'));
const MyOrders = lazy(() => import('./customer/MyOrders'));
const CustomerOrderDetails = lazy(() => import('./customer/OrderDetails'));
const ChangePassword = lazy(() => import('./customer/ChangePassword'));
const CustomerReturns = lazy(() => import('./customer/Returns'));

const AdminLogin = lazy(() => import('./admin/AdminLogin'));
const AdminLayout = lazy(() => import('./layouts/AdminLayout'));
const Dashboard = lazy(() => import('./admin/Dashboard'));
const AdminProducts = lazy(() => import('./admin/Products'));
const ProductForm = lazy(() => import('./admin/ProductForm'));
const Categories = lazy(() => import('./admin/Categories'));
const AdminOrders = lazy(() => import('./admin/Orders'));
const AdminOrderDetails = lazy(() => import('./admin/OrderDetails'));
const Customers = lazy(() => import('./admin/Customers'));
const CustomerDetails = lazy(() => import('./admin/CustomerDetails'));
const Inventory = lazy(() => import('./admin/Inventory'));
const AdminChat = lazy(() => import('./admin/Chat'));
const AdminCoupons = lazy(() => import('./admin/CommerceAdmin').then((m) => ({ default: m.AdminCoupons })));
const AdminReviews = lazy(() => import('./admin/CommerceAdmin').then((m) => ({ default: m.AdminReviews })));
const AdminReturns = lazy(() => import('./admin/CommerceAdmin').then((m) => ({ default: m.AdminReturns })));
const AdminInbox = lazy(() => import('./admin/CommerceAdmin').then((m) => ({ default: m.AdminInbox })));

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [pathname]);
  return null;
}

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route element={<MainLayout />}>
            <Route index element={<Home />} />
            <Route path="products" element={<Products />} />
            <Route path="cctv" element={<CctvCameras />} />
            <Route path="products/:id" element={<ProductDetails />} />
            <Route path="cart" element={<Cart />} />
            <Route path="about" element={<About />} />
            <Route path="contact" element={<Contact />} />
            <Route path="faq" element={<Faq />} />
            <Route path="privacy" element={<PolicyPage type="privacy" />} />
            <Route path="terms" element={<PolicyPage type="terms" />} />
            <Route path="returns" element={<PolicyPage type="returns" />} />
            <Route path="shipping" element={<PolicyPage type="shipping" />} />
            <Route path="warranty" element={<PolicyPage type="warranty" />} />
            <Route path="track-order" element={<TrackOrder />} />

            <Route element={<GuestRoute />}>
              <Route path="login" element={<Login />} />
              <Route path="register" element={<Register />} />
              <Route path="forgot-password" element={<ForgotPassword />} />
              <Route path="reset-password/:token" element={<ResetPassword />} />
            </Route>

            <Route element={<CustomerRoute />}>
              <Route path="checkout" element={<Checkout />} />
              <Route path="wishlist" element={<Wishlist />} />
              <Route path="order-success/:id" element={<OrderSuccess />} />
              <Route path="account/orders/:id/invoice" element={<Invoice />} />
              <Route path="payment/khalti/callback" element={<KhaltiCallback />} />
              <Route path="account" element={<AccountLayout />}>
                <Route index element={<AccountOverview />} />
                <Route path="profile" element={<Profile />} />
                <Route path="orders" element={<MyOrders />} />
                <Route path="orders/:id" element={<CustomerOrderDetails />} />
                <Route path="returns" element={<CustomerReturns />} />
                <Route path="password" element={<ChangePassword />} />
              </Route>
            </Route>

            <Route path="*" element={<NotFound />} />
          </Route>

          <Route element={<GuestRoute />}>
            <Route path="admin/login" element={<AdminLogin />} />
          </Route>

          <Route path="admin" element={<AdminRoute />}>
            <Route element={<AdminLayout />}>
              <Route index element={<Dashboard />} />
              <Route path="chat" element={<AdminChat />} />
              <Route path="products" element={<AdminProducts />} />
              <Route path="products/new" element={<ProductForm />} />
              <Route path="products/:id/edit" element={<ProductForm />} />
              <Route path="categories" element={<Categories />} />
              <Route path="orders" element={<AdminOrders />} />
              <Route path="orders/:id" element={<AdminOrderDetails />} />
              <Route path="customers" element={<Customers />} />
              <Route path="customers/:id" element={<CustomerDetails />} />
              <Route path="inventory" element={<Inventory />} />
              <Route path="coupons" element={<AdminCoupons />} />
              <Route path="reviews" element={<AdminReviews />} />
              <Route path="returns" element={<AdminReturns />} />
              <Route path="inbox" element={<AdminInbox />} />
            </Route>
          </Route>
        </Routes>
      </Suspense>
    </>
  );
}

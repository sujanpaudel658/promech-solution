import { Outlet } from 'react-router-dom';
import ChatWidget from '../components/ChatWidget';
import CookieNotice from '../components/CookieNotice';
import Footer from '../components/Footer';
import Navbar from '../components/Navbar';

export default function MainLayout() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
      <ChatWidget />
      <CookieNotice />
    </div>
  );
}

import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AppLayout } from './layouts/AppLayout';
import { HomePage } from './components/home/HomePage';
import { InventoryPage } from './components/inventory/InventoryPage';
import { ProductList } from './components/inventory/ProductList';
import { ProductDetail } from './components/product/ProductDetail';
import { RetrofitStudio } from './components/retrofit/RetrofitStudio';
import { ChatPage } from './components/chat/ChatPage';
import { LoginPage } from './components/auth/LoginPage';
import { RegisterPage } from './components/auth/RegisterPage';
import { ProtectedRoute } from './components/auth/ProtectedRoute';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public auth routes */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        {/* Protected app routes */}
        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/inventory" element={<InventoryPage />} />
            <Route path="/inventory/vendor/:vendorId" element={<ProductList />} />
            <Route path="/inventory/category/:categoryId" element={<ProductList />} />
            <Route path="/inventory/product/:productId" element={<ProductDetail />} />
            <Route path="/retrofit" element={<RetrofitStudio />} />
            <Route path="/chat" element={<ChatPage />} />
            <Route path="/chat/:sessionId" element={<ChatPage />} />
          </Route>
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;

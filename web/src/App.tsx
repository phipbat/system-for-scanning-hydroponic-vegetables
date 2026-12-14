import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './lib/auth';
import Layout from './components/Layout';
import { Loading } from './components/ui';

import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Growth from './pages/Growth';
import GrowthDetail from './pages/GrowthDetail';
import History from './pages/History';
import ChatDetail from './pages/ChatDetail';
import Cameras from './pages/Cameras';
import Profile from './pages/Profile';

export default function App() {
    const { user, loading } = useAuth();

    // รอตรวจ token กับเซิร์ฟเวอร์ก่อน ไม่งั้นจะเด้งไปหน้า login แวบหนึ่งทุกครั้งที่รีเฟรช
    if (loading) {
        return <div className="flex min-h-screen items-center justify-center"><Loading label="กำลังตรวจสอบสิทธิ์..." /></div>;
    }

    if (!user) {
        return (
            <Routes>
                <Route path="/login" element={<Login />} />
                <Route path="*" element={<Navigate to="/login" replace />} />
            </Routes>
        );
    }

    return (
        <Routes>
            <Route path="/login" element={<Navigate to="/" replace />} />
            <Route element={<Layout />}>
                <Route path="/" element={<Dashboard />} />
                <Route path="/growth" element={<Growth />} />
                <Route path="/growth/:id" element={<GrowthDetail />} />
                <Route path="/history" element={<History />} />
                <Route path="/history/chat/:id" element={<ChatDetail />} />
                <Route path="/cameras" element={<Cameras />} />
                <Route path="/profile" element={<Profile />} />
                <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
        </Routes>
    );
}

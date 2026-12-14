import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
    type AuthUser, clearAuth, getStoredUser, getToken,
    fetchMe, setStoredUser, setUnauthorizedHandler,
} from './api';

type AuthContextValue = {
    user: AuthUser | null;
    loading: boolean;
    setUser: (user: AuthUser) => void;
    logout: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUserState] = useState<AuthUser | null>(getStoredUser);
    const [loading, setLoading] = useState(Boolean(getToken()));

    useEffect(() => {
        // token หมดอายุระหว่างใช้งาน → ล้างสถานะให้ router พาไปหน้า login เอง
        setUnauthorizedHandler(() => setUserState(null));
    }, []);

    useEffect(() => {
        if (!getToken()) {
            setLoading(false);
            return;
        }
        // ยืนยันกับเซิร์ฟเวอร์ว่า token ยังใช้ได้ และดึงข้อมูลล่าสุดมาแทนของที่แคชไว้
        fetchMe()
            .then(fresh => {
                setStoredUser(fresh);
                setUserState(fresh);
            })
            .catch(() => setUserState(null))
            .finally(() => setLoading(false));
    }, []);

    const value = useMemo<AuthContextValue>(() => ({
        user,
        loading,
        setUser: (next: AuthUser) => {
            setStoredUser(next);
            setUserState(next);
        },
        logout: () => {
            clearAuth();
            setUserState(null);
        },
    }), [user, loading]);

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (!context) throw new Error('useAuth ต้องอยู่ภายใน AuthProvider');
    return context;
}

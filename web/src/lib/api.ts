const TOKEN_KEY = 'plantoeye_token';
const USER_KEY = 'plantoeye_user';

export type AuthUser = {
    id: number;
    name: string;
    display_name: string | null;
    email: string;
    role: string;
    profile_image: string | null;
    profile_image_url: string;
};

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (token: string) => localStorage.setItem(TOKEN_KEY, token);

export const getStoredUser = (): AuthUser | null => {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) return null;
    try {
        return JSON.parse(raw) as AuthUser;
    } catch {
        return null;
    }
};
export const setStoredUser = (user: AuthUser) => localStorage.setItem(USER_KEY, JSON.stringify(user));

export const clearAuth = () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
};

export class ApiError extends Error {
    status: number;
    constructor(message: string, status: number) {
        super(message);
        this.status = status;
    }
}

/** ถูกเรียกเมื่อ token หมดอายุ เพื่อให้ AuthProvider เด้งกลับหน้า login */
let onUnauthorized: (() => void) | null = null;
export const setUnauthorizedHandler = (handler: () => void) => {
    onUnauthorized = handler;
};

type Options = Omit<RequestInit, 'body'> & { body?: unknown };

export async function api<T = any>(endpoint: string, options: Options = {}): Promise<T> {
    const { body, headers, ...rest } = options;
    const token = getToken();
    const isFormData = body instanceof FormData;

    const response = await fetch(`/api${endpoint}`, {
        ...rest,
        headers: {
            Accept: 'application/json',
            ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
            ...(headers as Record<string, string> | undefined),
        },
        body: isFormData ? body : body !== undefined ? JSON.stringify(body) : undefined,
    });

    const text = await response.text();
    let data: any = {};
    if (text) {
        try {
            data = JSON.parse(text);
        } catch {
            data = {};
        }
    }

    if (!response.ok) {
        if (response.status === 401) {
            clearAuth();
            onUnauthorized?.();
        }
        throw new ApiError(data.message ?? `เกิดข้อผิดพลาด (${response.status})`, response.status);
    }

    return data as T;
}

/* ------------------------------ ชนิดข้อมูล ------------------------------ */

export type Analysis = {
    id: number;
    camera_id: number | null;
    plant_id: number | null;
    plant_name: string;
    identified_species: string | null;
    health_status: string;
    ph_value: string | null;
    ec_value: string | null;
    plant_height: string | null;
    canopy_width: string | null;
    leaf_width: string | null;
    leaf_count: number | null;
    fresh_weight_with_root: string | null;
    diagnosis_summary: string | null;
    diagnosis_details: string | null;
    recommendation: string | null;
    confidence: string;
    severity: string;
    source: string;
    image_path: string | null;
    timestamp: string;
    plants?: { name: string } | null;
    cameras?: { name: string } | null;
};

export type Plant = {
    id: number;
    name: string;
    species: string | null;
    variety: string | null;
    location: string | null;
    system_type: string;
    ph_target: string;
    ec_target: string;
    planted_at: string | null;
    status: 'growing' | 'harvested' | 'dead';
    created_at: string | null;
    analyses_count?: number;
    latestAnalysis?: Analysis | null;
    analyses?: Analysis[];
};

export type Camera = {
    id: number;
    name: string;
    location: string | null;
    stream_url: string | null;
    connection_type: string;
    status: string;
    created_at: string | null;
};

export type ChatSessionSummary = {
    id: string;
    title: string;
    last_message: string | null;
    timestamp: number;
};

export type ChatMessage = {
    id: string;
    chat_session_id: string;
    text: string;
    sender: 'user' | 'bot';
    image_path: string | null;
    timestamp: number;
};

export type DashboardData = {
    stats: {
        total_analyses: number;
        today_analyses: number;
        total_plants: number;
        active_cameras: number;
    };
    latest_plant: Plant | null;
    latest_analysis: Analysis | null;
};

/* ------------------------------ ตัวช่วยเรียก ------------------------------ */

export const login = async (email: string, password: string) => {
    const data = await api<{ token: string; user: AuthUser }>('/auth/login', {
        method: 'POST',
        body: { email, password },
    });
    setToken(data.token);
    setStoredUser(data.user);
    return data;
};

export const fetchDashboard = () =>
    api<{ data: DashboardData }>('/dashboard').then(r => r.data);

export const fetchHistory = (type: string) =>
    api<{ data: any[]; type: string }>(`/dashboard/history?type=${encodeURIComponent(type)}`).then(r => r.data);

export const fetchPlants = () =>
    api<{ data: Plant[] }>('/plants').then(r => r.data);

export const fetchPlant = (id: number | string) =>
    api<{ data: Plant }>(`/plants/${id}`).then(r => r.data);

export const createPlant = (body: Record<string, unknown>) =>
    api<{ data: Plant }>('/plants', { method: 'POST', body });

export const deletePlant = (id: number) =>
    api(`/plants/${id}`, { method: 'DELETE' });

export const fetchCameras = () =>
    api<{ data: Camera[] }>('/cameras').then(r => r.data);

export const createCamera = (body: { name: string; stream_url?: string }) =>
    api<{ data: Camera }>('/cameras', { method: 'POST', body });

export const deleteCamera = (id: number) =>
    api(`/cameras/${id}`, { method: 'DELETE' });

export const fetchChatSession = (id: string) =>
    api<{ session: ChatSessionSummary & { messages: ChatMessage[] } }>(`/chats/${id}`).then(r => r.session);

export const sendChatMessage = (id: string, message: string) =>
    api<{ data: { userMessage: ChatMessage; botMessage: ChatMessage } }>(`/chats/${id}/message`, {
        method: 'POST',
        body: { message },
    }).then(r => r.data);

export const deleteChatSession = (id: string) =>
    api(`/chats/${id}`, { method: 'DELETE' });

export const fetchMe = () => api<AuthUser>('/user');

export const updateMe = (body: Partial<Pick<AuthUser, 'name' | 'display_name' | 'email'>>) =>
    api<AuthUser>('/user', { method: 'PUT', body });

export const changePassword = (current_password: string, new_password: string) =>
    api('/auth/change-password', { method: 'POST', body: { current_password, new_password } });

export const uploadProfileImage = (file: File) => {
    const form = new FormData();
    form.append('profile_image', file);
    return api<{ data: AuthUser }>('/user/profile-image', { method: 'POST', body: form }).then(r => r.data);
};

export const deleteProfileImage = () =>
    api<{ data: AuthUser }>('/user/profile-image', { method: 'DELETE' }).then(r => r.data);

export const deleteAnalysis = (id: number) =>
    api(`/camera/sync-analysis/${id}`, { method: 'DELETE' });

import Constants from 'expo-constants';
import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * หาที่อยู่ของหลังบ้านเอง
 *
 * เดิมอ่าน EXPO_PUBLIC_API_BASE_URL ก่อนเป็นอันดับแรก ซึ่งเป็นค่าที่ฝังไว้ในไฟล์ .env
 * พอย้ายเครือข่าย (สลับ wifi, เสียบ/ถอดสาย LAN, ไปอีกที่) IP เครื่องเปลี่ยน
 * แต่ค่าใน .env ยังเป็นของเก่า แอปเลยยิงไปที่ IP ที่ไม่มีอยู่แล้วและล็อกอินไม่ได้
 *
 * ตอนรันผ่าน dev server เรารู้ IP ของเครื่องอยู่แล้วจาก host ที่แอปต่อ Metro อยู่
 * ซึ่งเป็นเครื่องเดียวกับที่รันหลังบ้าน จึงเชื่อค่านี้ก่อน แล้วค่อยตกไปใช้ .env
 */
// เซิร์ฟเวอร์ออนไลน์หลัก (Cloudflare Workers) ใช้เป็นค่าตั้งต้นของแอปที่ build แล้ว
// กันกรณีอัปเดต OTA ถูกสร้างโดยไม่มี EXPO_PUBLIC_API_BASE_URL แล้วแอปหลุดไปหา 10.0.2.2 จนใช้งานไม่ได้ทั้งแอป
const PRODUCTION_API_URL = 'https://plantoeye-api.phipbat.workers.dev';

const getApiBaseUrl = () => {
    // ตั้งเซิร์ฟเวอร์ออนไลน์ถาวรไว้ (https เช่น Cloudflare) ใช้ตัวนั้นเสมอ ทั้งตอน dev และแอปที่ build แล้ว
    // ที่อยู่แบบนี้ไม่เปลี่ยนตามเครือข่าย จึงไม่มีปัญหา IP เก่าค้างใน .env
    const envUrl = process.env.EXPO_PUBLIC_API_BASE_URL;
    if (envUrl?.startsWith('https://')) return envUrl.replace(/\/+$/, '');

    // host ที่แอปกำลังคุยกับ Metro อยู่ = เครื่องที่รันหลังบ้าน
    const hostUri = Constants.expoConfig?.hostUri || (Constants as any).expoGoConfig?.debuggerHost;
    if (hostUri) {
        const ip = hostUri.split(':')[0];
        // localhost บนอีมูเลเตอร์ต้องใช้ 10.0.2.2 ถึงจะถึงเครื่องแม่
        const host = ip === 'localhost' || ip === '127.0.0.1' ? '10.0.2.2' : ip;
        return `http://${host}:8000`;
    }

    // build จริงไม่มี dev server ให้ถาม ใช้ค่าที่ตั้งไว้แทน
    if (envUrl) return envUrl;

    const extraUrl: any = (Constants.expoConfig as any)?.extra?.apiBaseUrl;
    if (extraUrl) return extraUrl as string;

    // แอปที่ build แล้ว (ไม่ใช่โหมด dev) ต้องคุยกับเซิร์ฟเวอร์ออนไลน์เสมอ
    if (!__DEV__) return PRODUCTION_API_URL;

    return 'http://10.0.2.2:8000';
};

export const API_BASE_URL = getApiBaseUrl();

const TOKEN_KEY = '@auth_token';
const USER_KEY = '@auth_user';

// การจัดการ Token
export const saveToken = async (token: string) => {
    await AsyncStorage.setItem(TOKEN_KEY, token);
};

export const getToken = async (): Promise<string | null> => {
    return AsyncStorage.getItem(TOKEN_KEY);
};

export const removeToken = async () => {
    await AsyncStorage.removeItem(TOKEN_KEY);
    await AsyncStorage.removeItem(USER_KEY);
};

export type AuthUser = {
    id: number;
    name: string;
    display_name?: string | null;
    email: string;
    role?: string | null;
    profile_image?: string | null;
    profile_image_url?: string | null;
};

export const saveUser = async (user: AuthUser) => {
    await AsyncStorage.setItem(USER_KEY, JSON.stringify(user));
};

export const getUser = async (): Promise<AuthUser | null> => {
    // ระบบล็อกอินปิดอยู่ จึงไม่มีข้อมูลผู้ใช้เก็บไว้ในเครื่อง ดึงจากเซิร์ฟเวอร์ (บัญชีกลาง) แล้วเก็บไว้
    // ถ้าเน็ตหลุดค่อยใช้ค่าที่เคยเก็บไว้
    try {
        const fresh = await apiFetch('/user');
        const user = (fresh?.data ?? fresh) as AuthUser;
        if (user?.id) {
            await saveUser(user);
            return user;
        }
    } catch {
        // ใช้ค่าในเครื่องแทน
    }
    const raw = await AsyncStorage.getItem(USER_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as AuthUser;
};

// Helper สำหรับการเรียก API พร้อมจัดการ Token
const apiFetch = async (endpoint: string, options: RequestInit = {}) => {
    const token = await getToken();
    const url = `${API_BASE_URL}/api${endpoint}`;
    
    const headers: any = {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        ...(options.headers || {}),
    };

    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }

    try {
        const res = await fetch(url, {
            ...options,
            headers,
        });

        const text = await res.text();
        let data: any;
        try {
            data = JSON.parse(text);
        } catch {
            // ข้อมูลเก่าในฐานข้อมูลอาจมี \0 หรือ control chars → clean แล้ว parse ใหม่
            const cleaned = text
                .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '') // actual control chars
                .replace(/\\[0-9]/g, '');                            // \0-\9 ไม่ valid ใน JSON
            try {
                data = JSON.parse(cleaned);
            } catch {
                data = {};
            }
        }

        if (!res.ok) {
            if (res.status === 401) {
                await removeToken(); // Token หมดอายุ หรือไม่ถูกต้อง
            }
            // แนบ status ไว้ด้วย ผู้เรียกจะได้แยกกรณีได้ เช่น 404 = ไม่มีอยู่แล้ว
            const error: any = new Error(data.message || `API Error (${res.status})`);
            error.status = res.status;
            throw error;
        }
        return data;
    } catch (error: any) {
        if (error.message.includes('Network request failed')) {
            console.error(`Network Error calling: ${url}`);
            throw new Error(`ไม่สามารถเชื่อมต่อกับเซิร์ฟเวอร์ได้ที่:\n${API_BASE_URL}\n\nกรุณาตรวจสอบว่า:\n1. เซิร์ฟเวอร์รันอยู่ (0.0.0.0)\n2. มือถือและคอมฯ อยู่ WiFi วงเดียวกัน\n3. ปิด Firewall ที่คอมพิวเตอร์พอร์ท 8000`);
        }
        throw error;
    }
};

// ระบบพิสูจน์ตัวตน (Auth API)
export const apiLogin = async (email: string, password: string) => {
    const data = await apiFetch('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
    });
    await saveToken(data.token);
    if (data.user) {
        await saveUser(data.user);
    }
    return data;
};

export const apiChangePassword = async (passwordData: any) => {
    return apiFetch('/auth/change-password', {
        method: 'POST',
        body: JSON.stringify(passwordData),
    });
};

export const apiRegister = async (name: string, email: string, password: string) => {
    const data = await apiFetch('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ name, email, password, password_confirmation: password }),
    });
    await saveToken(data.token);
    if (data.user) {
        await saveUser(data.user);
    }
    return data;
};

export const apiForgotPassword = async (email: string) => {
    return apiFetch('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email }),
    });
};

export const apiMe = async (): Promise<AuthUser> => {
    const user = await apiFetch('/user', { method: 'GET' });
    await saveUser(user);
    return user;
};

export const apiUpdateUser = async (userData: Partial<AuthUser>): Promise<AuthUser> => {
    const user = await apiFetch('/user', {
        method: 'PUT',
        body: JSON.stringify(userData),
    });
    await saveUser(user);
    return user;
};

// ระบบจัดการพืช (Plants API)
export interface PlantRecord {
    id: number;
    name: string;
    species?: string;
    variety?: string;
    location?: string;
    system_type: string;
    ph_target?: number;
    ec_target?: number;
    planted_at?: string;
    status: 'growing' | 'harvested' | 'dead';
    /** ฟาร์มที่ต้นนี้อยู่ */
    farm_id?: number | null;
    /** กล้องที่ผูกกับต้นนี้ null = ยังไม่ผูก */
    camera_id?: number | null;
    camera?: { id: number; name: string; status: string; auto_times?: string | null } | null;
    analyses_count?: number;
    analyses?: CameraAnalysisRecord[];
    latestAnalysis?: CameraAnalysisRecord;
    latest_analysis?: CameraAnalysisRecord;
}

/** ฟาร์ม 1 ฟาร์มมีหลายต้น แต่ละต้นมีรหัส P-xxxx ผลสแกนผูกกับต้น */
export interface FarmRecord {
    id: number;
    name: string;
    location?: string | null;
    status?: string;
    plants_count?: number;
    analyses_count?: number;
    plants_with_issues?: number;
    last_scan_at?: string | null;
}

/** เซิร์ฟเวอร์รุ่นเก่ายังไม่มี /farms ให้ถือว่าทุกต้นอยู่ฟาร์มเดียว (id 0) */
const FALLBACK_FARM: FarmRecord = { id: 0, name: 'ฟาร์มของฉัน' };

export const fetchFarms = async (): Promise<FarmRecord[]> => {
    try {
        const res = await apiFetch('/farms');
        const farms: FarmRecord[] = (res.data || []).map((f: any) => ({ ...f, id: Number(f.id) }));
        return farms.length ? farms : [FALLBACK_FARM];
    } catch (e) {
        return [FALLBACK_FARM];
    }
};

export const createFarm = async (data: { name: string; location?: string | null }) => {
    const res = await apiFetch('/farms', { method: 'POST', body: JSON.stringify(data) });
    return res.data as FarmRecord;
};

export const updateFarm = async (id: number, data: { name?: string; location?: string | null }) => {
    const res = await apiFetch(`/farms/${id}`, { method: 'PUT', body: JSON.stringify(data) });
    return res.data as FarmRecord;
};

export const deleteFarm = async (id: number) => {
    return apiFetch(`/farms/${id}`, { method: 'DELETE' });
};

/** farmId ว่างหรือ 0 = ทุกต้นของบัญชี */
export const fetchPlants = async (farmId?: number | null): Promise<PlantRecord[]> => {
    const res = await apiFetch(farmId ? `/plants?farm_id=${farmId}` : '/plants');
    const plants: PlantRecord[] = res.data || [];
    return plants.map(p => ({ ...p, farm_id: p.farm_id != null ? Number(p.farm_id) : null }));
};

export const fetchPlantDetail = async (id: number): Promise<PlantRecord> => {
    const res = await apiFetch(`/plants/${id}`);
    return res.data;
};

export const createPlant = async (plantData: Partial<PlantRecord>) => {
    return apiFetch('/plants', {
        method: 'POST',
        body: JSON.stringify(plantData),
    });
};

/** ผูกหรือเลิกผูกกล้องกับแปลง ส่ง null เพื่อเลิกผูก */
export const setPlantCamera = async (plantId: number, cameraId: number | null) => {
    const res = await apiFetch(`/plants/${plantId}`, {
        method: 'PUT',
        body: JSON.stringify({ camera_id: cameraId }),
    });
    return res.data as PlantRecord;
};

export const deletePlant = async (id: number) => {
    return apiFetch(`/plants/${id}`, {
        method: 'DELETE',
    });
};

/** รูปหนึ่งใบของการวิเคราะห์ — spot คือจุดที่ถ่าย (1-4) */
export interface AnalysisImage {
    id: number;
    camera_analysis_id: number;
    image_path: string;
    spot: number;
    sort_order: number;
}

/** ข้อมูลที่ส่งขึ้นตอนบันทึกผล ต่างจาก record ที่อ่านกลับมาตรงที่ส่งรูปเป็น base64 */
export type AnalysisSyncPayload = Partial<CameraAnalysisRecord> & {
    images?: Array<{ base64: string; spot: number }>;
};

export interface CameraAnalysisRecord {
    id: number;
    camera_id?: number;
    plant_id?: number;
    plant_name: string;
    identified_species?: string;
    health_status: string;
    plant_height?: number;
    canopy_width?: number;
    leaf_width?: number;
    leaf_count?: number;
    fresh_weight_with_root?: number;
    // สัดส่วนสีใบจากการวิเคราะห์ภาพ (%) — API คืนมาเป็นสตริง เช่น "68.00"
    color_green_dark?: number | string | null;
    color_green_light?: number | string | null;
    color_yellow?: number | string | null;
    color_brown?: number | string | null;
    // JSON string: [{ hex, share, label }] สำหรับพล็อตบนแผนภาพ CIE 1931
    leaf_colors?: string | null;
    result_json?: string | null;
    diagnosis_summary?: string;
    diagnosis_details?: string;
    recommendation?: string;
    confidence: number;
    severity: string;
    image_path?: string;
    image_base64?: string;
    // รูปทุกจุดของการวิเคราะห์ครั้งนี้ (สูงสุด 4) เซิร์ฟเวอร์ส่งกลับมาพร้อมผล
    camera_analysis_images?: AnalysisImage[];
    ph_value?: number;
    ec_value?: number;
    source?: string;
    timestamp: string;
    camera?: { name: string };
    plant?: { name: string };
}

export const fetchCameraAlerts = async (): Promise<CameraAnalysisRecord[]> => {
    const res = await apiFetch('/camera-alerts');
    return res.data || [];
};

export const fetchCameraHistory = async (cameraId: number): Promise<CameraAnalysisRecord[]> => {
    const res = await apiFetch(`/camera-alerts?camera_id=${cameraId}`);
    return res.data || [];
};

export const apiSyncAnalysis = async (analysisData: AnalysisSyncPayload) => {
    return apiFetch('/camera/sync-analysis', {
        method: 'POST',
        body: JSON.stringify(analysisData),
    });
};

export const apiDeleteAnalysis = async (id: number) => {
    return apiFetch(`/camera/sync-analysis/${id}`, {
        method: 'DELETE',
    });
};

export const apiCheckDeletedRecords = async (ids: number[]): Promise<number[]> => {
    if (ids.length === 0) return [];
    try {
        const res = await apiFetch('/camera/check-deleted-analysis', {
            method: 'POST',
            body: JSON.stringify({ ids }),
        });
        return res.data || [];
    } catch (e) {
        console.error("Failed to check deleted records:", e);
        return [];
    }
};

// ระบบแจ้งเตือนผู้ใช้ (Notifications API)
export interface NotificationRecord {
    id: number;
    title: string;
    message: string;
    is_read: boolean;
    type: string;
    created_at: string;
    analysis?: CameraAnalysisRecord;
}

export const fetchNotifications = async (): Promise<NotificationRecord[]> => {
    const res = await apiFetch('/notifications');
    return res.data || [];
};

export const markNotificationRead = async (id: number) => {
    return apiFetch(`/notifications/${id}/read`, { method: 'POST' });
};

// ระบบจัดการกล้อง (Camera Management API)
export interface CameraRecord {
    id: number;
    user_id?: number;
    name: string;
    location?: string;
    stream_url: string;
    /** IP หรือโดเมนของกล้อง ต่อพอร์ตหน้าเว็บได้ เช่น 183.88.72.142:8081 */
    ip_address?: string | null;
    username?: string | null;
    /** เซิร์ฟเวอร์ไม่ส่งรหัสกล้องกลับมา บอกแค่ว่าตั้งไว้แล้วหรือยัง */
    has_password?: boolean;
    connection_type: string;
    status: string;
    last_heartbeat?: string;
    created_at?: string;
    /** JSON array ของเวลาที่ให้วิเคราะห์ เช่น '["08:00","18:00"]' — null = ปิด */
    auto_times?: string | null;
    auto_last_run_at?: string | null;
    farm_id?: number | null;
    /** รอบถัดไปที่เซิร์ฟเวอร์จะถ่าย (ISO) คำนวณเป็นเวลาไทยแล้ว */
    next_run_at?: string | null;
}

export const fetchCameras = async (farmId?: number): Promise<CameraRecord[]> => {
    const endpoint = farmId ? `/cameras?farm_id=${farmId}` : '/cameras';
    const res = await apiFetch(endpoint);
    return res.data || [];
};

export type CameraInput = {
    name: string;
    stream_url?: string;
    ip_address?: string;
    username?: string;
    password?: string;
    farm_id?: number;
};

export const addCamera = async (cameraData: CameraInput) => {
    return apiFetch('/cameras', {
        method: 'POST',
        body: JSON.stringify(cameraData),
    });
};

/** ตั้งเวลาวิเคราะห์อัตโนมัติ ส่งลิสต์ว่างเพื่อปิด รูปแบบเวลาคือ "HH:MM" */
export const setCameraSchedule = async (id: number, times: string[]) => {
    const res = await apiFetch(`/cameras/${id}/schedule`, {
        method: 'PATCH',
        body: JSON.stringify({ times }),
    });
    return res.data as CameraRecord;
};

/** อ่านรายการเวลาที่เก็บไว้เป็น JSON string ออกมาเป็น array */
export const parseCameraTimes = (raw?: string | null): string[] => {
    if (!raw) return [];
    try {
        const list = JSON.parse(raw);
        return Array.isArray(list) ? list.filter((t: any) => typeof t === 'string').sort() : [];
    } catch {
        return [];
    }
};

/** สั่งให้วิเคราะห์เดี๋ยวนี้หนึ่งรอบ ไม่ต้องรอตารางเวลา */
export const analyzeCameraNow = async (id: number) => {
    const res = await apiFetch(`/cameras/${id}/analyze-now`, { method: 'POST' });
    return res.data;
};

/** แก้ไขกล้อง ไม่ส่ง password = ใช้รหัสเดิม */
export const updateCamera = async (id: number, cameraData: Partial<CameraInput>) => {
    const res = await apiFetch(`/cameras/${id}`, { method: 'PUT', body: JSON.stringify(cameraData) });
    return res.data as CameraRecord;
};

export const deleteCamera = async (id: number) => {
    return apiFetch(`/cameras/${id}`, {
        method: 'DELETE',
    });
};

// --- ระบบ AI Chat Sync ---
export interface ChatMessage {
    id: string;
    text: string;
    sender: 'user' | 'bot';
    imageUri?: string;
    imageBase64?: string; // added to push to server
    timestamp?: number;
}

export interface ChatSession {
    id: string;
    plantId?: number | null;
    title: string;
    lastMessage: string;
    timestamp: number;
    messages: ChatMessage[];
}

export const fetchRemoteChatSessions = async () => {
    try {
        const res = await apiFetch('/chats');
        return res.sessions || [];
    } catch (e) {
        console.warn('Failed to fetch remote chat sessions', e);
        return [];
    }
};

export const syncRemoteChatSession = async (session: ChatSession) => {
    try {
        return await apiFetch('/chats/sync', {
            method: 'POST',
            body: JSON.stringify({
                id: session.id,
                title: session.title,
                lastMessage: session.lastMessage,
                plantId: session.plantId ?? null,
                timestamp: session.timestamp,
                messages: session.messages
            }),
        });
    } catch (e) {
        console.warn(`Failed to sync chat session ${session.id}`, e);
        throw e;
    }
};

export const deleteRemoteChatSession = async (id: string) => {
    try {
        return await apiFetch(`/chats/${id}`, {
            method: 'DELETE',
        });
    } catch (e) {
        console.warn(`Failed to delete remote chat session ${id}`, e);
        throw e;
    }
};

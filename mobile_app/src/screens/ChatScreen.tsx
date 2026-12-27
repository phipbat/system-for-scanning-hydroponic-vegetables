// ไฟล์สำหรับหน้า ChatScreen (หน้าแชทบอท AI สำหรับสอบถามข้อมูลเกษตร)
import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
    View, TouchableOpacity,
    FlatList, KeyboardAvoidingView, Platform,
    ActivityIndicator, Keyboard, StatusBar, Image, TextStyle, Pressable, Animated
} from 'react-native';
import TextInput from '../components/CustomTextInput';
import Text from '../components/CustomText';
import TypingDots from '../components/TypingDots';
import EmptyState from '../components/EmptyState';
import AppButton from '../components/AppButton';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AppIcon from '../components/AppIcon';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';
import ActionBar from '../components/ActionBar';
import { chatStyles } from '../styles/chatStyles';
import { formatRelative, formatCompact } from '../utils/format';
import { GEMINI_API_URL, aiHeaders, extractGeminiText } from '../services/geminiConfig';
import { cleanAiText, stripInline } from '../utils/cleanAiText';
import { fetchRemoteChatSessions, syncRemoteChatSession, deleteRemoteChatSession, API_BASE_URL } from '../services/api';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system';
import { theme } from '../styles/theme';
import { scale, verticalScale, moderateScale } from '../utils/responsive';
import { useKeyboardVisible } from '../utils/useKeyboardVisible';
import AnalysisChatCard, { ChatAnalysis } from '../components/analyze/AnalysisChatCard';
import ImageViewer, { ViewerImage } from '../components/ImageViewer';
import ChatImage from '../components/ChatImage';
import { AppAlert } from '../components/AppAlert';

// ข้อความผลวิเคราะห์ฝังข้อมูลการ์ด (รวมพิกัดจุดด่าง) ไว้ท้ายข้อความ เซิร์ฟเวอร์เก็บแค่ข้อความ
// ทำแบบนี้เปิดแชทเดิมอีกครั้งก็ยังวาดการ์ดพร้อมกรอบโฟกัสได้ และ AI ก็ได้อ่านรายละเอียดจุดด่างด้วย
const ANALYSIS_TAG = '[[ANALYSIS]]';
const parseAnalysisMessage = (text: string): ChatAnalysis | null => {
    const at = text.lastIndexOf(ANALYSIS_TAG);
    if (at < 0) return null;
    try { return JSON.parse(text.slice(at + ANALYSIS_TAG.length)); } catch { return null; }
};

interface Message {
    id: string;
    text: string;
    sender: 'user' | 'bot';
    imageUri?: string;
    imageBase64?: string;
    timestamp?: number;
}

interface ChatSession {
    id: string;
    /** แปลงที่บทสนทนานี้เกิดจากผลสแกน ถ้าไม่ได้มาจากการสแกนจะเป็น null */
    plantId?: number | null;
    title: string;
    lastMessage: string;
    timestamp: number;
    messages: Message[];
}

const SESSIONS_KEY = '@plantoeye_v2_chat_sessions';

// คำสั่งประจำตัวของบอท เดิมฝั่งแอปไม่ได้ส่งอะไรแบบนี้ไปเลย
// AI จึงตอบสั้นๆ และหลุดเป็นภาษาอังกฤษบ่อย (ฝั่งเซิร์ฟเวอร์มีอยู่แล้ว)
const SYSTEM_PROMPT =
    'You are PlantoBox AI, a helpful and expert hydroponic agriculture assistant. ' +
    'Always answer in Thai, clearly and concisely, and finish every sentence you start. ' +
    // แอปแสดงข้อความดิบ ไม่ได้แปลง markdown ดอกจันกับเครื่องหมาย # จะโผล่ให้เห็น
    'Formatting rules: plain text only. Never use markdown: no asterisks (*), no **bold**, no # headings, ' +
    'no backticks, no tables, no emoji. Write a short heading on its own line ending with a colon, ' +
    'use "1." "2." for steps and "• " for bullet points, and leave one blank line between sections.';
const SYSTEM_ACK = 'รับทราบครับ ฉันพร้อมให้คำปรึกษาด้านการเกษตรและฟาร์มไฮโดรโปนิกส์แล้วครับ';


// --- ตัวจัดข้อความ AI ---
// AI ชอบตอบเป็น markdown แม้จะสั่งห้ามแล้ว ต้องเก็บกวาดอีกชั้น ไม่ให้มีดอกจัน/# โผล่ในแชท
const renderInline = (text: string, baseStyle: TextStyle, key: number): React.ReactNode => (
    <Text key={key} style={baseStyle}>{stripInline(text)}</Text>
);

const MarkdownText: React.FC<{ text: string }> = ({ text }) => {
    const elements: React.ReactNode[] = [];
    let k = 0;

    text.split('\n').forEach((line) => {
        const t = line.trim();
        if (!t) { elements.push(<View key={k++} style={chatStyles.markdownEmptyLine} />); return; }

        // หัวข้อ: บรรทัด # หรือบรรทัดตัวหนาทั้งบรรทัด หรือบรรทัดสั้นที่ลงท้ายด้วย ":" แสดงเป็นตัวหนา
        const headerMatch = t.match(/^#{1,6}\s*(.+)/) || t.match(/^\*\*(.+)\*\*:?$/);
        const isLabel = !headerMatch && t.length <= 60 && /:$/.test(t) && !/^[-*•\d]/.test(t);
        if (headerMatch || isLabel) {
            const title = stripInline(headerMatch ? headerMatch[1] : t).replace(/:$/, '');
            elements.push(<Text key={k++} style={[chatStyles.markdownBase, chatStyles.markdownHeader]}>{title}</Text>);
            return;
        }
        // Bullet
        if (/^[-*+•]\s/.test(t)) {
            elements.push(
                <View key={k++} style={chatStyles.markdownBulletRow}>
                    <Text style={[chatStyles.markdownBase, chatStyles.markdownBulletDot]}>•</Text>
                    <Text style={[chatStyles.markdownBase, { flex: 1 }]}>{renderInline(t.replace(/^[-*+•]\s+/, ''), chatStyles.markdownBase as TextStyle, k++)}</Text>
                </View>
            );
            return;
        }
        // Numbered list
        const numMatch = t.match(/^(\d+)[.)]\s+(.*)/);
        if (numMatch) {
            elements.push(
                <View key={k++} style={chatStyles.markdownBulletRow}>
                    <Text style={[chatStyles.markdownBase, chatStyles.markdownNumberDot]}>{numMatch[1]}.</Text>
                    <Text style={[chatStyles.markdownBase, { flex: 1 }]}>{renderInline(numMatch[2], chatStyles.markdownBase as TextStyle, k++)}</Text>
                </View>
            );
            return;
        }
        // ข้อความปกติ
        elements.push(<Text key={k++} style={chatStyles.markdownBase}>{renderInline(t, chatStyles.markdownBase as TextStyle, k++)}</Text>);
    });

    return <View>{elements}</View>;
};

/**
 * เซิร์ฟเวอร์เก็บรูปไว้ที่คอลัมน์ image_path (เช่น "storage/chat_images/xxx.jpg")
 * แต่ฝั่งแอปวาดรูปจาก imageUri เท่านั้น
 * ถ้าไม่แปลงตรงนี้ พอออกจากแชทแล้วเข้าใหม่ รูปจะหายไป
 */
const toDisplayUri = (raw?: string | null): string | undefined => {
    if (!raw) return undefined;
    if (raw.startsWith('http') || raw.startsWith('data:') || raw.startsWith('file:')) return raw;
    return `${API_BASE_URL}/${raw.replace(/^\//, '')}`;
};

const normalizeSession = (session: any): ChatSession => ({
    ...session,
    // เซิร์ฟเวอร์ส่งคอลัมน์ last_message มา แต่รายการในแอปอ่าน lastMessage
    // ไม่แปลงตรงนี้บรรทัดตัวอย่างข้อความในการ์ดจะว่างเปล่า
    lastMessage: session.lastMessage ?? session.last_message ?? '',
    plantId: session.plantId ?? session.plant_id ?? null,
    messages: (session?.messages ?? []).map((m: any) => ({
        id: String(m.id),
        text: m.text ?? '',
        sender: m.sender,
        timestamp: typeof m.timestamp === 'number' ? m.timestamp : Number(m.timestamp) || undefined,
        imageUri: toDisplayUri(m.imageUri ?? m.image_path),
    })),
});

const ChatScreen: React.FC = ({ navigation, route }: any) => {
    // --- สถานะ (States) ---
    const [viewMode, setViewMode] = useState<'list' | 'chat'>('list');
    const [sessions, setSessions] = useState<ChatSession[]>([]);
    const [activeSession, setActiveSession] = useState<ChatSession | null>(null);
    const [messages, setMessages] = useState<Message[]>([]);
    const [inputText, setInputText] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [isListLoading, setIsListLoading] = useState(true);
    
    // --- สถานะรูปภาพ (Image States) ---
    const [selectedImage, setSelectedImage] = useState<string | null>(null);
    const [selectedImageBase64, setSelectedImageBase64] = useState<string | null>(null);
    
    const insets = useSafeAreaInsets();
    const flatListRef = useRef<FlatList>(null);
    // ดูรูปเต็มจอเมื่อแตะรูปในแชท
    const [viewerImage, setViewerImage] = useState<ViewerImage | null>(null);
    // คีย์บอร์ดขึ้นแล้วเลื่อนแชทลงล่างสุด ข้อความล่าสุดจะได้ไม่โดนบัง
    const keyboardVisible = useKeyboardVisible(() => {
        setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);
    });
    // id ที่ผู้ใช้ลบไปแล้วในรอบนี้ ใช้กันไม่ให้ถูกซิงค์กลับ
    const deletedIdsRef = useRef<Set<string>>(new Set());

    // --- จัดการพารามิเตอร์ (Params Handling) ---
    const analysisContext = route?.params?.analysisContext || null;
    const analysis = route?.params?.analysis || null;
    const imageUri = route?.params?.imageUri || null;
    const imageBase64 = route?.params?.imageBase64 || null;
    // แปลงที่ผลวิเคราะห์นี้สังกัด ใช้ผูกบทสนทนาให้ถูกลบไปพร้อมแปลง
    const plantId = route?.params?.plantId ?? null;
    const displayImageUri = imageBase64 ? `data:image/jpeg;base64,${imageBase64}` : imageUri || undefined;

    // --- วงจรชีวิต (Lifecycle) ---
    useFocusEffect(
        React.useCallback(() => {
            loadSessions();
        }, [])
    );

    useEffect(() => {
        if (analysisContext) {
            startNewChatFromScan();
        }
    }, [analysisContext]);

    // --- ตรรกะของเซสชัน (Session Logic) ---
    const loadSessions = async () => {
        try {
            setIsListLoading(true);
            
            // 1. ดึงข้อมูลจาก Local Storage เป็นแคชด่วน
            const saved = await AsyncStorage.getItem(SESSIONS_KEY);
            const localSessions: ChatSession[] = saved ? JSON.parse(saved) : [];
            
            // 2. พยายามเรียกข้อมูลจากเซิร์ฟเวอร์
            try {
                const remoteSessions = await fetchRemoteChatSessions();
                if (remoteSessions && remoteSessions.length > 0) {
                    // อัปเดต Local Storage ด้วยข้อมูลจากเซิร์ฟเวอร์เพื่อให้ซิงค์กัน
                    // เรียงลำดับตามเวลาล่าสุด
                    const sorted = remoteSessions
                        .map(normalizeSession)
                        .sort((a: any, b: any) => b.timestamp - a.timestamp);
                    setSessions(sorted);
                    await AsyncStorage.setItem(SESSIONS_KEY, JSON.stringify(sorted));
                    setIsListLoading(false);
                    return;
                }
            } catch (err) {
                console.warn("ไม่สามารถซิงค์จากเซิร์ฟเวอร์ได้ กำลังใช้ข้อมูลจากเครื่อง");
            }

            // ใช้ข้อมูลจากเครื่องถ้าซิงค์ไม่สำเร็จ
            const sorted = localSessions.sort((a, b) => b.timestamp - a.timestamp);
            setSessions(sorted);
        } catch (e) {
            console.error(e);
        } finally {
            setIsListLoading(false);
        }
    };

    // คำถามแนะนำสร้างจากผลวิเคราะห์จริง ไม่ใช่คำถามสำเร็จรูป
    const buildSuggestions = (): string[] => {
        if (!analysis) return [];
        const plant = analysis.plantName || 'พืชต้นนี้';
        const problem = analysis.problem && analysis.problem !== 'Normal' ? analysis.problem : null;
        const firstSymptom = analysis.symptoms?.[0];
        const firstTreatment = analysis.treatments?.[0];

        const out: string[] = [];
        if (problem) {
            out.push(`${problem} เกิดจากอะไร และป้องกันไม่ให้กลับมาอีกได้อย่างไร`);
        } else {
            out.push(`${plant} ตอนนี้สุขภาพดี ควรดูแลอย่างไรให้คงสภาพนี้ไว้`);
        }
        if (firstTreatment) {
            out.push(`วิธี "${firstTreatment}" ต้องทำบ่อยแค่ไหน และเห็นผลภายในกี่วัน`);
        }
        if (firstSymptom) {
            out.push(`อาการ "${firstSymptom}" จะลามไปต้นอื่นในแปลงไหม`);
        }
        out.push(`ควรปรับค่า pH และ EC ของ${plant} เท่าไหร่จึงเหมาะสม`);

        return out.slice(0, 3);
    };

    const [suggestions, setSuggestions] = useState<string[]>([]);

    const startNewChatFromScan = () => {
        const initialMsgs: Message[] = [
            { id: 'bot_1', text: 'ได้รับผลวิเคราะห์แล้วครับ ดูจุดที่ตรวจพบบนภาพได้ด้านล่าง', sender: 'bot', timestamp: Date.now() },
            {
                id: 'user_1',
                text: `ผลวิเคราะห์ล่าสุด:\n${analysisContext}\n${ANALYSIS_TAG}${JSON.stringify({ ...(analysis || {}), spots: route?.params?.spots || [] })}`,
                sender: 'user',
                imageUri: displayImageUri,
                // ต้องส่ง base64 ไปด้วย ไม่งั้น /chats/sync ไม่บันทึกรูป (มันรับแค่ base64 หรือ url http)
                imageBase64: imageBase64 ? `data:image/jpeg;base64,${imageBase64}` : undefined,
                timestamp: Date.now(),
            },
            { id: 'bot_2', text: 'ต้องการให้ผมแนะนำข้อมูลส่วนไหนเพิ่มเติมจากภาพนี้ไหมครับ?', sender: 'bot', timestamp: Date.now() }
        ];
        
        const newTempSession: ChatSession = {
            id: 'sess_' + Date.now(),
            title: analysis?.plantName ? `วิเคราะห์${analysis.plantName}` : 'วิเคราะห์โรคพืช',
            lastMessage: 'ผลวินิจฉัย...',
            timestamp: Date.now(),
            plantId,
            messages: initialMsgs
        };

        setActiveSession(newTempSession);
        setMessages(initialMsgs);
        setSuggestions(buildSuggestions());
        setViewMode('chat');
    };

    const openSession = (session: ChatSession) => {
        setActiveSession(session);
        setMessages(session.messages);
        setViewMode('chat');
    };

    const startFreshChat = () => {
        const newTempSession: ChatSession = {
            id: 'sess_' + Date.now(),
            title: 'การสนทนาใหม่',
            lastMessage: '',
            timestamp: Date.now(),
            messages: []
        };
        setActiveSession(newTempSession);
        setMessages([]);
        setViewMode('chat');
    };

    const goBackToList = () => {
        setViewMode('list');
        setActiveSession(null);
        setMessages([]);
        setSelectedImage(null);
        setSelectedImageBase64(null);
        loadSessions();
    };

    // --- ตรรกะการเลือกรูปภาพ (Image Picker Logic) ---
    const [attachMenuOpen, setAttachMenuOpen] = useState(false);
    const attachAnim = useRef(new Animated.Value(0)).current;

    // ความสูงจริงของแถบพิมพ์ ใช้วางเมนูให้ลอยเหนือแถบพอดีทุกเครื่อง
    const inputBarHeight = verticalScale(12) + scale(38) + Math.max(insets.bottom, verticalScale(12));

    useEffect(() => {
        Animated.timing(attachAnim, {
            toValue: attachMenuOpen ? 1 : 0,
            duration: 150,
            useNativeDriver: true,
        }).start();
    }, [attachMenuOpen]);

    const pickImage = async () => {
        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            allowsEditing: true,
            quality: 0.7,
            base64: true,
        });

        if (!result.canceled) {
            setSelectedImage(result.assets[0].uri);
            setSelectedImageBase64(result.assets[0].base64 || null);
        }
    };

    const takePhoto = async () => {
        const { status } = await ImagePicker.requestCameraPermissionsAsync();
        if (status !== 'granted') {
            AppAlert.alert('ขออภัย', 'เราต้องการสิทธิ์เข้าถึงกล้องเพื่อถ่ายภาพ');
            return;
        }

        const result = await ImagePicker.launchCameraAsync({
            mediaTypes: ['images'],
            allowsEditing: true,
            quality: 0.7,
            base64: true,
        });

        if (!result.canceled) {
            setSelectedImage(result.assets[0].uri);
            setSelectedImageBase64(result.assets[0].base64 || null);
        }
    };

    const removeSelectedImage = () => {
        setSelectedImage(null);
        setSelectedImageBase64(null);
    };

    // ของเดิมล้างแค่ AsyncStorage พอเปิดหน้านี้ใหม่ loadSessions ก็ดึงของเซิร์ฟเวอร์กลับมาทั้งหมด
    // ต้องลบบนเซิร์ฟเวอร์ให้สำเร็จก่อน แล้วค่อยตัดออกจากรายการในเครื่อง
    const clearAllSessions = () => {
        AppAlert.alert('ล้างประวัติ', `ลบบทสนทนาทั้งหมด ${sessions.length} รายการ?`, [
            { text: 'ยกเลิก', style: 'cancel' },
            { text: 'ลบทั้งหมด', style: 'destructive', onPress: async () => {
                const failed: ChatSession[] = [];

                for (const item of sessions) {
                    try {
                        await deleteRemoteChatSession(item.id);
                        deletedIdsRef.current.add(item.id);
                    } catch (e: any) {
                        // 404 = บนเซิร์ฟเวอร์ไม่มีอยู่แล้ว ถือว่าลบสำเร็จ
                        if (e?.status === 404) deletedIdsRef.current.add(item.id);
                        else failed.push(item);
                    }
                }

                setSessions(failed);
                await AsyncStorage.setItem(SESSIONS_KEY, JSON.stringify(failed));

                if (failed.length > 0) {
                    AppAlert.alert('ลบไม่สำเร็จ', `ยังลบไม่ได้ ${failed.length} รายการ ลองใหม่อีกครั้ง`);
                } else {
                    setActiveSession(null);
                    setMessages([]);
                    setSuggestions([]);
                }
            }},
        ]);
    };

    const deleteSession = (id: string, title: string) => {
        AppAlert.alert("ลบการสนทนา", `ลบ "${title}" ใช่หรือไม่?`, [
            { text: "ยกเลิก", style: "cancel" },
            { text: "ลบ", style: "destructive", onPress: async () => {
                // ลบบนเซิร์ฟเวอร์ให้สำเร็จก่อน เพราะ loadSessions ยึดข้อมูลเซิร์ฟเวอร์เป็นหลัก
                // ถ้าลบแต่ในเครื่อง พอเปิดหน้านี้ใหม่มันจะถูกดึงกลับมา
                try {
                    await deleteRemoteChatSession(id);
                } catch (e: any) {
                    // 404 = บนเซิร์ฟเวอร์ไม่มีอยู่แล้ว (ยังไม่เคยซิงค์) ถือว่าลบสำเร็จ
                    if (e?.status !== 404) {
                        AppAlert.alert('ลบไม่สำเร็จ', e?.message || 'ติดต่อเซิร์ฟเวอร์ไม่ได้ ลองใหม่อีกครั้ง');
                        return;
                    }
                }

                // กันไม่ให้ saveSession ที่ค้างอยู่สร้างเซสชันนี้กลับขึ้นไปใหม่
                deletedIdsRef.current.add(id);

                const updated = sessions.filter(s => s.id !== id);
                setSessions(updated);
                await AsyncStorage.setItem(SESSIONS_KEY, JSON.stringify(updated));

                // ถ้าลบห้องที่เปิดอยู่ ต้องออกจากห้องด้วย ไม่งั้นพิมพ์ต่อแล้วมันจะถูกสร้างใหม่
                if (activeSession?.id === id) {
                    setActiveSession(null);
                    setMessages([]);
                    setSuggestions([]);
                    setViewMode('list');
                }
            }}
        ]);
    };

    // --- ตรรกะการรับส่งข้อความ (Messaging Logic) ---
    const sendMessage = async (presetText?: string) => {
        const typed = (presetText ?? inputText).trim();
        if ((!typed && !selectedImage) || isLoading) return;

        const userText = typed;
        const newUserMsg: Message = { 
            id: Date.now().toString(), 
            text: userText, 
            sender: 'user', 
            imageUri: selectedImage || undefined,
            imageBase64: selectedImageBase64 || undefined,
            timestamp: Date.now() 
        };
        const updatedMsgs = [...messages, newUserMsg];
        
        setMessages(updatedMsgs);
        setInputText('');
        setSuggestions([]);
        setIsLoading(true);
        const currentImageBase64 = selectedImageBase64;
        setSelectedImage(null);
        setSelectedImageBase64(null);
        Keyboard.dismiss();

        try {
            // สร้างคำสั่ง (Prompt) สำหรับ Gemini แบบมัลติโมดอล
            const promptParts: any[] = [{ text: userText || "วิเคราะห์ภาพนี้ให้หน่อยครับ" }];
            
            if (currentImageBase64) {
                promptParts.push({
                    inlineData: {
                        mimeType: "image/jpeg",
                        data: currentImageBase64
                    }
                });
            }

            const response = await fetch(GEMINI_API_URL, {
                method: 'POST',
                headers: await aiHeaders(),
                body: JSON.stringify({
                    contents: [
                        { role: 'user', parts: [{ text: SYSTEM_PROMPT }] },
                        { role: 'model', parts: [{ text: SYSTEM_ACK }] },
                        // แนบบทสนทนาก่อนหน้าไปด้วย AI จะได้ตอบต่อเรื่องเดิมได้
                        ...messages
                            .filter(m => m.text)
                            .slice(-12)
                            .map(m => ({
                                role: m.sender === 'user' ? 'user' : 'model',
                                parts: [{ text: m.text }],
                            })),
                        { role: 'user', parts: promptParts },
                    ],
                    generationConfig: {
                        temperature: 0.7,
                        // รุ่นที่มี thinking ใช้โควตานี้ไปกับการคิดด้วย ตั้ง 1000 คำตอบเลยถูกตัดกลางประโยค
                        maxOutputTokens: 4096,
                    }
                })
            });

            const data = await response.json();
            
            // แสดงข้อความแสดงข้อผิดพลาดถ้ามี
            if (data.error) {
                console.error("Gemini API Error:", data.error);
                throw new Error(data.error.message);
            }

            const botText = cleanAiText(extractGeminiText(data) || '') || "ขออภัยครับ ลองใหม่อีกครั้งนะครับ";

            const newBotMsg: Message = { id: (Date.now()+1).toString(), text: botText, sender: 'bot', timestamp: Date.now() };
            const finalMsgs = [...updatedMsgs, newBotMsg];
            
            setMessages(finalMsgs);
            saveSession(finalMsgs);
        } catch (e) {
            console.error(e);
            AppAlert.alert("ข้อผิดพลาด", "ไม่สามารถส่งข้อความได้ในขณะนี้");
        } finally {
            setIsLoading(false);
        }
    };

    const saveSession = async (currentMsgs: Message[]) => {
        const sessId = activeSession?.id || 'sess_' + Date.now();
        let title = activeSession?.title || 'บทสนทนาใหม่';
        
        // เดิมทับชื่อห้องที่มาจากการสแกนด้วย ชื่อเลยกลายเป็น "ผลวิเคราะห์ล่าสุด:..." ทุกครั้ง
        if (title === 'บทสนทนาใหม่') {
            const firstUser = currentMsgs.find(m => m.sender === 'user' && m.text.trim());
            if (firstUser) {
                const clean = firstUser.text.replace(/\s+/g, ' ').trim();
                title = clean.length > 25 ? clean.slice(0, 25).trim() + '...' : clean;
            }
        }

        const sessData: ChatSession = {
            id: sessId,
            plantId: activeSession?.plantId ?? plantId,
            title,
            lastMessage: currentMsgs[currentMsgs.length - 1].text,
            timestamp: Date.now(),
            messages: currentMsgs
        };

        const updatedSessions = [...sessions];
        const idx = updatedSessions.findIndex(s => s.id === sessId);
        if (idx > -1) updatedSessions[idx] = sessData;
        else updatedSessions.unshift(sessData);

        setSessions(updatedSessions);
        setActiveSession(sessData);
        await AsyncStorage.setItem(SESSIONS_KEY, JSON.stringify(updatedSessions));
        
        // ซิงค์ข้อมูลไปยังเซิร์ฟเวอร์ในพื้นหลัง
        if (deletedIdsRef.current.has(sessId)) return; // ถูกลบไปแล้ว อย่าสร้างกลับ
        try {
            await syncRemoteChatSession(sessData as any);
        } catch (err) {
            console.log("Remote sync fail", err);
        }
    };

    useEffect(() => {
        if (viewMode === 'chat') {
            setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 200);
        }
    }, [messages, isLoading, viewMode]);

    // --- ส่วนการแสดงผล (Renders) ---
    if (viewMode === 'list') {
        return (
            <View style={[chatStyles.container, { paddingTop: insets.top }]}>
                <StatusBar barStyle="dark-content" />
                <ActionBar
                    title="แชทบอท AI"
                    subtitle="ประวัติการสนทนา"
                    showBack={true}
                    onBack={() => navigation.navigate('Main')}
                    rightAction={
                        <TouchableOpacity style={chatStyles.addBtnHeader} onPress={startFreshChat}>
                            <AppIcon name="add" size={moderateScale(24)} color={theme.colors.primary} />
                        </TouchableOpacity>
                    }
                />

                {isListLoading ? (
                    <View style={chatStyles.center}><ActivityIndicator color={theme.colors.primary} /></View>
                ) : sessions.length === 0 ? (
                    <EmptyState
                        icon="chatbubbles-outline"
                        title="ยังไม่มีประวัติการคุย"
                        subtitle="เริ่มถาม AI เกี่ยวกับการดูแลผักของคุณได้เลย"
                        actionTitle="เริ่มคุยตอนนี้"
                        actionIcon="chatbubble-ellipses-outline"
                        onAction={startFreshChat}
                    />
                ) : (
                    <FlatList
                        data={sessions}
                        keyExtractor={s => s.id}
                        contentContainerStyle={chatStyles.sessionListContent}
                        showsVerticalScrollIndicator={false}
                        ListHeaderComponent={
                            <View style={chatStyles.listHeaderRow}>
                                <Text style={chatStyles.listHeaderTitle}>บทสนทนาทั้งหมด</Text>
                                <View style={chatStyles.listHeaderRight}>
                                    <View style={chatStyles.countBadge}>
                                        <Text style={chatStyles.countText}>{sessions.length} รายการ</Text>
                                    </View>
                                    <TouchableOpacity style={chatStyles.clearAllBtn} onPress={clearAllSessions}>
                                        <Text style={chatStyles.clearAllText}>ล้างทั้งหมด</Text>
                                    </TouchableOpacity>
                                </View>
                            </View>
                        }
                        renderItem={({ item }) => (
                            <TouchableOpacity style={chatStyles.sessionCard} activeOpacity={0.7} onPress={() => openSession(item)}>
                                <View style={chatStyles.sessionCardIcon}>
                                    <AppIcon name="chat-outline" size={moderateScale(19)} color={theme.colors.primary} />
                                </View>
                                <View style={chatStyles.sessionCardBody}>
                                    <View style={chatStyles.sessionRowTop}>
                                        <Text style={chatStyles.sessionCardTitle} numberOfLines={1}>{item.title}</Text>
                                        <Text style={chatStyles.sessionCardTime}>{formatCompact(item.timestamp)}</Text>
                                    </View>
                                    <View style={chatStyles.sessionRowBottom}>
                                        <Text style={chatStyles.sessionCardLast} numberOfLines={1}>
                                            {(item.lastMessage || '').split(ANALYSIS_TAG)[0].replace(/\s+/g, ' ').trim() || 'ยังไม่มีข้อความ'}
                                        </Text>
                                        <TouchableOpacity
                                            style={chatStyles.sessionDeleteBtn}
                                            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                                            onPress={() => deleteSession(item.id, item.title)}
                                        >
                                            <AppIcon name="trash-outline" size={moderateScale(15)} color="#CBD5E1" />
                                        </TouchableOpacity>
                                    </View>
                                </View>
                            </TouchableOpacity>
                        )}
                    />
                )}
            </View>
        );
    }

    return (
        <View style={[chatStyles.container, { paddingTop: insets.top }]}>
            <StatusBar barStyle="dark-content" />
            <ActionBar 
                title={activeSession?.title || 'แชทบอท AI'} 
                subtitle={isLoading ? "กำลังคิด..." : "ออนไลน์"} 
                showBack={true}
                onBack={goBackToList}
                rightAction={
                    <TouchableOpacity onPress={() => deleteSession(activeSession?.id || '', activeSession?.title || 'แชท')} style={chatStyles.headerRightAction}>
                        <AppIcon name="trash-outline" size={20} color={theme.colors.danger} />
                    </TouchableOpacity>
                }
            />
            
            <KeyboardAvoidingView 
                style={chatStyles.keyboardAvoid} 
                // Android เป็น edge-to-edge หน้าจอไม่หดเองตอนคีย์บอร์ดขึ้น ต้องใช้ padding ด้วย ไม่งั้นช่องพิมพ์โดนคีย์บอร์ดบัง
                behavior="padding"
                keyboardVerticalOffset={Platform.OS === 'ios' ? insets.top + 90 : 0}
            >
                <FlatList
                    ref={flatListRef}
                    data={messages}
                    keyExtractor={m => m.id}
                    renderItem={({ item, index }) => {
                        const isU = item.sender === 'user';
                        // ตัวคั่นเวลาแบบ transcript: ขึ้นเมื่อเป็นข้อความแรก
                        // หรือเว้นจากข้อความก่อนหน้าเกิน 5 นาที
                        const prev = index > 0 ? messages[index - 1] : null;
                        const showDivider =
                            !!item.timestamp &&
                            (!prev || !prev.timestamp || item.timestamp - prev.timestamp > 5 * 60 * 1000);

                        return (
                          <>
                            {showDivider && (
                                <View style={chatStyles.timeDivider}>
                                    <Text style={chatStyles.timeDividerText}>{formatRelative(item.timestamp!)}</Text>
                                </View>
                            )}
                            {(() => {
                                // ข้อความผลวิเคราะห์จากการสแกน แสดงเป็นการ์ดพร้อมรูปและกรอบจุดด่าง
                                const card = isU ? parseAnalysisMessage(item.text) : null;
                                if (card) {
                                    return (
                                        <View style={chatStyles.analysisWrap}>
                                            <AnalysisChatCard
                                                imageUri={item.imageUri}
                                                analysis={card}
                                                onPressImage={item.imageUri ? () => setViewerImage({
                                                    uri: item.imageUri!,
                                                    spots: card.spots || [],
                                                    caption: card.plantName || 'ภาพที่วิเคราะห์',
                                                }) : undefined}
                                            />
                                        </View>
                                    );
                                }
                                return (
                                    <View style={[chatStyles.messageWrapper, isU ? chatStyles.messageWrapperUser : chatStyles.messageWrapperBot]}>
                                        {!isU && <View style={chatStyles.botAvatar}><AppIcon name="robot-outline" size={moderateScale(15)} color={theme.colors.primary} /></View>}
                                        <View style={[chatStyles.messageColumn, isU && chatStyles.messageColumnUser]}>
                                            {/* รูปแยกออกจากบับเบิล ไม่จมอยู่ในกรอบสีเขียว */}
                                            {item.imageUri && (
                                                <TouchableOpacity activeOpacity={0.9} onPress={() => setViewerImage({ uri: item.imageUri! })}>
                                                    <ChatImage uri={item.imageUri} />
                                                </TouchableOpacity>
                                            )}
                                            {!!item.text && (
                                                <View style={[chatStyles.messageBubble, isU ? chatStyles.userBubble : chatStyles.botBubble]}>
                                                    {isU
                                                        ? <Text style={[chatStyles.messageText, chatStyles.userText]}>{item.text}</Text>
                                                        : <MarkdownText text={item.text} />
                                                    }
                                                </View>
                                            )}
                                        </View>
                                    </View>
                                );
                            })()}
                          </>
                        );
                    }}
                    contentContainerStyle={chatStyles.listContent}
                    showsVerticalScrollIndicator={false}
                />

                {isLoading && (
                    <View style={chatStyles.typingRow}>
                        <View style={chatStyles.botAvatar}>
                            <AppIcon name="robot-happy-outline" size={moderateScale(15)} color={theme.colors.primary} />
                        </View>
                        <View style={chatStyles.typingBubble}>
                            <TypingDots />
                        </View>
                    </View>
                )}

                {selectedImage && (
                    <View style={chatStyles.previewContainer}>
                        <Image source={{ uri: selectedImage }} style={chatStyles.previewImage} />
                        <TouchableOpacity style={chatStyles.removePreview} onPress={removeSelectedImage}>
                            <AppIcon name="close-circle" size={24} color={theme.colors.danger} />
                        </TouchableOpacity>
                    </View>
                )}

                {/* คำถามแนะนำจากผลวิเคราะห์ล่าสุด — หายไปเมื่อผู้ใช้เริ่มคุยเอง */}
                {suggestions.length > 0 && (
                    <View style={chatStyles.suggestWrap}>
                        <Text style={chatStyles.suggestHint}>ถามต่อจากผลวิเคราะห์</Text>
                        {suggestions.map((q, i) => (
                            <TouchableOpacity
                                key={i}
                                style={chatStyles.suggestChip}
                                activeOpacity={0.7}
                                onPress={() => { setSuggestions([]); sendMessage(q); }}
                            >
                                <AppIcon name="help-circle-outline" size={moderateScale(14)} color="#64748B" />
                                <Text style={chatStyles.suggestText} numberOfLines={2}>{q}</Text>
                            </TouchableOpacity>
                        ))}
                    </View>
                )}

                {/* เมนูเล็กลอยเหนือปุ่ม + */}
                {attachMenuOpen && (
                    <>
                        <Pressable style={chatStyles.attachBackdrop} onPress={() => setAttachMenuOpen(false)} />
                        <Animated.View
                            style={[
                                chatStyles.attachMenu,
                                { bottom: inputBarHeight + verticalScale(8) },
                                {
                                    opacity: attachAnim,
                                    transform: [
                                        { translateY: attachAnim.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) },
                                        { scale: attachAnim.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1] }) },
                                    ],
                                },
                            ]}
                        >
                            <TouchableOpacity
                                style={chatStyles.attachItem}
                                onPress={() => { setAttachMenuOpen(false); pickImage(); }}
                            >
                                <AppIcon name="images-outline" size={moderateScale(17)} color={theme.colors.primary} />
                                <Text style={chatStyles.attachItemText}>เลือกรูปจากคลัง</Text>
                            </TouchableOpacity>
                            <View style={chatStyles.attachDivider} />
                            <TouchableOpacity
                                style={chatStyles.attachItem}
                                onPress={() => { setAttachMenuOpen(false); takePhoto(); }}
                            >
                                <AppIcon name="camera-outline" size={moderateScale(17)} color={theme.colors.primary} />
                                <Text style={chatStyles.attachItemText}>ถ่ายรูป</Text>
                            </TouchableOpacity>
                        </Animated.View>
                    </>
                )}

                <View style={[chatStyles.inputOuterContainer, { paddingBottom: keyboardVisible ? verticalScale(8) : Math.max(insets.bottom, verticalScale(12)) }]}>
                    {/* ปุ่มเดียวรวมทั้งเลือกรูปและถ่ายรูป กดแล้วค่อยเลือก */}
                    <TouchableOpacity style={chatStyles.mediaButton} onPress={() => setAttachMenuOpen(v => !v)}>
                        <AppIcon name="add" size={moderateScale(22)} color={theme.colors.primary} />
                    </TouchableOpacity>
                    <View style={chatStyles.inputContainer}>
                        <TextInput
                            style={chatStyles.input}
                            placeholder="พิมพ์ข้อความ..."
                            placeholderTextColor="#94A3B8"
                            value={inputText}
                            onChangeText={setInputText}
                            multiline
                        />
                        <TouchableOpacity 
                            style={[chatStyles.sendButton, (!inputText.trim() && !selectedImage) && { opacity: 0.5 }]} 
                            onPress={() => sendMessage()}
                            disabled={(!inputText.trim() && !selectedImage) || isLoading}
                        >
                            <AppIcon name="send" size={moderateScale(20)} color="#fff" />
                        </TouchableOpacity>
                    </View>
                </View>
            </KeyboardAvoidingView>

            <ImageViewer
                visible={!!viewerImage}
                images={viewerImage ? [viewerImage] : []}
                onClose={() => setViewerImage(null)}
            />
        </View>
    );
};

export default ChatScreen;

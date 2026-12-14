/**
 * ไอคอน SVG แบบ inline — ไม่ต้องโหลดไลบรารีหรือฟอนต์ไอคอนจากภายนอก
 * เส้นสายเป็นแบบ outline ให้เข้ากับไอคอน Ionicons ที่ใช้ในแอปมือถือ
 */
const paths: Record<string, string> = {
    grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
    chart: 'M4 19V5M4 19h16M8 15l3-4 3 3 4-6',
    leaf: 'M4 20c0-8 6-14 16-15 0 10-6 16-14 15zM6 18c3-5 6-7 10-9',
    file: 'M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5M9 13h6M9 17h4',
    camera: 'M15 10l5-3v10l-5-3zM3 7a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z',
    user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM5 20c0-3.3 3.1-6 7-6s7 2.7 7 6',
    logout: 'M15 17l5-5-5-5M20 12H9M12 20H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h6',
    bell: 'M18 8a6 6 0 1 0-12 0c0 7-3 8-3 8h18s-3-1-3-8M13.7 21a2 2 0 0 1-3.4 0',
    menu: 'M4 6h16M4 12h16M4 18h16',
    plus: 'M12 5v14M5 12h14',
    trash: 'M4 7h16M10 11v6M14 11v6M5 7l1 13h12l1-13M9 7V4h6v3',
    chevronRight: 'M9 6l6 6-6 6',
    chevronLeft: 'M15 6l-6 6 6 6',
    send: 'M22 2L11 13M22 2l-7 20-4-9-9-4z',
    robot: 'M12 7V4M8 7h8a3 3 0 0 1 3 3v6a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3v-6a3 3 0 0 1 3-3zM9 13h.01M15 13h.01',
    ruler: 'M3 15L15 3l6 6L9 21z M7 11l2 2M10 8l2 2M13 5l2 2',
    scale: 'M12 4v16M6 8h12M6 8l-3 6h6zM18 8l-3 6h6z',
    image: 'M3 5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM8 11a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM21 15l-5-5-9 9',
    check: 'M20 6L9 17l-5-5',
    warning: 'M12 9v4M12 17h.01M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z',
    refresh: 'M21 12a9 9 0 1 1-3-6.7M21 3v6h-6',
    search: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.3-4.3',
};

type Props = {
    name: keyof typeof paths | string;
    className?: string;
    filled?: boolean;
};

export default function Icon({ name, className = 'w-5 h-5', filled = false }: Props) {
    const d = paths[name] ?? paths.grid;
    return (
        <svg
            viewBox="0 0 24 24"
            className={className}
            fill={filled ? 'currentColor' : 'none'}
            stroke="currentColor"
            strokeWidth={1.8}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            <path d={d} />
        </svg>
    );
}

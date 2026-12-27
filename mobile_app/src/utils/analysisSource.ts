// ผลวิเคราะห์มาจากหลายทาง บอกให้ผู้ใช้รู้ว่าแต่ละรายการมาจากไหน
export const sourceLabel = (source?: string | null): { text: string; icon: string } => {
    switch (source) {
        case 'Auto Schedule':
            return { text: 'ตั้งเวลาอัตโนมัติ', icon: 'alarm-outline' };
        case 'Camera Manual':
        case 'Camera Analysis':
            return { text: 'กดวิเคราะห์จากกล้อง', icon: 'videocam' };
        case 'Mobile App':
            return { text: 'สแกนด้วยมือถือ', icon: 'scan' };
        default:
            return { text: 'จากกล้อง', icon: 'videocam' };
    }
};

// AI ชอบตอบเป็น markdown แม้จะสั่งห้ามแล้ว ใช้ตัวนี้เก็บกวาด ไม่ให้มีดอกจัน/# โผล่ในแชท
/** ลบเครื่องหมาย markdown ที่ค้างในบรรทัด (ตัวหนา ตัวเอียง โค้ด) */
export const stripInline = (text: string): string =>
    text
        .replace(/`+/g, '')
        .replace(/\*{1,3}([^*\n]+?)\*{1,3}/g, '$1')
        .replace(/(^|\s)_{1,2}([^_\n]+?)_{1,2}(?=\s|$)/g, '$1$2')
        .replace(/\*+/g, '')
        .replace(/\s{2,}/g, ' ')
        .trim();

/** ทำความสะอาดทั้งข้อความก่อนเก็บ: หัวข้อ/รายการ/เส้นคั่น ให้เป็นข้อความธรรมดาที่อ่านง่าย */
export const cleanAiText = (raw: string): string =>
    raw
        .replace(/\r\n/g, '\n')
        .split('\n')
        .map(line => {
            const t = line.trim();
            if (/^([-*_=]\s*){3,}$/.test(t)) return '';            // เส้นคั่น --- ***
            if (/^\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?$/.test(t)) return null;   // แถวคั่นของตาราง
            if (/^\|.*\|$/.test(t)) return t.replace(/^\||\|$/g, '').split('|').map(c => c.trim()).filter(c => c && !/^:?-+:?$/.test(c)).join(' · ');
            const heading = t.match(/^#{1,6}\s*(.+)$/);
            if (heading) return `${stripInline(heading[1]).replace(/:$/, '')}:`;
            const bullet = t.match(/^[-*+•]\s+(.+)$/);
            if (bullet) return `• ${stripInline(bullet[1])}`;
            const quote = t.match(/^>\s?(.*)$/);
            if (quote) return stripInline(quote[1]);
            return stripInline(t);
        })
        .filter((line): line is string => line !== null)
        .join('\n')
        .replace(/\n{3,}/g, '\n\n')
        .trim();


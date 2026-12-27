import net from 'node:net';

/**
 * HTTP GET ผ่าน TCP socket ตรง
 *
 * fetch() ของ Cloudflare Workers เรียกที่อยู่ที่เป็น IP ตรงๆ ไม่ได้ (error 1003 Direct IP access not allowed)
 * และเรียกพอร์ตแปลกๆ บางพอร์ตไม่ได้ ส่วนกล้องที่เปิดพอร์ตผ่านเราเตอร์บ้านมักมีแค่ IP กับพอร์ต
 * จึงคุยกับกล้องเองผ่าน socket (Workers รองรับผ่าน connect() ที่ nodejs_compat ห่อให้เป็น net.Socket)
 */
export const rawHttpGet = (
    host: string,
    port: number,
    path: string,
    headers: Record<string, string> = {},
    timeoutMs = 8_000,
): Promise<Response> =>
    new Promise((resolve, reject) => {
        const socket = new net.Socket();
        const chunks: Buffer[] = [];
        let settled = false;

        const finish = (error?: Error) => {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            socket.destroy();
            if (error) return reject(error);
            try {
                resolve(parseResponse(Buffer.concat(chunks)));
            } catch (e) {
                reject(e as Error);
            }
        };

        const timer = setTimeout(() => finish(new Error('timeout')), timeoutMs);

        socket.on('data', chunk => {
            chunks.push(Buffer.from(chunk));
            // จบเมื่อได้ body ครบตาม Content-Length ไม่ต้องรอกล้องปิดการเชื่อมต่อ
            const all = Buffer.concat(chunks);
            const headerEnd = all.indexOf('\r\n\r\n');
            if (headerEnd < 0) return;
            const head = all.subarray(0, headerEnd).toString('latin1');
            const length = /\r\ncontent-length:\s*(\d+)/i.exec(head);
            if (length && all.length - headerEnd - 4 >= Number(length[1])) finish();
        });
        socket.once('end', () => finish());
        socket.once('close', () => finish());
        socket.once('error', error => finish(error));

        socket.connect(port, host, () => {
            const lines = [
                `GET ${path} HTTP/1.1`,
                `Host: ${port === 80 ? host : `${host}:${port}`}`,
                'User-Agent: PlantoEye',
                'Accept: */*',
                'Connection: close',
                ...Object.entries(headers).map(([k, v]) => `${k}: ${v}`),
                '',
                '',
            ];
            socket.write(lines.join('\r\n'));
        });
    });

const decodeChunked = (body: Buffer): Buffer => {
    const out: Buffer[] = [];
    let offset = 0;
    while (offset < body.length) {
        const lineEnd = body.indexOf('\r\n', offset);
        if (lineEnd < 0) break;
        const size = parseInt(body.subarray(offset, lineEnd).toString('latin1'), 16);
        if (!size) break;
        out.push(body.subarray(lineEnd + 2, lineEnd + 2 + size));
        offset = lineEnd + 2 + size + 2;
    }
    return Buffer.concat(out);
};

const parseResponse = (raw: Buffer): Response => {
    const headerEnd = raw.indexOf('\r\n\r\n');
    if (headerEnd < 0) throw new Error('bad response');

    const [statusLine, ...headerLines] = raw.subarray(0, headerEnd).toString('latin1').split('\r\n');
    const status = Number(statusLine.split(' ')[1]) || 502;
    const headers = new Headers();
    for (const line of headerLines) {
        const i = line.indexOf(':');
        if (i > 0) headers.append(line.slice(0, i).trim(), line.slice(i + 1).trim());
    }

    let body = raw.subarray(headerEnd + 4);
    if (/chunked/i.test(headers.get('transfer-encoding') ?? '')) body = decodeChunked(body);
    const length = Number(headers.get('content-length'));
    if (length && body.length > length) body = body.subarray(0, length);

    headers.delete('transfer-encoding');
    return new Response(status === 204 || status === 304 ? null : body, { status, headers });
};

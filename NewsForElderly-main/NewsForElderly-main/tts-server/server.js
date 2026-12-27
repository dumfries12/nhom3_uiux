
const express = require("express");
const cors = require("cors");
const path = require("path");

require("dotenv").config({
    path: path.join(__dirname, ".env")
});

const app = express();

// ==========================================
// 1. CẤU HÌNH SERVER
// ==========================================

const PORT = Number(process.env.PORT || 3001);

app.use(cors({
    origin: /^http:\/\/(localhost|127\.0\.0\.1):\d+$/
}));

app.use(express.json({
    limit: "100kb"
}));

// ==========================================
// 2. DANH SÁCH 6 GIỌNG ĐỌC
// ==========================================

const VOICES = {
    north: {
        male: "hn-thanhtung",
        female: "hn-quynhanh"
    },

    central: {
        male: "hue-baoquoc",
        female: "hue-maingoc"
    },

    south: {
        male: "hcm-minhquan",
        female: "hcm-diemmy"
    }
};

// ==========================================
// 3. KIỂM TRA SERVER
// ==========================================

app.get("/", (req, res) => {
    res.send("NANG TTS Server is running!");
});

app.get("/api/health", (req, res) => {
    res.json({
        status: "success",
        message: "TTS Server đang hoạt động",
        tokenConfigured: Boolean(
            process.env.VIETTEL_TTS_TOKEN
        )
    });
});

// ==========================================
// 4. DANH SÁCH GIỌNG ĐỌC
// ==========================================

app.get("/api/voices", (req, res) => {
    res.json([
        {
            name: "Thanh Tùng",
            gender: "male",
            region: "north",
            code: "hn-thanhtung"
        },
        {
            name: "Quỳnh Anh",
            gender: "female",
            region: "north",
            code: "hn-quynhanh"
        },
        {
            name: "Bảo Quốc",
            gender: "male",
            region: "central",
            code: "hue-baoquoc"
        },
        {
            name: "Mai Ngọc",
            gender: "female",
            region: "central",
            code: "hue-maingoc"
        },
        {
            name: "Minh Quân",
            gender: "male",
            region: "south",
            code: "hcm-minhquan"
        },
        {
            name: "Diễm My",
            gender: "female",
            region: "south",
            code: "hcm-diemmy"
        }
    ]);
});

// ==========================================
// 5. API CHUYỂN VĂN BẢN THÀNH GIỌNG NÓI
// ==========================================

app.post("/api/tts", async (req, res) => {
    try {
        const {
            text,
            gender = "male",
            region = "north",
            speed = 1
        } = req.body || {};

        // Kiểm tra nội dung bài báo
        if (
            typeof text !== "string" ||
            !text.trim()
        ) {
            return res.status(400).json({
                message: "Nội dung bài báo đang trống."
            });
        }

        // Giới hạn nội dung
        if (text.length > 10000) {
            return res.status(400).json({
                message: "Nội dung bài báo quá dài."
            });
        }

        // Kiểm tra giới tính và vùng miền
        if (
            !["male", "female"].includes(gender) ||
            !["north", "central", "south"].includes(region)
        ) {
            return res.status(400).json({
                message: "Giọng đọc không hợp lệ."
            });
        }

        const voice = VOICES[region][gender];

        // Kiểm tra tốc độ
        const voiceSpeed = Number(speed);

        if (
            !Number.isFinite(voiceSpeed) ||
            voiceSpeed < 0.8 ||
            voiceSpeed > 1.2
        ) {
            return res.status(400).json({
                message: "Tốc độ phải từ 0.8 đến 1.2."
            });
        }

        // Kiểm tra Token
        const token = process.env.VIETTEL_TTS_TOKEN?.trim();

        if (!token || token === "TOKEN_CUA_BAN") {
            return res.status(500).json({
                message: "Chưa cấu hình Token Viettel AI."
            });
        }

        console.log("-----------------------------");
        console.log("Đang tạo giọng đọc...");
        console.log("Giọng:", voice);
        console.log("Tốc độ:", voiceSpeed);
        console.log("Số ký tự:", text.length);

        // Gọi API Viettel AI
        const response = await fetch(
            "https://viettelai.vn/tts/speech_synthesis",
            {
                method: "POST",

                headers: {
                    "Content-Type": "application/json",
                    "Accept": "*/*"
                },

                body: JSON.stringify({
                    text: text.trim(),
                    voice: voice,
                    speed: voiceSpeed,
                    token: token,
                    tts_return_option: 3,
                    without_filter: false
                }),

                signal: AbortSignal.timeout(120000)
            }
        );

        const contentType =
            response.headers.get("content-type") || "";

        // Xử lý lỗi từ Viettel AI
        if (
            !response.ok ||
            contentType.includes("json") ||
            contentType.includes("text/")
        ) {
            let message =
                "Viettel AI không thể tạo giọng đọc.";

            try {
                const errorData = await response.json();

                message =
                    errorData.vi_message ||
                    errorData.en_message ||
                    message;
            } catch {
                // Sử dụng thông báo mặc định
            }

            console.error(
                "Lỗi Viettel AI:",
                response.status
            );

            return res.status(502).json({
                message: message
            });
        }

        // Chuyển dữ liệu thành âm thanh
        const audioBuffer = Buffer.from(
            await response.arrayBuffer()
        );

        if (audioBuffer.length === 0) {
            return res.status(502).json({
                message: "Không nhận được âm thanh."
            });
        }

        // Trả file MP3 về Frontend
        res.setHeader("Content-Type", "audio/mpeg");
        res.setHeader("Cache-Control", "no-store");

        res.send(audioBuffer);

        console.log("Tạo giọng đọc thành công!");

    } catch (error) {
        console.error("Lỗi TTS:", error.message);

        if (error.name === "TimeoutError") {
            return res.status(504).json({
                message: "Dịch vụ tạo giọng đọc phản hồi quá lâu."
            });
        }

        return res.status(500).json({
            message: "Không thể kết nối dịch vụ TTS."
        });
    }
});

// ==========================================
// 6. KHỞI ĐỘNG SERVER
// ==========================================

const server = app.listen(PORT, "127.0.0.1", () => {
    console.log("");
    console.log("========================================");
    console.log("       NẮNG - TTS SERVER");
    console.log("========================================");
    console.log(`Server: http://127.0.0.1:${PORT}`);
    console.log(`API: http://127.0.0.1:${PORT}/api/tts`);
    console.log("Hỗ trợ 6 giọng đọc tiếng Việt");
    console.log("========================================");

    const token = process.env.VIETTEL_TTS_TOKEN?.trim();

    if (!token || token === "TOKEN_CUA_BAN") {
        console.log("CẢNH BÁO: Chưa cấu hình Token.");
    } else {
        console.log("Đã cấu hình Token Viettel AI.");
    }
});

server.on("error", (error) => {
    if (error.code === "EADDRINUSE") {
        console.error(`Cổng ${PORT} đang được sử dụng.`);
    } else {
        console.error("Lỗi Server:", error.message);
    }

    process.exitCode = 1;
});

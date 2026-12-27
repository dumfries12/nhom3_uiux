const TTS_API_BASE = (
  import.meta.env.VITE_TTS_API_URL || "http://127.0.0.1:3001"
).replace(/\/$/, "");

export async function requestSpeech(text, settings = {}, options = {}) {
  if (typeof text !== "string" || !text.trim()) {
    throw new Error("Không có nội dung bài viết để đọc.");
  }

  const response = await fetch(`${TTS_API_BASE}/api/tts`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    signal: options.signal,
    body: JSON.stringify({
      text: text.trim(),
      gender: settings.gender || "male",
      region: settings.region || "north",
      speed: Number(settings.speed || 1)
    })
  });

  if (!response.ok) {
    let message = "Không thể tạo giọng đọc. Vui lòng thử lại.";
    try {
      const data = await response.json();
      message = data.message || message;
    } catch {
      // Giữ thông báo mặc định khi máy chủ không trả JSON.
    }
    throw new Error(message);
  }

  const blob = await response.blob();
  if (!blob.size) throw new Error("Dịch vụ không trả về dữ liệu âm thanh.");
  return URL.createObjectURL(blob);
}

export async function checkTtsService() {
  const response = await fetch(`${TTS_API_BASE}/api/health`);
  if (!response.ok) throw new Error("Không kết nối được máy chủ giọng đọc.");
  return response.json();
}

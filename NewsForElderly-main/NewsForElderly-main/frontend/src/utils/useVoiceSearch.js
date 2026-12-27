
import { useEffect, useRef, useState } from "react";

export function useVoiceSearch(onResult) {
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef(null);
  const callbackRef = useRef(onResult);

  const SpeechRecognition =
    window.SpeechRecognition ||
    window.webkitSpeechRecognition;

  const supported = Boolean(SpeechRecognition);

  useEffect(() => {
    callbackRef.current = onResult;
  }, [onResult]);

  useEffect(() => {
    if (!SpeechRecognition) return;

    const recognition = new SpeechRecognition();

    // Nhận diện tiếng Việt; khả năng hoạt động phụ thuộc trình duyệt và quyền micro.
    recognition.lang = "vi-VN";
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setListening(true);
    };

    recognition.onresult = (event) => {
      const text = event.results[0][0].transcript
    .trim()
    .replace(/[.,!?;:。！？]+$/g, "");

      callbackRef.current(text);
    };

    recognition.onend = () => {
      setListening(false);
    };

    recognition.onerror = (event) => {
      setListening(false);

      console.error("Lỗi nhận dạng:", event.error);

      if (event.error === "not-allowed") {
        alert("Vui lòng cấp quyền sử dụng micro.");
      } else if (event.error === "no-speech") {
        alert("Chưa nghe thấy giọng nói.");
      } else if (event.error === "service-not-allowed") {
        alert("Trình duyệt hoặc thiết bị không cho phép dịch vụ nhận diện giọng nói.");
      } else if (event.error === "network") {
        alert("Không kết nối được dịch vụ nhận diện giọng nói. Hãy kiểm tra Internet.");
      } else if (event.error !== "aborted") {
        alert("Không thể nhận dạng giọng nói.");
      }
    };

    recognitionRef.current = recognition;

    return () => {
      recognition.onstart = null;
      recognition.onend = null;
      recognition.onresult = null;
      recognition.onerror = null;

      recognition.abort();
      recognitionRef.current = null;
    };
  }, [SpeechRecognition]);

  function toggleListening() {
    const recognition = recognitionRef.current;

    if (!recognition) return;

    try {
      if (listening) {
        recognition.abort();
      } else {
        recognition.start();
      }
    } catch (error) {
      console.error(error);
    }
  }

  return {
    listening,
    supported,
    toggleListening
  };
}

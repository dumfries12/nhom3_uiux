import { useEffect, useRef, useState } from "react";
import { requestSpeech } from "../utils/tts";
import Icon from "./Icon";

function AudioPlayer({ text, settings }) {
  const audioRef = useRef(null);
  const objectUrlRef = useRef(null);
  const abortRef = useRef(null);
  const [status, setStatus] = useState("idle");
  const [error, setError] = useState("");

  function releaseAudio() {
    abortRef.current?.abort();
    abortRef.current = null;
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
    }
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
  }

  useEffect(() => {
    releaseAudio();
    setStatus("idle");
    setError("");
    return releaseAudio;
    // Settings and text identify the exact article/voice to synthesize.
  }, [text, settings?.gender, settings?.region, settings?.speed]);

  async function handleStartStop() {
    const audio = audioRef.current;
    if (!audio) return;

    if (["loading", "playing", "paused"].includes(status)) {
      releaseAudio();
      setStatus("idle");
      setError("");
      return;
    }

    try {
      setError("");
      setStatus("loading");
      const controller = new AbortController();
      abortRef.current = controller;
      const url = await requestSpeech(text, settings, { signal: controller.signal });
      abortRef.current = null;
      objectUrlRef.current = url;
      audio.src = url;
      audio.load();
      await audio.play();
      setStatus("playing");
    } catch (err) {
      releaseAudio();
      if (err.name === "AbortError") {
        setStatus("idle");
        return;
      }
      setError(err.message || "Không thể tạo giọng đọc.");
      setStatus("idle");
    }
  }

  async function handlePauseResume() {
    const audio = audioRef.current;
    if (!audio || !["playing", "paused"].includes(status)) return;
    if (status === "playing") {
      audio.pause();
      setStatus("paused");
      return;
    }
    try {
      await audio.play();
      setStatus("playing");
    } catch {
      setError("Không thể tiếp tục phát âm thanh.");
      setStatus("paused");
    }
  }

  return (
    <div className="audio-player">
      <audio
        ref={audioRef}
        preload="none"
        onEnded={() => {
          setStatus("idle");
          if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
          objectUrlRef.current = null;
        }}
        onError={() => {
          if (status !== "loading") {
            setError("Không tải được âm thanh.");
            setStatus("idle");
          }
        }}
      />
      <div className="speech-controls">
        <button type="button" onClick={handleStartStop} disabled={!text?.trim()}>
          {status === "idle" ? <><Icon name="volume" size={18} /> Đọc bài</> : status === "loading" ? "Đang tạo giọng đọc…" : <><Icon name="stop" size={18} /> Kết thúc</>}
        </button>
        <button
          type="button"
          onClick={handlePauseResume}
          disabled={!(["playing", "paused"].includes(status))}
        >{status === "paused" ? <><Icon name="play" size={17} /> Tiếp tục</> : <><Icon name="pause" size={17} /> Tạm dừng</>}</button>
      </div>
      {status === "loading" && <p className="audio-status" aria-live="polite">Đang tạo âm thanh cho riêng bài viết này…</p>}
      {error && <p className="audio-error" role="alert">{error}</p>}
    </div>
  );
}

export default AudioPlayer;

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import "./VoiceSettings.css";
import {
  loadVoiceSettings,
  saveVoiceSettings
} from "../utils/voiceSettings";
import { requestSpeech } from "../utils/tts";
import Icon from "./Icon";

function VoiceSettings({ onApply }) {
  const dialogRef = useRef(null);
  const previewAudioRef = useRef(null);
  const previewUrlRef = useRef(null);
  const previewAbortRef = useRef(null);
  const [settings, setSettings] = useState(loadVoiceSettings);
  const [draft, setDraft] = useState(settings);
  const [isOpen, setIsOpen] = useState(false);
  const [previewing, setPreviewing] = useState(false);
  const [previewError, setPreviewError] = useState("");

  function stopPreview() {
    previewAbortRef.current?.abort();
    previewAbortRef.current = null;
    previewAudioRef.current?.pause();
    previewAudioRef.current = null;
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    previewUrlRef.current = null;
    setPreviewing(false);
  }

  useEffect(() => () => {
    previewAbortRef.current?.abort();
    previewAudioRef.current?.pause();
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
  }, []);

  const voiceNames = {
    north: { male: "Thanh Tùng", female: "Quỳnh Anh" },
    central: { male: "Bảo Quốc", female: "Mai Ngọc" },
    south: { male: "Minh Quân", female: "Diễm My" }
  };

  function openSettings() {
    setDraft({ ...settings });
    setPreviewError("");
    dialogRef.current?.showModal();
    setIsOpen(true);
  }

  function closeSettings() {
    stopPreview();
    dialogRef.current?.close();
  }

  function updateSetting(key, value) {
    setDraft((previous) => ({ ...previous, [key]: value }));
  }

  async function previewVoice() {
    if (previewing) {
      stopPreview();
      return;
    }

    try {
      setPreviewError("");
      setPreviewing(true);
      const controller = new AbortController();
      previewAbortRef.current = controller;
      const url = await requestSpeech(
        "Xin kính chào quý độc giả. Đây là giọng đọc thử của website Nắng. Chúc quý độc giả một ngày tốt lành.",
        draft,
        { signal: controller.signal }
      );
      previewAbortRef.current = null;
      previewUrlRef.current = url;
      const audio = new Audio(url);
      previewAudioRef.current = audio;
      audio.onended = () => {
        setPreviewing(false);
        if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
        previewUrlRef.current = null;
        previewAudioRef.current = null;
      };
      audio.onerror = () => {
        setPreviewing(false);
        setPreviewError("Không phát được âm thanh thử.");
      };
      await audio.play();
    } catch (error) {
      previewAbortRef.current = null;
      setPreviewing(false);
      if (error.name !== "AbortError") {
        setPreviewError(error.message || "Không thể nghe thử giọng đọc.");
      }
    }
  }

  function applySettings() {
    const saved = saveVoiceSettings(draft);
    setSettings(saved);
    onApply?.(saved);
    closeSettings();
  }

  return (
    <>
      <button
        type="button"
        className="voice-settings-trigger"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        onClick={openSettings}
      >
        <Icon name="volume" size={18} /> Giọng đọc
      </button>

      {createPortal(
        <dialog
          ref={dialogRef}
          className="voice-settings-dialog"
          aria-labelledby="voice-settings-title"
          onClose={() => setIsOpen(false)}
        >
          <div className="voice-settings-header">
            <h2 id="voice-settings-title"><Icon name="volume" size={20} /> Cài đặt giọng đọc</h2>
            <button
              type="button"
              className="voice-close-button"
              aria-label="Đóng cài đặt"
              onClick={closeSettings}
            ><Icon name="x" size={20} /></button>
          </div>

          <div className="voice-settings-content">
            <section className="voice-section">
              <h3>Loại giọng</h3>
              <div className="voice-options voice-two-columns">
                {[{ value: "male", label: "Nam" }, { value: "female", label: "Nữ" }].map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    aria-pressed={draft.gender === item.value}
                    className={draft.gender === item.value ? "voice-option selected" : "voice-option"}
                    onClick={() => updateSetting("gender", item.value)}
                  >{item.label}</button>
                ))}
              </div>
            </section>

            <section className="voice-section">
              <h3>Vùng miền</h3>
              <div className="voice-options voice-three-columns">
                {[
                  { value: "north", label: "Bắc" },
                  { value: "central", label: "Trung" },
                  { value: "south", label: "Nam" }
                ].map((region) => (
                  <button
                    key={region.value}
                    type="button"
                    aria-pressed={draft.region === region.value}
                    className={draft.region === region.value ? "voice-option selected" : "voice-option"}
                    onClick={() => updateSetting("region", region.value)}
                  >{region.label}</button>
                ))}
              </div>
              <p className="voice-provider-note">
                Giọng đang chọn: {voiceNames[draft.region][draft.gender]}
              </p>
            </section>

            <section className="voice-section">
              <div className="voice-speed-heading">
                <label htmlFor="voice-speed">Tốc độ đọc</label>
                <span className="voice-speed-value">{Number(draft.speed).toFixed(1)}x</span>
              </div>
              <input
                id="voice-speed"
                className="voice-speed-slider"
                type="range"
                min="0.8"
                max="1.2"
                step="0.1"
                value={draft.speed}
                onChange={(event) => updateSetting("speed", Number(event.target.value))}
                style={{ "--voice-progress": `${((draft.speed - 0.8) / 0.4) * 100}%` }}
              />
              <div className="voice-speed-labels">
                <span>Chậm</span><span>Vừa</span><span>Nhanh</span>
              </div>
            </section>

            <div className="voice-settings-actions">
              <button
                type="button"
                className="voice-preview-button"
                onClick={previewVoice}
              >{previewing ? <><Icon name="stop" size={17} /> Dừng nghe</> : <><Icon name="play" size={17} /> Nghe thử</>}</button>
              <button
                type="button"
                className="voice-apply-button"
                onClick={applySettings}
              ><Icon name="check" size={17} /> Áp dụng</button>
            </div>
            {previewError && <p className="voice-preview-error" role="alert">{previewError}</p>}
            <p className="voice-provider-note">Giọng đọc yêu cầu máy chủ TTS và khóa API Viettel AI được cấu hình ở Backend.</p>
          </div>
        </dialog>,
        document.body
      )}
    </>
  );
}

export default VoiceSettings;

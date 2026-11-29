"use client";
import { useEffect, useState } from "react";

const STEPS: Array<[string, string]> = [
  ["Đây là bảng của anh", "Mỗi dòng trong bảng là một công ty hoặc một người. Các cột bên phải là dữ liệu anh mua thêm bằng credits."],
  ["Credits là tiền trong platform", "Số dư credits nằm ở cột trái. Credits đến từ gói subscription hàng tháng và từ nút Mua thêm credits. Mỗi action đều ghi rõ giá trước khi chạy — không có trừ ngầm."],
  ["Bấm \"+ Add column\" để thêm dữ liệu", "Chọn action như Find work email hay Verify email, kết quả sẽ chảy vào bảng theo từng dòng và credits trừ theo đúng số dòng chạy được. Dòng lấy từ bộ nhớ đệm (CACHE) rẻ hơn."],
  ["Màu sắc luôn đi kèm chữ", "Trên đầu bảng có thanh chú thích: xanh lá = tìm thấy / hợp lệ, vàng = đang chạy, đỏ = không tìm thấy / email chết, xám = chưa chạy. Không cần đoán qua màu."],
];

export function GuideOverlay({ forceOpen, onClose }: { forceOpen: boolean; onClose: () => void }) {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (forceOpen) { setOpen(true); setStep(0); return; }
    try {
      if (!localStorage.getItem("quarry_guide_seen")) setOpen(true);
    } catch { /* ignore */ }
  }, [forceOpen]);
  if (!open) return null;
  const last = step === STEPS.length - 1;
  function close() {
    try { localStorage.setItem("quarry_guide_seen", "1"); } catch { /* ignore */ }
    setOpen(false);
    onClose();
  }
  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-ink/50 p-4">
      <div className="w-full max-w-md rounded-[24px] bg-white p-7 shadow-2xl">
        <div className="text-xs font-bold uppercase tracking-wider text-ink-soft">Hướng dẫn · {step + 1}/{STEPS.length}</div>
        <h2 className="mt-2 text-xl font-bold">{STEPS[step][0]}</h2>
        <p className="mt-2 text-sm leading-relaxed text-ink-soft">{STEPS[step][1]}</p>
        <div className="mt-6 flex items-center gap-2">
          <button onClick={close} className="text-sm font-medium text-ink-soft hover:underline">Bỏ qua</button>
          <div className="ml-auto flex gap-2">
            {step > 0 && (
              <button onClick={() => setStep(step - 1)} className="rounded-full bg-cream-dark px-4 py-2 text-sm font-semibold">← Trước</button>
            )}
            {last ? (
              <button onClick={close} className="rounded-full bg-ink px-5 py-2 text-sm font-semibold text-white">Bắt đầu dùng</button>
            ) : (
              <button onClick={() => setStep(step + 1)} className="rounded-full bg-ink px-5 py-2 text-sm font-semibold text-white">Tiếp →</button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

import React from "react";

export default function ConfessionModal({ isOpen, onClose, mode, confessionText, onSave }) {
  const [draft, setDraft] = React.useState(confessionText);

  React.useEffect(() => setDraft(confessionText), [confessionText]);

  if (!isOpen) return null;

  const handleSubmit = () => {
    if (mode === "edit") {
      onSave?.(draft);
    }
    onClose?.();
  };

  const isView = mode === "view";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60">
      <div
        className={`relative w-full max-w-2xl rounded-3xl overflow-hidden shadow-2xl border ${
          isView ? "bg-gradient-to-b from-slate-900 via-slate-800 to-blue-900" : "bg-white"
        }`}
      >
        <div className="absolute inset-0 pointer-events-none">
          {isView && (
            <div className="w-full h-full bg-[radial-gradient(circle_at_20%_20%,rgba(255,255,255,0.3),transparent_25%),radial-gradient(circle_at_80%_0%,rgba(255,255,255,0.2),transparent_20%),radial-gradient(circle_at_40%_60%,rgba(255,255,255,0.15),transparent_22%)] animate-pulse" />
          )}
        </div>
        <div className="relative p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className={`text-xs uppercase tracking-[0.3em] ${isView ? "text-slate-200" : "text-slate-500"}`}>Cây bút ghi âm</p>
              <h3 className={`text-2xl font-bold ${isView ? "text-white" : "text-slate-800"}`}>
                {isView ? "Lời gió gửi trăng" : "Ghi âm bí mật"}
              </h3>
            </div>
            <button
              onClick={onClose}
              className={`rounded-full px-3 py-1 text-sm font-semibold ${isView ? "bg-white/20 text-white" : "bg-slate-100 text-slate-700"}`}
            >
              Đóng
            </button>
          </div>

          {isView ? (
            <div className="relative bg-white/10 border border-white/20 rounded-2xl p-5 text-white space-y-3 backdrop-blur">
              <p className="text-sm leading-relaxed whitespace-pre-line">{confessionText}</p>
              <div className="text-xs uppercase tracking-[0.3em] text-slate-200">Đêm đầy sao, gió khẽ kể</div>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-sm text-slate-600">Viết ra điều muốn gửi Trăng. Nội dung sẽ hiện khi Trăng mở bút hoặc khi hai bạn đủ điểm.</p>
              <textarea
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                rows={5}
                className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm focus:ring-2 focus:ring-sky-300"
                placeholder="Gõ lời tỏ tình..."
              />
              <div className="flex justify-end gap-2">
                <button
                  onClick={handleSubmit}
                  className="px-4 py-2 bg-gradient-to-r from-sky-500 to-indigo-500 text-white rounded-xl shadow"
                >
                  Lưu & đóng
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

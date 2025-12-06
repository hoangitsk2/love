import React, { useEffect, useMemo, useState } from "react";
import ConfessionModal from "./ConfessionModal";
import {
  initializeApp,
  getApps,
} from "firebase/app";
import {
  addDoc,
  collection,
  doc,
  getFirestore,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from "firebase/firestore";

// Replace the placeholders below with your Firebase project settings before deploy.
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_AUTH_DOMAIN",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_STORAGE_BUCKET",
  messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
  appId: "YOUR_APP_ID",
};

const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
const db = getFirestore(app);

const characters = {
  judy: {
    id: "judy",
    label: "Trăng (Judy Hopps)",
    emoji: "🐰",
    color: "from-sky-200 to-sky-50",
  },
  nick: {
    id: "nick",
    label: "Gió (Nick Wilde)",
    emoji: "🦊",
    color: "from-amber-100 to-slate-50",
  },
};

const rewardCatalog = [
  {
    id: "boba",
    title: "Nick mời Judy đi trà sữa",
    detail: "Vé mời với topping trân châu đen",
    cost: 300,
  },
  {
    id: "song",
    title: "Judy hát cho Nick nghe",
    detail: "Một bài hát bất kỳ trong playlist 96.0",
    cost: 450,
  },
  {
    id: "walk",
    title: "Cùng đi dạo",
    detail: "Dạo phố dưới trời trăng gió",
    cost: 500,
  },
];

function useFirestoreCollection(path, options = {}) {
  const [items, setItems] = useState([]);

  useEffect(() => {
    const q = query(collection(db, path), orderBy("createdAt", "asc"));
    const unsub = onSnapshot(q, (snapshot) => {
      const docs = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
      setItems(docs);
      options?.onData?.(docs);
    });
    return () => unsub();
  }, [path]);

  return items;
}

export default function App() {
  const [character, setCharacter] = useState(null);
  const [tab, setTab] = useState("mission");
  const [toast, setToast] = useState("");
  const [missionInput, setMissionInput] = useState({ judy: "", nick: "" });
  const [messageText, setMessageText] = useState("");
  const [redeemed, setRedeemed] = useState([]);
  const [isConfessionOpen, setConfessionOpen] = useState(false);
  const [confession, setConfession] = useState("Một ngày nào đó, chúng ta sẽ cùng nhìn ngắm bầu trời.");
  const [sharedPoints, setSharedPoints] = useState(0);

  const tasks = useFirestoreCollection("tasks", {
    onData: (docs) => {
      const nickDone = docs.filter((d) => d.assignee === "nick" && d.completed);
      if (character === "judy" && nickDone.length) {
        setToast("Gió đã hoàn thành nhiệm vụ! Cố lên Trăng ơi");
        setTimeout(() => setToast(""), 3500);
      }
      const points = docs.filter((d) => d.completed).length * 120;
      setSharedPoints(points);
    },
  });
  const messages = useFirestoreCollection("messages");

  useEffect(() => {
    const confessionDoc = doc(db, "secret", "confession");
    const unsub = onSnapshot(confessionDoc, (snap) => {
      if (snap.exists()) {
        setConfession(snap.data().text || confession);
      }
    });
    return () => unsub();
  }, []);

  const progress = useMemo(() => {
    if (!tasks.length) return 0;
    const done = tasks.filter((t) => t.completed).length;
    return Math.min(100, Math.round((done / tasks.length) * 100));
  }, [tasks]);

  const tasksByOwner = useMemo(() => ({
    judy: tasks.filter((t) => t.assignee === "judy"),
    nick: tasks.filter((t) => t.assignee === "nick"),
  }), [tasks]);

  const sharedLevelLabel = useMemo(() => {
    if (progress >= 90) return "Cộng sự huyền thoại";
    if (progress >= 60) return "Bạn đồng hành";
    if (progress >= 30) return "Đôi bạn tiến bộ";
    return "Tập sự trăng gió";
  }, [progress]);

  const handleAddTask = async (owner) => {
    if (!missionInput[owner]) return;
    await addDoc(collection(db, "tasks"), {
      assignee: owner,
      title: missionInput[owner],
      completed: false,
      createdAt: serverTimestamp(),
    });
    setMissionInput((prev) => ({ ...prev, [owner]: "" }));
  };

  const toggleTask = async (task) => {
    const ref = doc(db, "tasks", task.id);
    await updateDoc(ref, { completed: !task.completed });
  };

  const sendMessage = async () => {
    if (!messageText.trim()) return;
    await addDoc(collection(db, "messages"), {
      author: character,
      body: messageText.trim(),
      createdAt: serverTimestamp(),
    });
    setMessageText("");
  };

  const redeemReward = async (reward) => {
    if (sharedPoints < reward.cost) return;
    await addDoc(collection(db, "redeems"), {
      title: reward.title,
      cost: reward.cost,
      requester: character,
      createdAt: serverTimestamp(),
    });
    setRedeemed((prev) => [...prev, reward.id]);
  };

  const saveConfession = async (text) => {
    const confessionDoc = doc(db, "secret", "confession");
    await setDoc(confessionDoc, { text, updatedAt: serverTimestamp() });
    setConfession(text);
  };

  const canSeeConfession = character === "judy" || sharedPoints >= 1000;

  if (!character) {
    return (
      <div className="min-h-screen bg-sky-50 text-blue-900 flex items-center justify-center font-[\"Nunito\",\"Quicksand\",sans-serif]">
        <div className="bg-white/80 shadow-lg rounded-3xl p-10 text-center space-y-6 border border-sky-100 max-w-xl w-full">
          <h1 className="text-3xl font-bold">Zootopia Secret Base</h1>
          <p className="text-slate-600">Chọn vai để bước vào căn cứ bí mật của Trăng & Gió.</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {Object.values(characters).map((c) => (
              <button
                key={c.id}
                onClick={() => setCharacter(c.id)}
                className={`w-full py-6 rounded-2xl bg-gradient-to-br ${c.color} text-xl font-semibold shadow hover:translate-y-[-2px] transition`}
              >
                <span className="text-3xl mr-2">{c.emoji}</span>
                {c.label}
              </button>
            ))}
          </div>
          <div className="text-xs text-slate-500">Chỉ dành cho 2 đặc vụ: Trăng & Gió</div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-sky-50 text-blue-900 font-[\"Nunito\",\"Quicksand\",sans-serif]">
      <div className="max-w-6xl mx-auto px-4 py-6">
        <header className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-4">
            <img src="https://i.imgur.com/ynCwn1X.png" alt="Nick" className="w-12 h-12 rounded-full border-4 border-amber-200" />
            <img src="https://i.imgur.com/fF1F3dy.png" alt="Judy" className="w-12 h-12 rounded-full border-4 border-sky-200" />
            <div>
              <p className="text-sm uppercase tracking-[0.2em] text-slate-500">Level Cộng Sự</p>
              <div className="w-64 bg-slate-200 h-3 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-sky-400 via-indigo-400 to-amber-300"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <p className="text-xs text-slate-600 mt-1">{sharedLevelLabel} — {progress}%</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="px-4 py-2 bg-white/80 rounded-full shadow border border-sky-100">
              Điểm chung: <span className="font-bold text-sky-700">{sharedPoints}</span>
            </div>
            <button
              onClick={() => setConfessionOpen(true)}
              className="text-xl px-3 py-2 rounded-full bg-white/80 border border-slate-200 shadow hover:shadow-lg transition"
              title="Cây bút ghi âm"
            >
              ✏️
            </button>
          </div>
        </header>

        <div className="bg-white/90 rounded-3xl shadow-lg border border-sky-100">
          <nav className="flex gap-2 px-4 pt-4">
            {[
              { id: "mission", label: "Nhiệm vụ đồng đội" },
              { id: "radio", label: "Tần số 96.0" },
              { id: "reward", label: "Cửa hàng đổi quà" },
            ].map((item) => (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`px-4 py-2 rounded-full text-sm font-semibold transition ${
                  tab === item.id ? "bg-sky-200 text-sky-800" : "text-slate-500 hover:text-sky-700"
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          {tab === "mission" && (
            <section className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
              {["nick", "judy"].map((owner) => (
                <div key={owner} className="bg-gradient-to-br from-white via-sky-50 to-slate-50 rounded-2xl p-4 border border-slate-100 shadow-sm">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <span className="text-2xl">{characters[owner].emoji}</span>
                      <h3 className="font-bold text-lg">Việc của {owner === "nick" ? "Gió" : "Trăng"}</h3>
                    </div>
                  </div>
                  <div className="space-y-2 max-h-72 overflow-y-auto pr-2">
                    {tasksByOwner[owner].map((task) => (
                      <label key={task.id} className="flex items-start gap-3 p-3 bg-white rounded-xl shadow border border-slate-100">
                        <input
                          type="checkbox"
                          checked={task.completed}
                          onChange={() => toggleTask(task)}
                          className="mt-1 w-4 h-4 text-sky-600 rounded border-slate-300"
                        />
                        <div>
                          <p className={`font-medium ${task.completed ? "line-through text-slate-400" : "text-slate-800"}`}>
                            {task.title}
                          </p>
                          <p className="text-xs text-slate-500">{task.completed ? "Đã xong" : "Đang chờ"}</p>
                        </div>
                      </label>
                    ))}
                    {!tasksByOwner[owner].length && (
                      <p className="text-sm text-slate-500">Chưa có nhiệm vụ. Thêm một mục nhỏ nhé!</p>
                    )}
                  </div>
                  <div className="mt-3 flex gap-2">
                    <input
                      value={missionInput[owner]}
                      onChange={(e) => setMissionInput((prev) => ({ ...prev, [owner]: e.target.value }))}
                      placeholder="Thêm nhiệm vụ..."
                      className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm focus:ring-2 focus:ring-sky-300"
                    />
                    <button
                      onClick={() => handleAddTask(owner)}
                      className="px-4 py-2 bg-sky-500 text-white rounded-xl shadow hover:bg-sky-600"
                    >
                      +
                    </button>
                  </div>
                </div>
              ))}
              {toast && (
                <div className="md:col-span-2 px-4 py-3 bg-amber-50 text-amber-700 rounded-xl border border-amber-200 shadow flex items-center gap-2">
                  <span>📡</span>
                  <p className="text-sm">{toast}</p>
                </div>
              )}
            </section>
          )}

          {tab === "radio" && (
            <section className="p-6">
              <div className="space-y-3 max-h-[420px] overflow-y-auto pr-2">
                {messages.map((m) => (
                  <div
                    key={m.id}
                    className={`p-4 rounded-2xl shadow-sm border border-slate-100 bg-white relative ${
                      m.author === "nick" ? "ring-2 ring-amber-100" : "ring-2 ring-sky-100"
                    }`}
                  >
                    <p className="text-xs uppercase tracking-[0.2em] text-slate-500 mb-2">
                      {m.author === "nick" ? "Gió gửi tặng" : "Trăng ghi âm"}
                    </p>
                    <p className="text-slate-800 leading-relaxed whitespace-pre-line">{m.body}</p>
                  </div>
                ))}
                {!messages.length && <p className="text-sm text-slate-500">Tần số 96.0 đang chờ tín hiệu đầu tiên...</p>}
              </div>
              <div className="mt-4 flex gap-3">
                <textarea
                  value={messageText}
                  onChange={(e) => setMessageText(e.target.value)}
                  placeholder="Gửi lời động viên, link nhạc hoặc ý tưởng..."
                  className="flex-1 rounded-2xl border border-slate-200 px-4 py-3 text-sm focus:ring-2 focus:ring-sky-300"
                  rows={3}
                />
                <button
                  onClick={sendMessage}
                  className="self-end px-5 py-2 bg-gradient-to-r from-sky-500 to-indigo-500 text-white rounded-xl shadow hover:shadow-lg"
                >
                  Gửi
                </button>
              </div>
            </section>
          )}

          {tab === "reward" && (
            <section className="p-6 grid grid-cols-1 md:grid-cols-3 gap-4">
              {rewardCatalog.map((reward) => (
                <div key={reward.id} className="rounded-2xl bg-white border border-slate-100 shadow-sm p-4 flex flex-col gap-2">
                  <h4 className="font-semibold text-lg">{reward.title}</h4>
                  <p className="text-sm text-slate-500">{reward.detail}</p>
                  <div className="mt-auto flex items-center justify-between">
                    <span className="text-sm text-sky-700 font-semibold">{reward.cost} điểm</span>
                    <button
                      onClick={() => redeemReward(reward)}
                      disabled={sharedPoints < reward.cost || redeemed.includes(reward.id)}
                      className="px-4 py-2 text-sm rounded-xl border border-sky-200 bg-sky-500 text-white disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      {redeemed.includes(reward.id) ? "Đã nhận" : "Đổi quà"}
                    </button>
                  </div>
                </div>
              ))}
            </section>
          )}
        </div>
      </div>

      <ConfessionModal
        isOpen={isConfessionOpen && (character === "nick" || canSeeConfession)}
        onClose={() => setConfessionOpen(false)}
        mode={character === "nick" ? "edit" : "view"}
        confessionText={confession}
        onSave={saveConfession}
      />
    </div>
  );
}

// 👉 Để thay đổi nội dung thư tỏ tình trước khi deploy: sửa biến `confession` ở phần state hoặc cập nhật Firestore document "secret/confession".

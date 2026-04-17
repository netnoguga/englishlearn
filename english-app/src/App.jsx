import { useState, useEffect } from "react";
import { initializeApp } from "firebase/app";
import { getFirestore, doc, getDoc, setDoc } from "firebase/firestore";

// 🔥 Firebase config (thay bằng config của bạn)
const firebaseConfig = {
  apiKey: "AIzaSyBIUxNXI059cvafNTchDlj6IpzqWibWprE",
  authDomain: "englishlearning-331e7.firebaseapp.com",
  projectId: "englishlearning-331e7",
  storageBucket: "englishlearning-331e7.firebasestorage.app",
  messagingSenderId: "239264178438",
  appId: "1:239264178438:web:2563341dcb8a0406c23e87",
  measurementId: "G-49CXCG3SDW"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// ===== DATA (27 từ vựng) =====
const data = [
  { q: "Hello", a: "Xin chào" },
  { q: "Goodbye", a: "Tạm biệt" },
  { q: "Thank you", a: "Cảm ơn" },
  { q: "Sorry", a: "Xin lỗi" },
  { q: "How are you?", a: "Bạn khỏe không?" },
  { q: "Yes", a: "Có" },
  { q: "No", a: "Không" },

  { q: "Please", a: "Làm ơn" },
  { q: "Excuse me", a: "Xin phép" },
  { q: "Good morning", a: "Chào buổi sáng" },
  { q: "Good night", a: "Chúc ngủ ngon" },
  { q: "See you later", a: "Hẹn gặp lại" },
  { q: "I love you", a: "Tôi yêu bạn" },
  { q: "Help", a: "Giúp đỡ" },
  { q: "Wait", a: "Đợi" },
  { q: "Come here", a: "Lại đây" },
  { q: "Go", a: "Đi" },
  { q: "Stop", a: "Dừng lại" },
  { q: "Eat", a: "Ăn" },
  { q: "Drink", a: "Uống" },
  { q: "Sleep", a: "Ngủ" },
  { q: "Run", a: "Chạy" },
  { q: "Walk", a: "Đi bộ" },
  { q: "Buy", a: "Mua" },
  { q: "Sell", a: "Bán" },
  { q: "Open", a: "Mở" },
  { q: "Close", a: "Đóng" }
];

function shuffle(arr) {
  return [...arr].sort(() => Math.random() - 0.5);
}

export default function App() {
  const [xp, setXp] = useState(0);
  const [hearts, setHearts] = useState(3);
  const [streak, setStreak] = useState(0);
  const [mode, setMode] = useState("normal");
  const [current, setCurrent] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [timer, setTimer] = useState(30);
  const [highscore, setHighscore] = useState(0);

  // 🔥 Load highscore từ Firebase
  useEffect(() => {
    async function loadScore() {
      const ref = doc(db, "users", "demoUser");
      const snap = await getDoc(ref);
      if (snap.exists()) {
        setHighscore(snap.data().highscore || 0);
      }
    }
    loadScore();
  }, []);

  useEffect(() => {
    nextQuestion();
  }, [mode]);

  useEffect(() => {
    if (mode !== "exam") return;

    if (timer <= 0) {
      endGame();
      return;
    }

    const t = setTimeout(() => setTimer(timer - 1), 1000);
    return () => clearTimeout(t);
  }, [timer, mode]);

  function nextQuestion() {
    let q;
    if (mode === "random") {
      q = data[Math.floor(Math.random() * data.length)];
    } else {
      q = data[xp % data.length];
    }

    setCurrent(q);

    const wrong = shuffle(data.filter(x => x.a !== q.a))
      .slice(0, 3)
      .map(x => x.a);

    setAnswers(shuffle([q.a, ...wrong]));
  }

  function check(ans) {
    if (ans === current.a) {
      setXp(prev => prev + 1);
      setStreak(prev => prev + 1);
      if ((streak + 1) % 5 === 0) setHearts(h => h + 1);
    } else {
      setHearts(h => h - 1);
      setStreak(0);
    }

    if (hearts - (ans !== current.a ? 1 : 0) <= 0) {
      endGame();
      return;
    }

    nextQuestion();
  }

  // 🔥 Lưu highscore lên Firebase
  async function saveHighScore(newScore) {
    const ref = doc(db, "users", "demoUser");
    await setDoc(ref, { highscore: newScore });
  }

  function endGame() {
    if (xp > highscore) {
      setHighscore(xp);
      saveHighScore(xp);
    }

    alert("Game Over - XP: " + xp);

    setXp(0);
    setHearts(3);
    setStreak(0);
    setTimer(30);
    setMode("normal");
  }

  return (
    <div className="min-h-screen bg-black text-white flex flex-col items-center p-6">
      <h1 className="text-3xl font-bold mb-4">🔥 English App</h1>

      <div className="mb-4">
        XP: {xp} | ❤️ {hearts} | 🔥 {streak} | 🏆 {highscore}
      </div>

      <div className="mb-2">Mode: {mode}</div>
      {mode === "exam" && <div>⏱ {timer}s</div>}

      <div className="bg-gray-800 p-6 rounded-2xl mt-4 text-xl">
        {current?.q}
      </div>

      <div className="mt-4 flex flex-col gap-2">
        {answers.map((a, i) => (
          <button
            key={i}
            onClick={() => check(a)}
            className="bg-gray-700 hover:bg-gray-500 px-4 py-2 rounded-xl"
          >
            {a}
          </button>
        ))}
      </div>

      <div className="mt-6 flex gap-2">
        <button onClick={() => setMode("normal")} className="bg-blue-500 px-4 py-2 rounded">Normal</button>
        <button onClick={() => setMode("random")} className="bg-purple-500 px-4 py-2 rounded">Random</button>
        <button onClick={() => { setMode("exam"); setTimer(30); }} className="bg-red-500 px-4 py-2 rounded">Exam</button>
      </div>
    </div>
  );
}

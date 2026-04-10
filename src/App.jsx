import { useState, useEffect, useRef } from "react";

const MEALS = ["Breakfast", "Lunch", "Snack", "Dinner"];

const FOOD_SUGGESTIONS = {
  Breakfast: ["Avocado Toast", "Greek Yogurt & Berries", "Oatmeal", "Scrambled Eggs", "Smoothie Bowl", "Pancakes", "Granola"],
  Lunch: ["Grilled Chicken Salad", "Quinoa Bowl", "Veggie Wrap", "Tomato Soup", "Sushi Roll", "Caesar Salad", "Pasta Primavera"],
  Snack: ["Apple & Peanut Butter", "Trail Mix", "Hummus & Veggies", "Rice Cakes", "Cheese & Crackers", "Banana", "Dark Chocolate"],
  Dinner: ["Salmon & Asparagus", "Stir Fry", "Tacos", "Grilled Steak", "Pasta Bolognese", "Curry & Rice", "Roasted Veggie Bowl"],
};

const DEFAULT_TIMES = {
  Breakfast: "08:00",
  Lunch: "12:30",
  Snack: "15:30",
  Dinner: "19:00",
};

const MEAL_EMOJIS = {
  Breakfast: "🌅",
  Lunch: "☀️",
  Snack: "🍎",
  Dinner: "🌙",
};

const MEAL_COLORS = {
  Breakfast: { bg: "#FFF8E7", accent: "#F4A833", text: "#7A4F00" },
  Lunch: { bg: "#E8F5E9", accent: "#4CAF50", text: "#1B5E20" },
  Snack: { bg: "#FFF3E0", accent: "#FF7043", text: "#7A2500" },
  Dinner: { bg: "#EDE7F6", accent: "#7C4DFF", text: "#311B92" },
};

function formatTime(t) {
  const [h, m] = t.split(":").map(Number);
  const ampm = h >= 12 ? "PM" : "AM";
  return `${((h % 12) || 12)}:${String(m).padStart(2, "0")} ${ampm}`;
}

function getMinutesUntil(timeStr) {
  const now = new Date();
  const [h, m] = timeStr.split(":").map(Number);
  const target = new Date();
  target.setHours(h, m, 0, 0);
  if (target <= now) target.setDate(target.getDate() + 1);
  return Math.round((target - now) / 60000);
}

function Toast({ toasts, removeToast }) {
  return (
    <div style={{ position: "fixed", top: 16, right: 16, left: 16, zIndex: 9999, display: "flex", flexDirection: "column", gap: 8, pointerEvents: "none" }}>
      {toasts.map(t => (
        <div key={t.id} style={{
          background: "#1a1a2e",
          color: "#fff",
          borderRadius: 16,
          padding: "14px 18px",
          display: "flex",
          alignItems: "center",
          gap: 12,
          boxShadow: "0 8px 32px rgba(0,0,0,0.35)",
          fontSize: 14,
          fontFamily: "'Nunito', sans-serif",
          animation: "slideIn 0.3s ease",
          pointerEvents: "all",
          borderLeft: `4px solid ${MEAL_COLORS[t.meal]?.accent || "#F4A833"}`,
          maxWidth: 420,
          margin: "0 auto",
          width: "100%",
        }}>
          <span style={{ fontSize: 22 }}>{MEAL_EMOJIS[t.meal]}</span>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 700, marginBottom: 2 }}>{t.title}</div>
            <div style={{ opacity: 0.75, fontSize: 13 }}>{t.body}</div>
          </div>
          <button onClick={() => removeToast(t.id)} style={{ background: "none", border: "none", color: "#fff", cursor: "pointer", fontSize: 18, opacity: 0.5, lineHeight: 1 }}>×</button>
        </div>
      ))}
    </div>
  );
}

function MealCard({ meal, schedule, onUpdate }) {
  const [editing, setEditing] = useState(false);
  const [tempFood, setTempFood] = useState(schedule.food);
  const [tempTime, setTempTime] = useState(schedule.time);
  const colors = MEAL_COLORS[meal];
  const minutesLeft = getMinutesUntil(schedule.time);
  const isUpcoming = minutesLeft <= 60;

  return (
    <div style={{
      background: colors.bg,
      borderRadius: 20,
      padding: "18px 20px",
      boxShadow: isUpcoming ? `0 0 0 2px ${colors.accent}, 0 8px 24px rgba(0,0,0,0.08)` : "0 4px 16px rgba(0,0,0,0.07)",
      transition: "box-shadow 0.3s",
      position: "relative",
      overflow: "hidden",
    }}>
      {/* Decorative blob */}
      <div style={{
        position: "absolute", top: -20, right: -20,
        width: 80, height: 80, borderRadius: "50%",
        background: colors.accent, opacity: 0.1,
      }} />

      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 14 }}>
        <div>
          <span style={{ fontSize: 26 }}>{MEAL_EMOJIS[meal]}</span>
          <span style={{
            display: "block",
            fontFamily: "'Playfair Display', serif",
            fontSize: 20, fontWeight: 700,
            color: colors.text, marginTop: 2,
          }}>{meal}</span>
        </div>
        {isUpcoming && (
          <span style={{
            background: colors.accent, color: "#fff",
            borderRadius: 20, padding: "4px 10px",
            fontSize: 11, fontWeight: 800, letterSpacing: 0.5,
            textTransform: "uppercase",
          }}>
            {minutesLeft <= 5 ? "Now!" : `${minutesLeft}m`}
          </span>
        )}
      </div>

      {editing ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <label style={{ fontSize: 12, fontWeight: 700, color: colors.text, letterSpacing: 0.5 }}>TIME</label>
          <input
            type="time" value={tempTime}
            onChange={e => setTempTime(e.target.value)}
            style={{
              border: `2px solid ${colors.accent}`, borderRadius: 10,
              padding: "8px 12px", fontSize: 16, fontFamily: "'Nunito', sans-serif",
              background: "#fff", color: "#333", outline: "none",
            }}
          />
          <label style={{ fontSize: 12, fontWeight: 700, color: colors.text, letterSpacing: 0.5 }}>FOOD</label>
          <input
            value={tempFood}
            onChange={e => setTempFood(e.target.value)}
            placeholder="Enter food or choose below"
            style={{
              border: `2px solid ${colors.accent}`, borderRadius: 10,
              padding: "8px 12px", fontSize: 15, fontFamily: "'Nunito', sans-serif",
              background: "#fff", color: "#333", outline: "none",
            }}
          />
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 4 }}>
            {FOOD_SUGGESTIONS[meal].map(f => (
              <button key={f} onClick={() => setTempFood(f)} style={{
                background: tempFood === f ? colors.accent : "#fff",
                color: tempFood === f ? "#fff" : colors.text,
                border: `1.5px solid ${colors.accent}`,
                borderRadius: 20, padding: "4px 12px",
                fontSize: 12, fontFamily: "'Nunito', sans-serif",
                cursor: "pointer", fontWeight: 600,
                transition: "all 0.15s",
              }}>{f}</button>
            ))}
          </div>
          <div style={{ display: "flex", gap: 8, marginTop: 6 }}>
            <button onClick={() => { onUpdate(meal, { food: tempFood, time: tempTime }); setEditing(false); }} style={{
              flex: 1, background: colors.accent, color: "#fff",
              border: "none", borderRadius: 12, padding: "10px",
              fontSize: 14, fontWeight: 700, cursor: "pointer",
              fontFamily: "'Nunito', sans-serif",
            }}>Save</button>
            <button onClick={() => { setTempFood(schedule.food); setTempTime(schedule.time); setEditing(false); }} style={{
              flex: 1, background: "#fff", color: colors.text,
              border: `1.5px solid ${colors.accent}`, borderRadius: 12, padding: "10px",
              fontSize: 14, fontWeight: 700, cursor: "pointer",
              fontFamily: "'Nunito', sans-serif",
            }}>Cancel</button>
          </div>
        </div>
      ) : (
        <div>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div>
              <div style={{ fontSize: 18, fontWeight: 700, color: "#222", fontFamily: "'Nunito', sans-serif" }}>
                {schedule.food}
              </div>
              <div style={{ fontSize: 14, color: "#888", marginTop: 3, fontFamily: "'Nunito', sans-serif" }}>
                🕐 {formatTime(schedule.time)}
              </div>
            </div>
            <button onClick={() => setEditing(true)} style={{
              background: "#fff", border: `1.5px solid ${colors.accent}`,
              color: colors.accent, borderRadius: 10, padding: "6px 14px",
              fontSize: 13, cursor: "pointer", fontWeight: 700,
              fontFamily: "'Nunito', sans-serif",
            }}>Edit</button>
          </div>

          {schedule.notifyBefore && (
            <div style={{
              marginTop: 10, background: "#fff", borderRadius: 10, padding: "6px 12px",
              fontSize: 12, color: "#888", fontFamily: "'Nunito', sans-serif",
              display: "flex", alignItems: "center", gap: 6,
            }}>
              🔔 Notify {schedule.notifyBefore} min before
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function FoodScheduler() {
  const [schedules, setSchedules] = useState(() => {
    const saved = localStorage.getItem("foodSchedules");
    if (saved) return JSON.parse(saved);
    return MEALS.reduce((acc, meal) => ({
      ...acc,
      [meal]: { food: FOOD_SUGGESTIONS[meal][0], time: DEFAULT_TIMES[meal], notifyBefore: 10 }
    }), {});
  });

  const [toasts, setToasts] = useState([]);
  const [notifPerm, setNotifPerm] = useState(
  typeof Notification !== "undefined" ? Notification.permission : "denied"
);
  const [activeTab, setActiveTab] = useState("today");
  const timersRef = useRef({});
  const toastIdRef = useRef(0);

  useEffect(() => {
    localStorage.setItem("foodSchedules", JSON.stringify(schedules));
  }, [schedules]);

  const addToast = (meal, title, body) => {
    const id = ++toastIdRef.current;
    setToasts(t => [...t, { id, meal, title, body }]);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 5000);
  };

  const removeToast = id => setToasts(t => t.filter(x => x.id !== id));

  const requestNotifPermission = async () => {
  if (typeof Notification === "undefined") return;
  const perm = await Notification.requestPermission();
    setNotifPerm(perm);
    if (perm === "granted") addToast("Breakfast", "Notifications enabled! 🎉", "You'll be reminded before each meal.");
  };

  const scheduleNotifications = (meal, time, notifyBefore, food) => {
    if (timersRef.current[meal]) clearTimeout(timersRef.current[meal]);

    const [h, m] = time.split(":").map(Number);
    const now = new Date();
    const target = new Date();
    target.setHours(h, m, 0, 0);
    if (target <= now) target.setDate(target.getDate() + 1);

    const notifyAt = new Date(target.getTime() - notifyBefore * 60000);
    const delay = notifyAt - now;

    if (delay > 0) {
      timersRef.current[meal] = setTimeout(() => {
        addToast(meal, `Time for ${meal}!`, `${food} is up in ${notifyBefore} minutes`);
        if (notifPerm === "granted") {
          new Notification(`🍽 Time for ${meal}!`, {
            body: `${food} is up in ${notifyBefore} minutes`,
            icon: "https://em-content.zobj.net/source/apple/354/fork-and-knife_1f374.png",
          });
        }
      }, delay);
    }
  };

  useEffect(() => {
    MEALS.forEach(meal => {
      const s = schedules[meal];
      scheduleNotifications(meal, s.time, s.notifyBefore, s.food);
    });
    return () => Object.values(timersRef.current).forEach(clearTimeout);
  }, [schedules, notifPerm]);

  const handleUpdate = (meal, updates) => {
    setSchedules(prev => ({ ...prev, [meal]: { ...prev[meal], ...updates } }));
    addToast(meal, `${meal} updated!`, `${updates.food || schedules[meal].food} at ${formatTime(updates.time || schedules[meal].time)}`);
  };

  const totalCalories = { Breakfast: 380, Lunch: 520, Snack: 180, Dinner: 640 };
  const totalCals = MEALS.reduce((sum, m) => sum + totalCalories[m], 0);

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700;900&family=Nunito:wght@400;600;700;800&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { background: #f5f0eb; font-family: 'Nunito', sans-serif; }
        @keyframes slideIn { from { transform: translateY(-20px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
        @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
        .card-anim { animation: fadeIn 0.4s ease both; }
        .card-anim:nth-child(1) { animation-delay: 0.05s; }
        .card-anim:nth-child(2) { animation-delay: 0.1s; }
        .card-anim:nth-child(3) { animation-delay: 0.15s; }
        .card-anim:nth-child(4) { animation-delay: 0.2s; }
        ::-webkit-scrollbar { width: 6px; } ::-webkit-scrollbar-track { background: transparent; } ::-webkit-scrollbar-thumb { background: #ddd; border-radius: 3px; }
      `}</style>

      <Toast toasts={toasts} removeToast={removeToast} />

      <div style={{ minHeight: "100vh", background: "#f5f0eb", paddingBottom: 40 }}>
        {/* Header */}
        <div style={{
          background: "#1a1a2e",
          padding: "24px 20px 20px",
          position: "relative", overflow: "hidden",
        }}>
          <div style={{ position: "absolute", top: -30, right: -30, width: 120, height: 120, borderRadius: "50%", background: "#F4A833", opacity: 0.15 }} />
          <div style={{ position: "absolute", bottom: -20, left: -20, width: 80, height: 80, borderRadius: "50%", background: "#7C4DFF", opacity: 0.2 }} />
          <div style={{ maxWidth: 500, margin: "0 auto", position: "relative" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div>
                <h1 style={{ fontFamily: "'Playfair Display', serif", fontSize: 26, color: "#fff", fontWeight: 900 }}>
                  Nourish 🍽
                </h1>
                <p style={{ color: "#aaa", fontSize: 13, marginTop: 2 }}>
                  {new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}
                </p>
              </div>
              {notifPerm !== "granted" && (
                <button onClick={requestNotifPermission} style={{
                  background: "#F4A833", color: "#fff", border: "none",
                  borderRadius: 12, padding: "8px 14px", fontSize: 12,
                  fontWeight: 800, cursor: "pointer", fontFamily: "'Nunito', sans-serif",
                  letterSpacing: 0.3,
                }}>🔔 Enable Alerts</button>
              )}
              {notifPerm === "granted" && (
                <div style={{ color: "#4CAF50", fontSize: 12, fontWeight: 700, fontFamily: "'Nunito', sans-serif" }}>
                  ✓ Alerts on
                </div>
              )}
            </div>

            {/* Macros bar */}
            <div style={{
              display: "flex", gap: 8, marginTop: 16,
              background: "rgba(255,255,255,0.07)", borderRadius: 16, padding: "12px 16px",
            }}>
              {MEALS.map(meal => (
                <div key={meal} style={{ flex: 1, textAlign: "center" }}>
                  <div style={{ fontSize: 18 }}>{MEAL_EMOJIS[meal]}</div>
                  <div style={{ fontSize: 10, color: "#aaa", marginTop: 2 }}>{meal.slice(0, 3)}</div>
                  <div style={{ fontSize: 13, color: MEAL_COLORS[meal].accent, fontWeight: 800 }}>{totalCalories[meal]}</div>
                </div>
              ))}
              <div style={{ flex: 1, textAlign: "center", borderLeft: "1px solid rgba(255,255,255,0.1)", paddingLeft: 8 }}>
                <div style={{ fontSize: 18 }}>🔥</div>
                <div style={{ fontSize: 10, color: "#aaa", marginTop: 2 }}>Total</div>
                <div style={{ fontSize: 13, color: "#fff", fontWeight: 800 }}>{totalCals}</div>
              </div>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div style={{ maxWidth: 500, margin: "0 auto", padding: "16px 16px 0" }}>
          <div style={{ display: "flex", background: "#fff", borderRadius: 14, padding: 4, boxShadow: "0 2px 10px rgba(0,0,0,0.06)" }}>
            {["today", "notify"].map(tab => (
              <button key={tab} onClick={() => setActiveTab(tab)} style={{
                flex: 1, padding: "9px 0", border: "none", cursor: "pointer",
                borderRadius: 10, fontFamily: "'Nunito', sans-serif",
                fontWeight: 700, fontSize: 13, transition: "all 0.2s",
                background: activeTab === tab ? "#1a1a2e" : "transparent",
                color: activeTab === tab ? "#fff" : "#888",
              }}>
                {tab === "today" ? "📅 Today's Meals" : "🔔 Notifications"}
              </button>
            ))}
          </div>
        </div>

        <div style={{ maxWidth: 500, margin: "0 auto", padding: "16px" }}>
          {activeTab === "today" ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              {MEALS.map(meal => (
                <div key={meal} className="card-anim">
                  <MealCard meal={meal} schedule={schedules[meal]} onUpdate={handleUpdate} />
                </div>
              ))}
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div style={{
                background: "#fff", borderRadius: 20, padding: "18px 20px",
                boxShadow: "0 4px 16px rgba(0,0,0,0.07)",
              }}>
                <h3 style={{ fontFamily: "'Playfair Display', serif", fontSize: 18, marginBottom: 4, color: "#1a1a2e" }}>
                  Notification Settings
                </h3>
                <p style={{ fontSize: 13, color: "#888", marginBottom: 16 }}>
                  Set how many minutes before each meal you'd like a reminder.
                </p>
                {MEALS.map(meal => {
                  const colors = MEAL_COLORS[meal];
                  return (
                    <div key={meal} style={{
                      display: "flex", alignItems: "center", justifyContent: "space-between",
                      padding: "12px 0", borderBottom: "1px solid #f0f0f0",
                    }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <span style={{ fontSize: 22 }}>{MEAL_EMOJIS[meal]}</span>
                        <div>
                          <div style={{ fontWeight: 700, fontSize: 15, color: "#1a1a2e", fontFamily: "'Nunito', sans-serif" }}>{meal}</div>
                          <div style={{ fontSize: 12, color: "#888" }}>{formatTime(schedules[meal].time)}</div>
                        </div>
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <span style={{ fontSize: 12, color: "#888" }}>Notify</span>
                        <select
                          value={schedules[meal].notifyBefore}
                          onChange={e => handleUpdate(meal, { notifyBefore: Number(e.target.value) })}
                          style={{
                            border: `2px solid ${colors.accent}`, borderRadius: 10,
                            padding: "6px 10px", fontSize: 14,
                            fontFamily: "'Nunito', sans-serif", fontWeight: 700,
                            color: colors.text, background: colors.bg,
                            cursor: "pointer", outline: "none",
                          }}>
                          {[5, 10, 15, 20, 30].map(n => <option key={n} value={n}>{n} min</option>)}
                        </select>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div style={{
                background: "#1a1a2e", borderRadius: 20, padding: "18px 20px",
                color: "#fff",
              }}>
                <div style={{ fontFamily: "'Playfair Display', serif", fontSize: 16, marginBottom: 10 }}>
                  🔔 Notification Status
                </div>
                <div style={{
                  display: "flex", alignItems: "center", justifyContent: "space-between",
                  background: "rgba(255,255,255,0.07)", borderRadius: 12, padding: "12px 16px",
                }}>
                  <span style={{ fontSize: 13, color: "#ccc" }}>Browser Notifications</span>
                  <span style={{
                    padding: "4px 12px", borderRadius: 20, fontSize: 12, fontWeight: 800,
                    background: notifPerm === "granted" ? "#4CAF50" : notifPerm === "denied" ? "#f44336" : "#F4A833",
                    color: "#fff",
                  }}>
                    {notifPerm === "granted" ? "✓ Enabled" : notifPerm === "denied" ? "✕ Blocked" : "Pending"}
                  </span>
                </div>
                {notifPerm !== "granted" && (
                  <button onClick={requestNotifPermission} style={{
                    width: "100%", marginTop: 12,
                    background: "#F4A833", color: "#fff", border: "none",
                    borderRadius: 12, padding: "12px",
                    fontSize: 14, fontWeight: 700, cursor: "pointer",
                    fontFamily: "'Nunito', sans-serif",
                  }}>Enable Notifications</button>
                )}
                <p style={{ fontSize: 12, color: "#666", marginTop: 12, lineHeight: 1.6 }}>
                  In-app alerts always work. Browser notifications require permission and work even when the tab is in background.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

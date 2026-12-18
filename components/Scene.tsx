"use client";
import { useEffect, useState } from "react";
export default function Scene() {
  const [now, setNow] = useState<Date>();
  useEffect(() => {
    const tick = () => setNow(new Date());
    let timer: number;
    const nextMinute = () => {
      tick();
      timer = window.setTimeout(nextMinute, 60000 - (Date.now() % 60000));
    };
    nextMinute();
    return () => window.clearTimeout(timer);
  }, []);
  const time = now?.toTimeString().slice(0, 5);
  return (
    <>
      <div aria-hidden="true" className="scene">
        <div className="orb" />
        <div className="mountains" />
        <svg className="birds" viewBox="0 0 110 48" fill="currentColor">
          <path d="M4 23Q15 22 21 29Q25 20 36 18Q25 23 22 33Q14 26 4 23M51 8Q60 7 65 13Q68 6 77 6Q69 9 66 17Q60 11 51 8M76 34Q83 33 87 38Q92 32 98 33Q92 35 87 41Q83 36 76 34" />
        </svg>
        <svg className="boat" viewBox="0 0 85 54">
          <path d="M0 42Q38 49 81 41L70 48H12Z" fill="#333d49" />
          <path d="M42 3V44" stroke="#694e37" strokeWidth="1.6" />
          <path d="M40 4Q27 22 16 37L40 36Z" fill="#cf951b" />
          <path d="M45 10Q53 26 65 35L45 36Z" fill="#fcd133" />
          <path d="M12 50L78 50L39 53Z" opacity=".25" fill="#364967" />
        </svg>
      </div>
      <div
        className="clock"
        role="timer"
        aria-label={"当前时间 " + (time || "")}
      >
        <span>{time?.slice(0, 2) ?? "––"}</span>
        <i>:</i>
        <span>{time?.slice(3) ?? "––"}</span>
      </div>
      <p className="date">
        {now &&
          now.toLocaleDateString("zh-CN", { month: "long", day: "numeric" })}
        　{now && now.toLocaleDateString("zh-CN", { weekday: "long" })}
      </p>
    </>
  );
}

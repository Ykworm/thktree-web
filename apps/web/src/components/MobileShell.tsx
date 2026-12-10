import { useEffect, useState, type ReactNode } from 'react';

const fmt = (d: Date) => `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;

/** 手机壳：桌面显示为手机预览（边框 + 状态栏 + home indicator），窄屏全屏 */
export default function MobileShell({ children }: { children: ReactNode }) {
  const [time, setTime] = useState(() => fmt(new Date()));
  useEffect(() => {
    const t = setInterval(() => setTime(fmt(new Date())), 20_000);
    return () => clearInterval(t);
  }, []);

  return (
    <div className="stage">
      <div className="phone">
        <div className="status-bar">
          <span className="sb-time">{time}</span>
          <span className="sb-icons" aria-hidden>
            <svg width="17" height="11" viewBox="0 0 17 11">
              <rect x="0" y="7" width="3" height="4" rx="1" />
              <rect x="4.5" y="4.5" width="3" height="6.5" rx="1" />
              <rect x="9" y="2" width="3" height="9" rx="1" />
              <rect x="13.5" y="0" width="3" height="11" rx="1" />
            </svg>
            <svg width="16" height="11" viewBox="0 0 16 11">
              <path d="M8 10.4 5.9 8.2a3 3 0 0 1 4.2 0L8 10.4Zm-4-4.2a6.6 6.6 0 0 1 8 0l-1.5 1.5a4.5 4.5 0 0 0-5 0L4 6.2ZM1.4 3.5a10.4 10.4 0 0 1 13.2 0L13 5a8.3 8.3 0 0 0-10 0L1.4 3.5Z" />
            </svg>
            <svg width="25" height="12" viewBox="0 0 25 12">
              <rect x="0.5" y="0.5" width="21" height="11" rx="3.5" fill="none" stroke="currentColor" strokeOpacity="0.4" />
              <rect x="2" y="2" width="15" height="8" rx="2" />
              <path d="M23 4.2v3.6a2 2 0 0 0 0-3.6Z" opacity="0.4" />
            </svg>
          </span>
        </div>
        <div className="phone-screen">{children}</div>
        <div className="home-indicator" />
      </div>
    </div>
  );
}

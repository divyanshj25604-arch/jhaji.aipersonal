import React from 'react';
export default function HeaderBar() {
  return (
    <div className="header-bar">
      <div className="title">🔥 Jhaji.ai</div>
      <div className="logo-slot">[ logo here ]</div>
      <style jsx>{`
        .header-bar{
          height:64px;
          display:flex;
          align-items:center;
          justify-content:space-between;
          padding:0 20px;
          background: rgba(10,10,10,0.6);
          backdrop-filter: blur(6px);
          border-bottom: 1px solid rgba(255,255,255,0.04);
          position:sticky;
          top:0;
          z-index:50;
        }
        .title{ font-weight:700; font-size:18px; color: #fff; }
        .logo-slot{ width:120px; height:40px; border-radius:6px; display:flex; align-items:center; justify-content:center; color: rgba(255,255,255,0.4); border:1px dashed rgba(255,255,255,0.04); }
      `}</style>
    </div>
  );
}

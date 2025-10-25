import React, { useState, useEffect, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { chat, generateImage, generateVideo, analyzeMedia } from '@/api';
import HeaderBar from './HeaderBar';

export default function ChatInterface(){ 
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [typingText, setTypingText] = useState('');
  const scrollRef = useRef(null);
  const endRef = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(()=>{ 
    if (endRef && endRef.current) {
      try { endRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; } catch(e) {}
    }
    if (scrollRef.current){ scrollRef.current.scrollTop = scrollRef.current.scrollHeight; }
  }, [messages]);

  function pushMessage(msg){ setMessages(prev=>[...prev, msg]); }

  async function handleSend(){
    const text = input.trim();
    if(!text) return;
    pushMessage({ role:'user', type:'text', content:text });
    setInput('');
    setLoading(true);
    if (/^generate image/i.test(text) || text.includes('generate image')){
      const resp = await generateImage(text);
      if (resp.url) pushMessage({ role:'assistant', type:'image', content:resp.url, caption: resp.caption });
    } else if (/^generate video/i.test(text) || text.includes('generate video') || text.includes('make a video')){
      const resp = await generateVideo(text);
      if (resp.url) pushMessage({ role:'assistant', type:'video', content:resp.url, caption: resp.caption });
    } else {
      const resp = await chat(text);
      if (resp && resp.text) {
        await doTyping(resp.text);
      }
    }
    setLoading(false);
  }

  async function doTyping(fullText){
    setTypingText('');
    const reveal = async (i)=>{
      if(i>fullText.length){ 
        pushMessage({ role:'assistant', type:'text', content: fullText });
        setTypingText('');
        return;
      }
      setTypingText(fullText.slice(0,i));
      await new Promise(r=>setTimeout(r, 8));
      return reveal(i+5);
    }
    await reveal(1);
  }

  function handleDrop(e){
    e.preventDefault();
    const f = e.dataTransfer.files && e.dataTransfer.files[0];
    if(f) uploadFile(f);
  }
  function handleDragOver(e){ e.preventDefault(); }

  async function uploadFile(file){
    const fd = new FormData();
    fd.append('file', file);
    pushMessage({ role:'user', type: 'text', content: `Uploaded file: ${file.name}` });
    setLoading(true);
    try{
      const data = await analyzeMedia(fd);
      if (data && data.analysis) {
        pushMessage({ role:'assistant', type:'text', content: data.analysis });
        pushMessage({ role:'assistant', type: file.type.startsWith('image') ? 'image' : 'video', content: data.url });
      }
    }catch(e){
      console.error(e);
      pushMessage({ role:'assistant', type:'text', content: 'Failed to upload or analyze media.' });
    }
    setLoading(false);
  }

  function handleFileInput(e){
    const f = e.target.files && e.target.files[0];
    if(f) uploadFile(f);
  }

  return (
    <div className="chat-root" onDrop={handleDrop} onDragOver={handleDragOver}>
      <HeaderBar />
      <div className="chat-container">
        <div className="messages" ref={scrollRef}>
          {messages.map((m, i)=> (
            <div key={i} className={`msg ${m.role}`}>
              {m.role==='assistant' && m.type==='text' && <div className="bubble"><ReactMarkdown remarkPlugins={[remarkGfm]}>{m.content}</ReactMarkdown></div>}
              {m.role==='assistant' && m.type==='image' && <div className="bubble"><img src={m.content} alt="generated" style={{maxWidth:'720px', borderRadius:12}} /><div className="caption">{m.caption}</div><a className="download" href={m.content} download>⬇️ Download</a></div>}
              {m.role==='assistant' && m.type==='video' && <div className="bubble"><video controls src={m.content} style={{maxWidth:'720px', borderRadius:12}} /><div className="caption">{m.caption}</div><a className="download" href={m.content} download>⬇️ Download</a></div>}
              {m.role==='user' && <div className="bubble user">{m.content}</div>}
            </div>
          ))}
          {typingText && <div className="msg assistant"><div className="bubble typing">{typingText}<span className="cursor">▎</span></div></div>}
          <div ref={endRef} />
        </div>
        <div className="composer">
          <input value={input} onChange={e=>setInput(e.target.value)} placeholder="Ask Jhaji..." onKeyDown={(e)=>{ if(e.key==='Enter'){ handleSend(); } }} />
          <button onClick={()=>fileInputRef.current.click()}>Upload</button>
          <input ref={fileInputRef} type="file" style={{display:'none'}} onChange={handleFileInput} />
          <button onClick={handleSend} disabled={loading}>{loading ? 'Working...' : 'Send'}</button>
        </div>
      </div>
      <style jsx>{`
        .chat-root{ height:100vh; background:#050507; color:#fff; display:flex; flex-direction:column; }
        .chat-container{ display:flex; flex-direction:column; flex:1; padding:20px; gap:12px; }
        .messages{ flex:1; overflow:auto; padding:12px; display:flex; flex-direction:column; gap:10px; }
        .bubble{ background:rgba(255,255,255,0.04); padding:14px; border-radius:12px; max-width:80%; }
        .bubble.user{ background:linear-gradient(90deg,#0f172a,#07113a); align-self:flex-end; color:#fff; }
        .msg.assistant{ align-self:flex-start; }
        .composer{ height:72px; display:flex; gap:8px; align-items:center; padding:0 12px; border-top:1px solid rgba(255,255,255,0.03); }
        input[type="text"], input[type="file"]{ background:transparent; color:#fff; border:1px solid rgba(255,255,255,0.06); padding:10px 12px; border-radius:8px; flex:1; }
        .typing{ opacity:0.95; }
        .cursor{ opacity:0.8; margin-left:6px; animation: blink 1s infinite; }
        @keyframes blink{ 0%{opacity:1}50%{opacity:0.2}100%{opacity:1} }
        .download{ display:inline-block; margin-top:8px; color:#a7f3d0; text-decoration:none; }
      `}</style>
    </div>
  );
}

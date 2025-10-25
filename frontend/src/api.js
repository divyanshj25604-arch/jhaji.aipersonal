const API_ROOT = process.env.REACT_APP_API_ROOT || 'http://localhost:5000/api';
export async function chat(prompt){
  const res = await fetch(`${API_ROOT}/chat`, {
    method: 'POST',
    headers: {'Content-Type':'application/json'},
    body: JSON.stringify({ prompt })
  });
  return res.json();
}
export async function generateImage(prompt){
  const res = await fetch(`${API_ROOT}/generate-image`, {
    method: 'POST',
    headers: {'Content-Type':'application/json'},
    body: JSON.stringify({ prompt })
  });
  return res.json();
}
export async function generateVideo(prompt){
  const res = await fetch(`${API_ROOT}/generate-video`, {
    method: 'POST',
    headers: {'Content-Type':'application/json'},
    body: JSON.stringify({ prompt })
  });
  return res.json();
}
export async function analyzeMedia(formData){
  const res = await fetch(`${API_ROOT}/analyze-media`, {
    method: 'POST',
    body: formData
  });
  return res.json();
}

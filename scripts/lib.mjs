export async function image(prompt) {
  const r = await fetch('https://router.huggingface.co/hf-inference/models/black-forest-labs/FLUX.1-schnell', {
    method: 'POST', headers: { Authorization: `Bearer ${process.env.HF_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ inputs: prompt }) });
  if (!r.ok) throw new Error('Image: ' + (await r.text()));
  return new Blob([await r.arrayBuffer()], { type: 'image/jpeg' });
}
export async function upload(blob) {
  const f = new FormData(); f.append('file', blob, 'p.jpg'); f.append('upload_preset', process.env.CLOUDINARY_PRESET);
  const j = await (await fetch(`https://api.cloudinary.com/v1_1/${process.env.CLOUDINARY_CLOUD}/image/upload`, { method: 'POST', body: f })).json();
  if (!j.secure_url) throw new Error('Upload: ' + JSON.stringify(j));
  return j.secure_url.replace('/upload/', '/upload/f_jpg/');
}


import { InferenceClient } from '@huggingface/inference';

const hf = new InferenceClient(process.env.HF_TOKEN);

export async function image(prompt) {
  const blob = await hf.textToImage({
    provider: 'auto',
    model: 'black-forest-labs/FLUX.1-dev',
    inputs: prompt
  });

  return blob;
}

export async function upload(blob) {
  const f = new FormData();
  f.append('file', blob, 'p.jpg');
  f.append('upload_preset', process.env.CLOUDINARY_PRESET);

  const j = await (await fetch(
    `https://api.cloudinary.com/v1_1/${process.env.CLOUDINARY_CLOUD}/image/upload`,
    { method: 'POST', body: f }
  )).json();

  if (!j.secure_url) {
    throw new Error('Upload: ' + JSON.stringify(j));
  }

  return j.secure_url.replace('/upload/', '/upload/f_jpg/');
}

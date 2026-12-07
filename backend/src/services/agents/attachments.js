// Detección de adjuntos multimedia (imagen o audio) por firma binaria (magic bytes).
// No confía en la extensión ni en el MIME que envía el cliente.

const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024;

// Formatos de audio aceptados por input_audio de OpenRouter
const AUDIO_FORMATS = ['wav', 'mp3', 'ogg', 'flac', 'm4a'];

function unsupported(message) {
  const error = new Error(message);
  error.status = 415;
  return error;
}

function detectAttachment(buffer, originalName = '') {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) {
    throw unsupported('El adjunto está vacío o es demasiado pequeño para analizarlo.');
  }
  if (buffer.length > MAX_ATTACHMENT_BYTES) {
    const error = new Error('El adjunto supera el máximo de 10 MB.');
    error.status = 413;
    throw error;
  }

  const base64 = buffer.toString('base64');
  const ascii4 = buffer.slice(0, 4).toString('latin1');
  const ascii4At8 = buffer.slice(8, 12).toString('latin1');

  // ---- Imágenes ----
  if (buffer[0] === 0x89 && ascii4 === '\x89PNG') {
    return imageAttachment('image/png', base64, originalName);
  }
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return imageAttachment('image/jpeg', base64, originalName);
  }
  if (ascii4 === 'GIF8') {
    return imageAttachment('image/gif', base64, originalName);
  }
  if (ascii4 === 'RIFF' && ascii4At8 === 'WEBP') {
    return imageAttachment('image/webp', base64, originalName);
  }

  // ---- Audio ----
  if (ascii4 === 'RIFF' && ascii4At8 === 'WAVE') {
    return audioAttachment('wav', base64, originalName);
  }
  if (buffer.slice(0, 3).toString('latin1') === 'ID3' || (buffer[0] === 0xff && (buffer[1] & 0xe0) === 0xe0)) {
    return audioAttachment('mp3', base64, originalName);
  }
  if (ascii4 === 'OggS') {
    return audioAttachment('ogg', base64, originalName);
  }
  if (ascii4 === 'fLaC') {
    return audioAttachment('flac', base64, originalName);
  }
  if (buffer.slice(4, 8).toString('latin1') === 'ftyp' && ['M4A ', 'M4B '].includes(ascii4At8)) {
    return audioAttachment('m4a', base64, originalName);
  }

  throw unsupported('Formato no soportado. Adjunte una imagen (PNG, JPG, WEBP, GIF) o un audio (WAV, MP3, OGG, FLAC, M4A).');
}

function imageAttachment(mimeType, base64, fileName) {
  return {
    kind: 'image',
    mimeType,
    base64,
    dataUrl: `data:${mimeType};base64,${base64}`,
    fileName
  };
}

function audioAttachment(format, base64, fileName) {
  if (!AUDIO_FORMATS.includes(format)) {
    throw unsupported(`Formato de audio ${format} no soportado.`);
  }
  return {
    kind: 'audio',
    format,
    mimeType: `audio/${format}`,
    base64,
    fileName
  };
}

module.exports = { detectAttachment, MAX_ATTACHMENT_BYTES, AUDIO_FORMATS };

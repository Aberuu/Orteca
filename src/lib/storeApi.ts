import { StoreData } from '../data/portfolio';

export const ALLOWED_UPLOAD_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
] as const;

const MAX_CLIENT_UPLOAD_BYTES = 8 * 1024 * 1024;

async function parseErrorMessage(
  response: Response,
  fallback: string
): Promise<string> {
  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    return 'Server Express (/api) belum aktif di port ini. Hentikan proses Vite lama lalu jalankan ulang npm run dev.';
  }
  try {
    const data = (await response.json()) as { error?: string };
    if (data?.error) return data.error;
  } catch {
    // Ignore malformed JSON responses and fall back to default message.
  }
  return fallback;
}

export async function fetchStoreData(): Promise<StoreData> {
  const response = await fetch('/api/store', {
    credentials: 'same-origin',
  });
  const contentType = response.headers.get('content-type') || '';
  if (!response.ok || !contentType.includes('application/json')) {
    throw new Error(
      await parseErrorMessage(response, 'Gagal memuat data toko dari server.')
    );
  }
  return (await response.json()) as StoreData;
}

export async function checkAdminSession(): Promise<boolean> {
  const response = await fetch('/api/admin/session', {
    credentials: 'same-origin',
  });
  if (!response.ok) return false;
  const data = (await response.json()) as { authenticated?: boolean };
  return Boolean(data.authenticated);
}

export async function loginAdmin(password: string): Promise<void> {
  const response = await fetch('/api/admin/login', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password }),
  });
  const contentType = response.headers.get('content-type') || '';
  if (!response.ok || !contentType.includes('application/json')) {
    throw new Error(await parseErrorMessage(response, 'Login admin gagal.'));
  }
}

export async function logoutAdmin(): Promise<void> {
  await fetch('/api/admin/logout', {
    method: 'POST',
    credentials: 'same-origin',
  });
}

export async function saveStoreData(store: StoreData): Promise<StoreData> {
  const response = await fetch('/api/admin/store', {
    method: 'PUT',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(store),
  });
  if (!response.ok) {
    throw new Error(
      await parseErrorMessage(response, 'Gagal menyimpan perubahan ke server.')
    );
  }
  return (await response.json()) as StoreData;
}

export async function resetStoreData(): Promise<StoreData> {
  const response = await fetch('/api/admin/reset', {
    method: 'POST',
    credentials: 'same-origin',
  });
  if (!response.ok) {
    throw new Error(
      await parseErrorMessage(response, 'Gagal mereset data katalog.')
    );
  }
  return (await response.json()) as StoreData;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Gagal membaca file gambar.'));
      }
    };
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.readAsDataURL(file);
  });
}

export async function uploadImageFile(file: File): Promise<string> {
  if (
    !ALLOWED_UPLOAD_MIME_TYPES.includes(
      file.type as (typeof ALLOWED_UPLOAD_MIME_TYPES)[number]
    )
  ) {
    throw new Error('Format gambar harus JPG, PNG, atau WEBP.');
  }
  if (file.size === 0 || file.size > MAX_CLIENT_UPLOAD_BYTES) {
    throw new Error('Ukuran file maksimal 8 MB.');
  }

  const dataBase64 = await readFileAsDataUrl(file);
  const response = await fetch('/api/admin/upload', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      mimeType: file.type,
      dataBase64,
    }),
  });
  if (!response.ok) {
    throw new Error(
      await parseErrorMessage(response, 'Gagal mengunggah gambar ke server.')
    );
  }
  const payload = (await response.json()) as { url?: string };
  if (!payload.url) {
    throw new Error('Server tidak mengembalikan URL gambar.');
  }
  return payload.url;
}

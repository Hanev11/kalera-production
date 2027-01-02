/**
 * Client ringan server-side untuk Supabase Postgres (PostgREST) & Storage.
 * Mendukung format baru Secret Key (`sb_secret_...`) maupun legacy JWT `service_role` (`eyJ...`).
 * HANYA dijalankan di server (tidak pernah terekspos ke browser).
 */

function getSupabaseConfig() {
  const rawUrl = process.env.SUPABASE_URL?.trim() || "";
  let url = "";
  if (rawUrl) {
    try {
      // Ambil origin bersih (https://xxxx.supabase.co) agar tidak dobel /rest/v1
      url = new URL(rawUrl).origin;
    } catch {
      url = rawUrl.replace(/\/rest\/v1\/?$/i, "").replace(/\/+$/, "");
    }
  }
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || "";
  const bucket =
    process.env.SUPABASE_STORAGE_BUCKET?.trim() || "kalera-media";

  return { url, serviceKey, bucket };
}

/**
 * Membangun header autentikasi yang sesuai dengan tipe key Supabase:
 * - Secret key baru (`sb_secret_...`): hanya header `apikey` (bukan Bearer JWT).
 * - Legacy service_role JWT (`eyJ...`): header `apikey` dan `Authorization: Bearer`.
 */
function buildAuthHeaders(serviceKey: string): Record<string, string> {
  if (serviceKey.startsWith("sb_secret_")) {
    return { apikey: serviceKey };
  }
  return {
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`,
  };
}

export function isSupabaseConfigured(): boolean {
  const { url, serviceKey } = getSupabaseConfig();
  return Boolean(
    url &&
      (url.startsWith("https://") || url.startsWith("http://")) &&
      serviceKey
  );
}

export async function supabaseRest<T>(
  endpoint: string,
  options: RequestInit & { prefer?: string } = {}
): Promise<T> {
  const { url, serviceKey } = getSupabaseConfig();
  if (!url || !serviceKey) {
    throw new Error("Supabase belum dikonfigurasi.");
  }

  const { prefer, headers, ...restOptions } = options;

  const response = await fetch(`${url}/rest/v1/${endpoint}`, {
    ...restOptions,
    cache: "no-store",
    headers: {
      ...buildAuthHeaders(serviceKey),
      "Content-Type": "application/json",
      ...(prefer ? { Prefer: prefer } : {}),
      ...(headers ?? {}),
    },
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(
      `Supabase REST error (${response.status}): ${detail || response.statusText}`
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const text = await response.text();
  if (!text) {
    return undefined as T;
  }
  return JSON.parse(text) as T;
}

/**
 * Mengunggah file gambar ke Supabase Storage dan mengembalikan URL publik HTTPS.
 */
export async function uploadToSupabaseStorage(
  objectPath: string,
  buffer: Buffer,
  contentType: string
): Promise<string> {
  const { url, serviceKey, bucket } = getSupabaseConfig();
  if (!url || !serviceKey) {
    throw new Error("Supabase Storage belum dikonfigurasi.");
  }

  const cleanPath = objectPath.replace(/^\/+/, "");
  const uploadUrl = `${url}/storage/v1/object/${bucket}/${cleanPath}`;

  const response = await fetch(uploadUrl, {
    method: "POST",
    cache: "no-store",
    headers: {
      ...buildAuthHeaders(serviceKey),
      "Content-Type": contentType,
      "x-upsert": "true",
    },
    body: new Uint8Array(buffer),
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(
      `Gagal upload ke Supabase Storage (${response.status}): ${detail || response.statusText}`
    );
  }

  return `${url}/storage/v1/object/public/${bucket}/${cleanPath}`;
}

/**
 * Membuat Signed Upload URL untuk upload file besar (mis. video Hero > 4.5 MB)
 * langsung dari browser admin ke Supabase Storage tanpa melewati limit payload serverless Vercel.
 */
export async function createSupabaseSignedUploadUrl(
  objectPath: string
): Promise<{ signedUrl: string; publicUrl: string; token: string }> {
  const { url, serviceKey, bucket } = getSupabaseConfig();
  if (!url || !serviceKey) {
    throw new Error("Supabase Storage belum dikonfigurasi.");
  }

  const cleanPath = objectPath.replace(/^\/+/, "");
  const signEndpoint = `${url}/storage/v1/object/upload/sign/${bucket}/${cleanPath}`;

  const response = await fetch(signEndpoint, {
    method: "POST",
    cache: "no-store",
    headers: {
      ...buildAuthHeaders(serviceKey),
      "Content-Type": "application/json",
      "x-upsert": "true",
    },
    body: JSON.stringify({}),
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(
      `Gagal membuat Signed Upload URL (${response.status}): ${detail || response.statusText}`
    );
  }

  const data = (await response.json()) as {
    url?: string;
    token?: string;
  };

  if (!data.url) {
    throw new Error("Supabase tidak mengembalikan Signed Upload URL.");
  }

  // Supabase mengembalikan path relatif seperti "/object/upload/sign/..."
  const signedUrl = data.url.startsWith("http")
    ? data.url
    : `${url}/storage/v1${data.url.startsWith("/") ? data.url : `/${data.url}`}`;

  return {
    signedUrl,
    token: data.token || "",
    publicUrl: `${url}/storage/v1/object/public/${bucket}/${cleanPath}`,
  };
}

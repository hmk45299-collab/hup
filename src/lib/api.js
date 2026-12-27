// Lop goi API PocketBase — chay tren backend co webhook nap tien tu dong.
const BASE = String(window.__AEGIS_API_BASE__ || "https://hup.fly.dev/api").replace(/\/+$/, "");
const TOKEN_KEY = "aegis_token_v2";

export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || "";
  } catch {
    return "";
  }
}

export function setToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* ignore */
  }
}

export class ApiError extends Error {
  constructor(message, status, data) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }
}

function parseBody(text) {
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

function errorMessage(data, status) {
  if (data && typeof data === "object") {
    const msg = data.message || data.error;
    if (typeof msg === "string" && msg.length) {
      // Gom loi field neu co (hien thi de hieu cho nguoi dung)
      const fields = data.data && typeof data.data === "object" ? Object.values(data.data) : [];
      const detail = fields
        .map((f) => (f && typeof f.message === "string" ? f.message : ""))
        .filter(Boolean)
        .join(", ");
      if (status === 400 && /failed to create|validation/i.test(msg) && detail) {
        return `Dữ liệu chưa hợp lệ: ${detail}`;
      }
      return msg;
    }
  }
  if (status === 0) return "Không kết nối được máy chủ, kiểm tra mạng rồi thử lại.";
  return `Lỗi ${status}`;
}

async function request(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  if (options.body && !(options.body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
  }
  const token = getToken();
  if (token) headers.Authorization = token;

  let res;
  try {
    res = await fetch(BASE + path, { ...options, headers });
  } catch {
    throw new ApiError("Không kết nối được máy chủ, kiểm tra mạng rồi thử lại.", 0, null);
  }
  const data = parseBody(await res.text());
  if (!res.ok) {
    throw new ApiError(errorMessage(data, res.status), res.status, data);
  }
  return data;
}

function qs(params = {}) {
  const sp = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "") continue;
    sp.set(key, String(value));
  }
  const text = sp.toString();
  return text ? `?${text}` : "";
}

export const api = {
  list(collection, params = {}) {
    return request(`/collections/${collection}/records${qs(params)}`);
  },
  get(collection, id, params = {}) {
    return request(`/collections/${collection}/records/${id}${qs(params)}`);
  },
  create(collection, body) {
    return request(`/collections/${collection}/records`, {
      method: "POST",
      body: JSON.stringify(body),
    });
  },
  update(collection, id, body) {
    return request(`/collections/${collection}/records/${id}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    });
  },
  remove(collection, id) {
    return request(`/collections/${collection}/records/${id}`, { method: "DELETE" });
  },
  aegis(path, body = {}) {
    return request(`/aegis/${path}`, {
      method: "POST",
      body: JSON.stringify(body),
    });
  },
  authRefresh() {
    return request("/collections/users/auth-refresh", { method: "POST" });
  },
  authWithPassword(identity, password) {
    return request("/collections/users/auth-with-password", {
      method: "POST",
      body: JSON.stringify({ identity, password }),
    });
  },
};

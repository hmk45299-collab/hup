import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api, getToken, setToken } from "../lib/api";

const AuthCtx = createContext(null);

export function useAuth() {
  const ctx = useContext(AuthCtx);
  if (!ctx) throw new Error("AuthProvider chưa được bọc");
  return ctx;
}

export async function fetchProfile(userId) {
  const res = await api.list("profiles", {
    filter: `user="${userId}"`,
    perPage: 1,
    sort: "-created",
  });
  return res.items?.[0] || null;
}

async function ensureProfile(userId, name, referredBy = "") {
  const existing = await fetchProfile(userId).catch(() => null);
  if (existing) return existing;
  const code = String(userId).replace(/[^a-zA-Z0-9]/g, "").slice(-8).toUpperCase();
  try {
    await api.create("profiles", {
      user: userId,
      balance: 0,
      totalInvested: 0,
      totalWithdrawn: 0,
      displayName: name || "",
      inviteCode: code,
      referredBy: referredBy || "",
    });
  } catch {
    /* co the da ton tai do request song song */
  }
  return fetchProfile(userId).catch(() => null);
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    (async () => {
      if (!getToken()) {
        setLoading(false);
        return;
      }
      try {
        const res = await api.authRefresh();
        if (!alive) return;
        setToken(res.token);
        setUser(res.record);
        const profileData = await ensureProfile(res.record.id, res.record.name || res.record.email);
        if (alive) setProfile(profileData);
      } catch {
        setToken("");
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  const reloadProfile = useCallback(async () => {
    if (!user) return null;
    try {
      const data = await fetchProfile(user.id);
      setProfile(data);
      return data;
    } catch {
      return null;
    }
  }, [user]);

  const login = useCallback(async (identity, password) => {
    const res = await api.authWithPassword(identity, password);
    setToken(res.token);
    setUser(res.record);
    const data = await ensureProfile(res.record.id, res.record.name || identity);
    setProfile(data);
    return data;
  }, []);

  const register = useCallback(async (email, password, name, refCode = "") => {
    const ref = refCode.trim().toUpperCase();
    await api.create("users", {
      email,
      password,
      passwordConfirm: password,
      name,
      emailVisibility: true,
    });
    const res = await api.authWithPassword(email, password);
    setToken(res.token);
    setUser(res.record);
    const data = await ensureProfile(res.record.id, name || email, ref);
    setProfile(data);
    if (ref) {
      try {
        await api.create("referrals", {
          referrer: ref,
          member: res.record.id,
          memberName: name || email,
          level: 1,
        });
      } catch {
        /* ma gioi thieu khong ton tai thi bo qua */
      }
    }
    return data;
  }, []);

  const logout = useCallback(() => {
    setToken("");
    setUser(null);
    setProfile(null);
  }, []);

  const value = useMemo(
    () => ({ user, profile, loading, login, register, logout, reloadProfile, setProfile }),
    [user, profile, loading, login, register, logout, reloadProfile]
  );

  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}

#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
AEGIS DEFENSE - cau noi Telegram -> bank webhook.

Doc tin nhan bao co tien vao (vi du "BAO VUA DOP DUOC!") do bot ngan hang
gui ve Telegram, tach So tien + Noi dung CK, roi POST vao
/api/aegis/bank-webhook de he thong tu duyet lenh nap va cong so du.

Cai dat:
    pip install telethon

Bien moi truong:
    TG_API_ID            (bat buoc)  lay o https://my.telegram.org
    TG_API_HASH          (bat buoc)
    TG_SESSION           (tuy chon) StringSession, dung khi chay tren may khong login tay duoc
    TG_SESSION_FILE      (tuy chon) mac dinh: aegis_tg.session
    TG_PHONE             (tuy chon) sdt dang +84... de login lan dau
    TG_SOURCES           (tuy chon) loc theo chat nguoi gui, phan tach bang dau phay:
                                    "@tenbot,123456789". De trong = nghe tat ca
                                    tin nhan co dinh dang thong bao ngan hang.
    BANK_WEBHOOK_TOKEN   (bat buoc) dung secret da set tren Fly
    WEBHOOK_URL          (tuy chon) mac dinh: https://hup.fly.dev/api/aegis/bank-webhook
    DRY_RUN              (tuy chon) =1 thi chi in payload, khong POST

Chay:
    TG_API_ID=... TG_API_HASH=... TG_PHONE=+84... BANK_WEBHOOK_TOKEN=... python3 tg_bridge.py

Lan dau se hoi ma dang nhap Telegram (nhap tay, 1 lan). Sau do luu session
va tu chay lai khong can hoi gi.
"""

import asyncio
import hashlib
import json
import os
import re
import sys
import urllib.error
import urllib.parse
import urllib.request

try:
    from telethon import TelegramClient, events
    from telethon.sessions import StringSession
except ImportError:  # pragma: no cover
    print("[tg_bridge] Thieu thu vien telethon. Chay: pip install telethon")
    raise SystemExit(1)

API_ID = os.environ.get("TG_API_ID", "").strip()
API_HASH = os.environ.get("TG_API_HASH", "").strip()
SESSION_STR = os.environ.get("TG_SESSION", "").strip()
SESSION_FILE = os.environ.get("TG_SESSION_FILE", "aegis_tg.session").strip()
PHONE = os.environ.get("TG_PHONE", "").strip()
TOKEN = os.environ.get("BANK_WEBHOOK_TOKEN", "").strip()
WEBHOOK_URL = os.environ.get(
    "WEBHOOK_URL", "https://hup.fly.dev/api/aegis/bank-webhook"
).strip()
SOURCES = [
    s.strip().lower()
    for s in os.environ.get("TG_SOURCES", "").split(",")
    if s.strip()
]
DRY_RUN = os.environ.get("DRY_RUN", "").strip() in ("1", "true", "yes")

# --- Tach thong bao ---------------------------------------------------------

AMOUNT_RE = re.compile(r"S[ốo]\s*ti[ềê]n\s*:\s*([0-9][0-9\.,\s]*)")
CONTENT_RE = re.compile(r"N[ộo]i\s*dung\s*CK\s*:\s*(.+)")
GD_RE = re.compile(r"GD\s*#\s*(\d+)")
TIME_RE = re.compile(r"(\d{1,2}):(\d{2}):(\d{2})\s+(\d{1,2})-(\d{1,2})")
SIGNATURE_RE = re.compile(r"B[ÁA]O\s*V[ỪU]A\s*[ĐD][ỚO]P\s*[ĐD][ƯU][ỢO]C", re.IGNORECASE)


def _digits(s):
    d = re.sub(r"[^0-9]", "", s or "")
    return int(d) if d else 0


def _clean_content(line):
    s = (line or "").strip()
    # bo khoang trang / emoji o cuoi dong
    s = re.sub(r"[\s\u200d\ufe0f]+$", "", s)
    return s.strip()


def parse_notice(text):
    """Tra ve dict {amount, content, ref} hoac None neu khong phai thong bao."""
    if not text:
        return None
    text = text.replace("\r", "")
    m_amount = AMOUNT_RE.search(text)
    m_content = CONTENT_RE.search(text)
    if not m_amount or not m_content:
        return None

    amount = _digits(m_amount.group(1))
    # bat truong hop "Số tiền: 100,000 🪙" (stop o emoji)
    content = _clean_content(m_content.group(1).split("\n")[0])
    if amount <= 0 or not content:
        return None

    m_gd = GD_RE.search(text)
    gd = m_gd.group(1) if m_gd else ""
    m_time = TIME_RE.search(text)
    stamp = ""
    if m_time:
        hh, mm, ss, dd, mo = m_time.groups()
        stamp = "%02d%02d-%02d%02d%02d" % (
            int(dd), int(mo), int(hh), int(mm), int(ss)
        )

    if gd:
        ref = "TG-%s-%s" % (gd, stamp) if stamp else "TG-%s" % gd
    else:
        ref = "TG-" + hashlib.sha1(
            ("%d|%s" % (amount, content)).encode("utf-8")
        ).hexdigest()[:16]
    ref = re.sub(r"[^A-Za-z0-9\-]", "", ref)[:120]

    return {"amount": amount, "content": content, "ref": ref}


# --- Gui webhook ------------------------------------------------------------

def webhook_url():
    # Webhook đọc token từ query ?token=... (và cả header X-Api-Key).
    if "token=" in WEBHOOK_URL:
        return WEBHOOK_URL
    sep = "&" if "?" in WEBHOOK_URL else "?"
    return WEBHOOK_URL + sep + "token=" + urllib.parse.quote(TOKEN, safe="")


def post_webhook(payload, tries=3):
    body = json.dumps(payload).encode("utf-8")
    last_err = None
    for i in range(tries):
        try:
            req = urllib.request.Request(
                webhook_url(),
                data=body,
                method="POST",
                headers={
                    "Content-Type": "application/json",
                    "X-Api-Key": TOKEN,
                },
            )
            with urllib.request.urlopen(req, timeout=20) as resp:
                raw = resp.read().decode("utf-8", "replace")
                return resp.status, raw
        except urllib.error.HTTPError as e:
            raw = e.read().decode("utf-8", "replace")
            last_err = "%s %s" % (e.code, raw[:200])
            if e.code < 500:
                return e.code, raw
        except Exception as e:  # noqa: BLE001
            last_err = str(e)
        if i < tries - 1:
            import time

            time.sleep(1.5 * (i + 1))
    return 0, str(last_err)


def handle_text(text, source_label=""):
    parsed = parse_notice(text)
    if not parsed:
        return False
    print("[tg_bridge] %s | amount=%s ref=%s content=%r" % (
        source_label or "notice", parsed["amount"], parsed["ref"], parsed["content"]
    ), flush=True)
    if DRY_RUN:
        print("[tg_bridge] DRY_RUN payload:", json.dumps(parsed, ensure_ascii=False), flush=True)
        return True
    status, raw = post_webhook(parsed)
    try:
        data = json.loads(raw)
        outcome = data.get("outcome") or data
    except Exception:  # noqa: BLE001
        outcome = raw[:200]
    print("[tg_bridge] -> %s %s" % (status, outcome), flush=True)
    return True


# --- Telegram ---------------------------------------------------------------

def _source_match(event):
    if not SOURCES:
        return True
    chat = getattr(event, "chat", None)
    sender = getattr(event, "sender", None)
    cands = set()
    for obj in (chat, sender):
        if obj is None:
            continue
        for attr in ("username", "id"):
            v = getattr(obj, attr, None)
            if v is not None:
                cands.add(str(v).lower())
    try:
        cands.add(str(event.chat_id).lower())
        if getattr(event, "sender_id", None) is not None:
            cands.add(str(event.sender_id).lower())
    except Exception:  # noqa: BLE001
        pass
    return bool(cands & set(SOURCES))


async def do_login():
    """Dang nhap tay 1 lan (chay trong fly ssh console), luu session vao file."""
    tmp = SESSION_FILE + ".tmp"
    for f in (tmp, tmp + "-wal", tmp + "-shm"):
        try:
            os.remove(f)
        except OSError:
            pass
    client = TelegramClient(tmp, int(API_ID), API_HASH)
    await client.start(phone=lambda: PHONE or None)
    me = await client.get_me()
    print("[tg_bridge] LOGIN OK: %s" % (
        getattr(me, "username", None) or getattr(me, "id", None)
    ), flush=True)
    try:
        print("[tg_bridge] TG_SESSION=" + client.session.save(), flush=True)
    except Exception:  # noqa: BLE001
        pass
    await client.disconnect()
    os.replace(tmp, SESSION_FILE)
    for suf in ("-wal", "-shm"):
        if os.path.exists(tmp + suf):
            os.replace(tmp + suf, SESSION_FILE + suf)
    print("[tg_bridge] da luu session: %s" % SESSION_FILE, flush=True)


async def main():
    if not API_ID or not API_HASH:
        print("[tg_bridge] thieu TG_API_ID / TG_API_HASH")
        raise SystemExit(1)
    if not TOKEN:
        print("[tg_bridge] thieu BANK_WEBHOOK_TOKEN")
        raise SystemExit(1)

    if SESSION_STR:
        client = TelegramClient(StringSession(SESSION_STR), int(API_ID), API_HASH)
    elif os.path.exists(SESSION_FILE):
        client = TelegramClient(SESSION_FILE, int(API_ID), API_HASH)
    else:
        print("[tg_bridge] chua co session. Chay 1 lan: python3 /pb/tg_bridge.py --login")
        raise SystemExit(2)

    await client.start(phone=lambda: PHONE or None)
    me = await client.get_me()
    print("[tg_bridge] dang chay, tai khoan: %s" % (
        getattr(me, "username", None) or getattr(me, "id", None)
    ), flush=True)

    @client.on(events.NewMessage(incoming=True))
    async def on_msg(event):  # noqa: ANN001
        try:
            txt = event.raw_text or ""
            if not txt:
                return
            if not _source_match(event):
                return
            if not SIGNATURE_RE.search(txt) and "Nội dung CK" not in txt and "Noi dung CK" not in txt:
                return
            label = "chat=%s" % getattr(event, "chat_id", "?")
            await asyncio.to_thread(handle_text, txt, label)
        except Exception as e:  # noqa: BLE001
            print("[tg_bridge] loi xu ly tin nhan: %s" % e, flush=True)

    print("[tg_bridge] dang nghe tin nhan...", flush=True)
    await client.run_until_disconnected()


if __name__ == "__main__":
    if "--login" in sys.argv:
        asyncio.run(do_login())
    else:
        asyncio.run(main())

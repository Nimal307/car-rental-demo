from datetime import datetime, timedelta, timezone

import jwt

from app.core.config import get_settings
from tests.conftest import ADMIN_PASSWORD, login


def test_login_and_me(client, staff):
    res = login(client, "  ADMIN ")  # username is trimmed and case-insensitive
    assert res.status_code == 200, res.text
    body = res.json()
    assert body["user"]["role"] == "admin"
    assert "password_hash" not in body["user"]

    me = client.get("/api/admin/me", headers={"Authorization": f"Bearer {body['access_token']}"})
    assert me.status_code == 200
    assert "cars:write" in me.json()["permissions"]
    assert "users:manage" not in me.json()["permissions"]


def test_bad_logins_share_one_message(client, staff):
    wrong_pw = login(client, "admin", "nope-nope-nope")
    unknown = login(client, "ghost")
    assert wrong_pw.status_code == unknown.status_code == 401
    assert wrong_pw.json()["message"] == unknown.json()["message"]


def test_disabled_account_cannot_login_and_is_signed_out(client, staff, auth):
    payload = {"full_name": "User", "role": "user", "active": False}
    assert client.put(f"/api/admin/users/{staff['user']['id']}", json=payload, headers=auth["super_admin"]).status_code == 200
    assert login(client, "user").status_code == 401
    assert client.get("/api/admin/me", headers=auth["user"]).status_code == 401


def test_missing_invalid_and_expired_tokens(client, staff):
    assert client.get("/api/admin/me").status_code == 401
    assert client.get("/api/admin/me", headers={"Authorization": "Bearer garbage"}).status_code == 401

    expired = jwt.encode(
        {"sub": str(staff["admin"]["id"]), "exp": datetime.now(timezone.utc) - timedelta(minutes=1)},
        get_settings().jwt_secret,
        algorithm="HS256",
    )
    assert client.get("/api/admin/me", headers={"Authorization": f"Bearer {expired}"}).status_code == 401

    forged = jwt.encode(
        {"sub": str(staff["admin"]["id"]), "exp": datetime.now(timezone.utc) + timedelta(hours=1)},
        "some-other-secret-that-is-long-enough-for-hs256",
        algorithm="HS256",
    )
    assert client.get("/api/admin/me", headers={"Authorization": f"Bearer {forged}"}).status_code == 401


def test_change_password_invalidates_old_token(client, staff, auth):
    bad = client.post(
        "/api/admin/me/password",
        json={"current_password": "wrong", "new_password": "new-password-1"},
        headers=auth["user"],
    )
    assert bad.status_code == 422

    res = client.post(
        "/api/admin/me/password",
        json={"current_password": ADMIN_PASSWORD, "new_password": "new-password-1"},
        headers=auth["user"],
    )
    assert res.status_code == 200
    assert client.get("/api/admin/me", headers=auth["user"]).status_code == 401
    new_headers = {"Authorization": f"Bearer {res.json()['access_token']}"}
    assert client.get("/api/admin/me", headers=new_headers).status_code == 200
    assert login(client, "user", "new-password-1").status_code == 200

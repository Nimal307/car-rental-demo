import pytest

from app.core.exceptions import Conflict
from app.db import models
from app.schemas.admin import AdminUserUpdate
from app.services.admin_users_service import AdminUsersService

NEW_USER = {"username": "front.desk", "full_name": "Front Desk", "role": "user", "password": "welcome-123"}


def test_only_super_admin_manages_staff(client, auth):
    assert client.get("/api/admin/users", headers=auth["admin"]).status_code == 403
    assert client.post("/api/admin/users", json=NEW_USER, headers=auth["admin"]).status_code == 403
    assert client.get("/api/admin/users", headers=auth["super_admin"]).status_code == 200


def test_create_user_and_duplicate_username(client, auth):
    h = auth["super_admin"]
    res = client.post("/api/admin/users", json=NEW_USER, headers=h)
    assert res.status_code == 201, res.text
    assert "password_hash" not in res.json()
    assert client.post("/api/admin/users", json={**NEW_USER, "username": "FRONT.DESK"}, headers=h).status_code == 409
    assert client.post("/api/admin/users", json={**NEW_USER, "username": "x"}, headers=h).status_code == 422
    assert client.post("/api/admin/users", json={**NEW_USER, "password": "short"}, headers=h).status_code == 422


def test_cannot_demote_or_disable_yourself(client, staff, auth):
    me = staff["super_admin"]["id"]
    res = client.put(
        f"/api/admin/users/{me}", json={"full_name": "Dev", "role": "admin", "active": True}, headers=auth["super_admin"]
    )
    assert res.status_code == 422


def test_last_super_admin_is_protected(client, staff, auth, db):
    h = auth["super_admin"]
    second = client.post("/api/admin/users", json={**NEW_USER, "username": "dev2", "role": "super_admin"}, headers=h)
    demote = {"full_name": "Dev 2", "role": "admin", "active": True}
    # Two super admins exist, so demoting one of them is fine.
    assert client.put(f"/api/admin/users/{second.json()['id']}", json=demote, headers=h).status_code == 200

    # Now only one is left: the service refuses to demote it, whoever asks.
    service = AdminUsersService(db)
    someone_else = db.get(models.Admin, second.json()["id"])
    with pytest.raises(Conflict):
        service.update(staff["super_admin"]["id"], AdminUserUpdate(full_name="Dev", role="admin", active=True), someone_else)


def test_reset_password(client, staff, auth):
    h = auth["super_admin"]
    uid = staff["admin"]["id"]
    assert client.post(f"/api/admin/users/{uid}/reset-password", json={"new_password": "brand-new-1"}, headers=h).status_code == 200
    assert client.get("/api/admin/me", headers=auth["admin"]).status_code == 401  # old session ended
    assert client.post("/api/admin/login", json={"username": "admin", "password": "brand-new-1"}).status_code == 200

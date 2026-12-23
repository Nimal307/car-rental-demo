"""Command-line helpers for the admin portal.

Create the first super admin (the developer account):
    python -m app.cli create-superadmin --username dev --name "Developer"

It works on whichever database DATABASE_URL points at (your local Postgres, or Neon
for the live site) and runs the migrations first, so the tables always exist.

The password is asked for interactively and is never stored in plain text.
"""

import argparse
import getpass
import sys

from pydantic import ValidationError

from app.core.exceptions import AppError
from app.db.session import SessionLocal, engine
from app.db.setup import upgrade_to_head
from app.schemas.admin import AdminUserCreate
from app.services.admin_users_service import AdminUsersService


def create_superadmin(username: str, full_name: str) -> int:
    password = getpass.getpass("Password (min 8 characters): ")
    if password != getpass.getpass("Repeat password: "):
        print("Passwords do not match.", file=sys.stderr)
        return 1
    try:
        data = AdminUserCreate(username=username, full_name=full_name, role="super_admin", password=password)
        print(f"Database: {engine.url.render_as_string(hide_password=True)}")
        upgrade_to_head()
        with SessionLocal() as db:
            user = AdminUsersService(db).create(data)
    except ValidationError as exc:
        for err in exc.errors():
            print(f"{'.'.join(map(str, err['loc']))}: {err['msg']}", file=sys.stderr)
        return 1
    except AppError as exc:
        print(exc.message, file=sys.stderr)
        return 1
    print(f"Super admin '{user.username}' created. Sign in at /admin/login")
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(prog="python -m app.cli")
    sub = parser.add_subparsers(dest="command", required=True)
    create = sub.add_parser("create-superadmin", help="Create a super admin account")
    create.add_argument("--username", required=True)
    create.add_argument("--name", default="Developer", help="Full name shown in the portal")
    args = parser.parse_args()

    if args.command == "create-superadmin":
        return create_superadmin(args.username, args.name)
    return 1


if __name__ == "__main__":
    sys.exit(main())

from datetime import datetime, time
from flask import request
from flask_jwt_extended import get_jwt_identity

DAYS = ["saturday", "sunday", "monday", "tuesday", "wednesday", "thursday", "friday"]
PRIORITIES = ["low", "medium", "high"]


def get_data():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return None
    return data


def current_user_id():
    return int(get_jwt_identity())


def parse_datetime(value):
    if not isinstance(value, str) or not value.strip():
        raise ValueError
    result = datetime.fromisoformat(value.strip().replace("Z", "+00:00"))
    if result.tzinfo is not None:
        result = result.astimezone().replace(tzinfo=None)
    return result


def parse_time(value):
    if not isinstance(value, str) or not value.strip():
        raise ValueError
    result = time.fromisoformat(value.strip())
    return result.replace(second=0, microsecond=0, tzinfo=None)


def clean_text(value):
    if value is None:
        return None
    if not isinstance(value, str):
        raise ValueError
    return value.strip()


def parse_bool(value):
    if isinstance(value, bool):
        return value
    if isinstance(value, str) and value.lower() in ["true", "1", "yes"]:
        return True
    if isinstance(value, str) and value.lower() in ["false", "0", "no"]:
        return False
    raise ValueError

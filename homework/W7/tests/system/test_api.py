"""ST: Web API 系統測試，用 TestClient 打真正的 HTTP 路由 + SQLite 測試庫。共 8 個。"""
import os
import tempfile
import pytest
from fastapi.testclient import TestClient

tmp = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
tmp.close()
os.environ["DATABASE_PATH"] = tmp.name

from db import init_db  # noqa: E402
import app as appmod  # noqa: E402

init_db()
client = TestClient(appmod.app)

ROOM = {}
MEMBERS = {}
POLL = {}


def test_st01_health():
    r = client.get("/api/health")
    assert r.status_code == 200
    assert r.json()["status"] == "ok"


def test_st02_create_and_get_room():
    r = client.post("/api/rooms", json={"title": "週末台南兩天一夜"})
    assert r.status_code == 201
    ROOM.update(r.json())
    assert len(ROOM["id"]) == 8
    g = client.get(f"/api/rooms/{ROOM['id']}")
    assert g.status_code == 200
    assert g.json()["room"]["title"] == "週末台南兩天一夜"


def test_st03_add_members():
    for name in ["阿哲", "小葵", "阿明"]:
        r = client.post(f"/api/rooms/{ROOM['id']}/members", json={"name": name})
        assert r.status_code == 201
        MEMBERS[name] = r.json()
    r = client.get(f"/api/rooms/{ROOM['id']}/members")
    assert len(r.json()) == 3


def test_st04_poll_vote_and_result():
    r = client.post(f"/api/rooms/{ROOM['id']}/polls",
                    json={"title": "聚餐時間", "options": ["11/25 晚上", "11/26 中午"]})
    assert r.status_code == 201
    POLL.update(r.json())
    o1, o2 = POLL["options"][0]["id"], POLL["options"][1]["id"]
    # 兩人投 o1 YES，一人投 o2 YES => o1 勝
    client.post(f"/api/polls/{POLL['id']}/votes",
                json={"member_id": MEMBERS["阿哲"]["id"], "option_id": o1, "status": "YES"})
    client.post(f"/api/polls/{POLL['id']}/votes",
                json={"member_id": MEMBERS["小葵"]["id"], "option_id": o1, "status": "YES"})
    client.post(f"/api/polls/{POLL['id']}/votes",
                json={"member_id": MEMBERS["阿明"]["id"], "option_id": o2, "status": "YES"})
    res = client.get(f"/api/polls/{POLL['id']}/result").json()
    assert res["best"] == o1
    assert res["scores"][str(o1)]["score"] == 4


def test_st05_expense_equal_split_and_settle():
    ids = [m["id"] for m in MEMBERS.values()]
    r = client.post(f"/api/rooms/{ROOM['id']}/expenses", json={
        "title": "熱炒店晚餐", "amount_cents": 90000,
        "paid_by": MEMBERS["阿哲"]["id"], "participant_ids": ids})
    assert r.status_code == 201
    s = client.get(f"/api/rooms/{ROOM['id']}/settle").json()
    assert len(s["transfers"]) == 2
    total = sum(t["amount_cents"] for t in s["transfers"])
    assert total == 60000  # 兩人各欠 300


def test_st06_expense_custom_split():
    ids = list(MEMBERS.values())
    # 沒喝酒的人不分酒錢：小葵 0
    r = client.post(f"/api/rooms/{ROOM['id']}/expenses", json={
        "title": "酒錢", "amount_cents": 10000, "paid_by": ids[1]["id"],
        "splits": [{"member_id": ids[0]["id"], "owed_cents": 5000},
                   {"member_id": ids[1]["id"], "owed_cents": 5000},
                   {"member_id": ids[2]["id"], "owed_cents": 0}]})
    assert r.status_code == 201


def test_st07_validation_errors():
    assert client.post("/api/rooms", json={"title": "   "}).status_code == 400
    assert client.post(f"/api/rooms/{ROOM['id']}/members", json={"name": ""}).status_code == 400
    assert client.post(f"/api/rooms/{ROOM['id']}/polls",
                       json={"title": "t", "options": ["只有一個"]}).status_code == 400
    # 自訂分帳加總不合
    r = client.post(f"/api/rooms/{ROOM['id']}/expenses", json={
        "title": "錯帳", "amount_cents": 100,
        "paid_by": MEMBERS["阿哲"]["id"],
        "splits": [{"member_id": MEMBERS["阿哲"]["id"], "owed_cents": 60}]})
    assert r.status_code == 400


def test_st08_not_found():
    assert client.get("/api/rooms/nope1234").status_code == 404
    assert client.get("/api/polls/999999/result").status_code == 404

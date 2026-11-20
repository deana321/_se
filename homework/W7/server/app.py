"""FastAPI 主程式：同時提供 API 與靜態前端，方便 e2e 只起一個 server。"""
import os
from contextlib import asynccontextmanager
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

from db import connect, init_db, now_ts
from logic import (
    gen_slug,
    split_equal,
    validate_custom_splits,
    validate_member_name,
    validate_room_title,
    calc_balances,
    settle_debts,
    best_poll_option,
    poll_option_score,
)

@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    yield


app = FastAPI(title="W7 聚會分帳與行程投票", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

CLIENT_DIR = os.path.join(os.path.dirname(__file__), "..", "client")


# ---------- schemas ----------
class RoomIn(BaseModel):
    title: str
    currency: str = "TWD"


class MemberIn(BaseModel):
    name: str


class PollIn(BaseModel):
    title: str
    options: list[str]
    ptype: str = "DATE"


class VoteIn(BaseModel):
    member_id: int
    option_id: int
    status: str


class ExpenseIn(BaseModel):
    title: str
    amount_cents: int
    paid_by: int
    participant_ids: list[int] | None = None
    splits: list[dict] | None = None


# ---------- helpers ----------
def row_to_dict(r) -> dict:
    return dict(r) if r is not None else {}


# ---------- api ----------
@app.get("/api/health")
def health():
    return {"status": "ok", "service": "w7-fastapi"}


@app.post("/api/rooms", status_code=201)
def create_room(body: RoomIn):
    try:
        title = validate_room_title(body.title)
    except ValueError as e:
        raise HTTPException(400, str(e))
    rid = gen_slug()
    con = connect()
    try:
        con.execute(
            "INSERT INTO rooms(id,title,currency,created_at) VALUES(?,?,?,?)",
            (rid, title, body.currency or "TWD", now_ts()),
        )
        con.commit()
        return {"id": rid, "title": title, "currency": body.currency or "TWD"}
    finally:
        con.close()


@app.get("/api/rooms/{room_id}")
def get_room(room_id: str):
    con = connect()
    try:
        room = con.execute("SELECT * FROM rooms WHERE id=?", (room_id,)).fetchone()
        if not room:
            raise HTTPException(404, "room not found")
        members = [row_to_dict(r) for r in con.execute("SELECT * FROM members WHERE room_id=? ORDER BY id", (room_id,))]
        polls = [row_to_dict(r) for r in con.execute("SELECT * FROM polls WHERE room_id=? ORDER BY id", (room_id,))]
        for p in polls:
            p["options"] = [row_to_dict(r) for r in con.execute("SELECT * FROM poll_options WHERE poll_id=? ORDER BY id", (p["id"],))]
        expenses = [row_to_dict(r) for r in con.execute("SELECT * FROM expenses WHERE room_id=? ORDER BY id", (room_id,))]
        return {"room": row_to_dict(room), "members": members, "polls": polls, "expenses": expenses}
    finally:
        con.close()


@app.post("/api/rooms/{room_id}/members", status_code=201)
def add_member(room_id: str, body: MemberIn):
    try:
        name = validate_member_name(body.name)
    except ValueError as e:
        raise HTTPException(400, str(e))
    con = connect()
    try:
        if not con.execute("SELECT 1 FROM rooms WHERE id=?", (room_id,)).fetchone():
            raise HTTPException(404, "room not found")
        cur = con.execute("INSERT INTO members(room_id,name) VALUES(?,?)", (room_id, name))
        con.commit()
        return {"id": cur.lastrowid, "room_id": room_id, "name": name}
    finally:
        con.close()


@app.get("/api/rooms/{room_id}/members")
def list_members(room_id: str):
    con = connect()
    try:
        if not con.execute("SELECT 1 FROM rooms WHERE id=?", (room_id,)).fetchone():
            raise HTTPException(404, "room not found")
        return [row_to_dict(r) for r in con.execute("SELECT * FROM members WHERE room_id=? ORDER BY id", (room_id,))]
    finally:
        con.close()


@app.post("/api/rooms/{room_id}/polls", status_code=201)
def create_poll(room_id: str, body: PollIn):
    labels = [s.strip() for s in (body.options or []) if s.strip()]
    if not body.title.strip():
        raise HTTPException(400, "poll title required")
    if len(labels) < 2:
        raise HTTPException(400, "need at least 2 options")
    if len(labels) > 10:
        raise HTTPException(400, "too many options")
    con = connect()
    try:
        if not con.execute("SELECT 1 FROM rooms WHERE id=?", (room_id,)).fetchone():
            raise HTTPException(404, "room not found")
        cur = con.execute("INSERT INTO polls(room_id,title,ptype) VALUES(?,?,?)", (room_id, body.title.strip(), body.ptype))
        pid = cur.lastrowid
        opts = []
        for lb in labels:
            c = con.execute("INSERT INTO poll_options(poll_id,label) VALUES(?,?)", (pid, lb))
            opts.append({"id": c.lastrowid, "label": lb})
        con.commit()
        return {"id": pid, "title": body.title.strip(), "options": opts}
    finally:
        con.close()


@app.post("/api/polls/{poll_id}/votes")
def vote(poll_id: int, body: VoteIn):
    if body.status not in ("YES", "MAYBE", "NO"):
        raise HTTPException(422, "status must be YES/MAYBE/NO")
    con = connect()
    try:
        poll = con.execute("SELECT * FROM polls WHERE id=?", (poll_id,)).fetchone()
        if not poll:
            raise HTTPException(404, "poll not found")
        opt = con.execute("SELECT * FROM poll_options WHERE id=? AND poll_id=?", (body.option_id, poll_id)).fetchone()
        if not opt:
            raise HTTPException(404, "option not found")
        mem = con.execute("SELECT * FROM members WHERE id=? AND room_id=?", (body.member_id, poll["room_id"])).fetchone()
        if not mem:
            raise HTTPException(404, "member not in room")
        con.execute(
            "INSERT INTO votes(option_id,member_id,status) VALUES(?,?,?) "
            "ON CONFLICT(option_id,member_id) DO UPDATE SET status=excluded.status",
            (body.option_id, body.member_id, body.status),
        )
        con.commit()
        return {"ok": True}
    finally:
        con.close()


@app.get("/api/polls/{poll_id}/result")
def poll_result(poll_id: int):
    con = connect()
    try:
        poll = con.execute("SELECT * FROM polls WHERE id=?", (poll_id,)).fetchone()
        if not poll:
            raise HTTPException(404, "poll not found")
        options = [row_to_dict(r) for r in con.execute("SELECT * FROM poll_options WHERE poll_id=? ORDER BY id", (poll_id,))]
        votes = [row_to_dict(r) for r in con.execute(
            "SELECT v.* FROM votes v JOIN poll_options o ON o.id=v.option_id WHERE o.poll_id=?", (poll_id,))]
        scores = {}
        for o in options:
            vs = [v for v in votes if v["option_id"] == o["id"]]
            yes = sum(1 for v in vs if v["status"] == "YES")
            maybe = sum(1 for v in vs if v["status"] == "MAYBE")
            no = sum(1 for v in vs if v["status"] == "NO")
            scores[str(o["id"])] = {"yes": yes, "maybe": maybe, "no": no, "score": poll_option_score(yes, maybe)}
        best = best_poll_option([{"id": str(o["id"])} for o in options],
                                [{"option_id": str(v["option_id"]), "status": v["status"]} for v in votes])
        return {"scores": scores, "best": int(best) if best is not None else None}
    finally:
        con.close()


@app.post("/api/rooms/{room_id}/expenses", status_code=201)
def add_expense(room_id: str, body: ExpenseIn):
    if not body.title.strip():
        raise HTTPException(400, "expense title required")
    if body.amount_cents <= 0:
        raise HTTPException(400, "amount must be positive")
    con = connect()
    try:
        if not con.execute("SELECT 1 FROM rooms WHERE id=?", (room_id,)).fetchone():
            raise HTTPException(404, "room not found")
        payer = con.execute("SELECT * FROM members WHERE id=? AND room_id=?", (body.paid_by, room_id)).fetchone()
        if not payer:
            raise HTTPException(404, "payer not in room")
        if body.splits is not None:
            try:
                validate_custom_splits(body.amount_cents, body.splits)
            except ValueError as e:
                raise HTTPException(400, str(e))
            # 確認成員都在房間內
            for s in body.splits:
                m = con.execute("SELECT 1 FROM members WHERE id=? AND room_id=?", (s["member_id"], room_id)).fetchone()
                if not m:
                    raise HTTPException(404, f"member {s['member_id']} not in room")
            final = {s["member_id"]: s["owed_cents"] for s in body.splits}
        elif body.participant_ids:
            room_member_ids = {r["id"] for r in con.execute("SELECT id FROM members WHERE room_id=?", (room_id,))}
            if not set(body.participant_ids) <= room_member_ids:
                raise HTTPException(404, "participant not in room")
            try:
                final = split_equal(body.amount_cents, body.participant_ids)
            except ValueError as e:
                raise HTTPException(400, str(e))
        else:
            raise HTTPException(400, "provide participant_ids or splits")
        cur = con.execute(
            "INSERT INTO expenses(room_id,title,amount_cents,paid_by) VALUES(?,?,?,?)",
            (room_id, body.title.strip(), body.amount_cents, body.paid_by),
        )
        eid = cur.lastrowid
        for mid, owed in final.items():
            con.execute("INSERT INTO expense_splits(expense_id,member_id,owed_cents) VALUES(?,?,?)", (eid, mid, owed))
        con.commit()
        return {"id": eid, "splits": [{"member_id": k, "owed_cents": v} for k, v in final.items()]}
    finally:
        con.close()


@app.get("/api/rooms/{room_id}/settle")
def settle(room_id: str):
    con = connect()
    try:
        if not con.execute("SELECT 1 FROM rooms WHERE id=?", (room_id,)).fetchone():
            raise HTTPException(404, "room not found")
        members = [row_to_dict(r) for r in con.execute("SELECT * FROM members WHERE room_id=?", (room_id,))]
        exps = [row_to_dict(r) for r in con.execute("SELECT * FROM expenses WHERE room_id=?", (room_id,))]
        paid: dict[int, int] = {m["id"]: 0 for m in members}
        owed: dict[int, int] = {m["id"]: 0 for m in members}
        for e in exps:
            paid[e["paid_by"]] = paid.get(e["paid_by"], 0) + e["amount_cents"]
            for s in con.execute("SELECT * FROM expense_splits WHERE expense_id=?", (e["id"],)):
                owed[s["member_id"]] = owed.get(s["member_id"], 0) + s["owed_cents"]
        balances = calc_balances(paid, owed)
        transfers = settle_debts(balances)
        names = {m["id"]: m["name"] for m in members}
        pretty = [
            {"from": names.get(t["from"], str(t["from"])), "to": names.get(t["to"], str(t["to"])),
             "amount_cents": t["amount_cents"]}
            for t in transfers
        ]
        return {"balances": balances, "transfers": transfers, "text": pretty}
    finally:
        con.close()


if os.path.isdir(CLIENT_DIR):
    app.mount("/", StaticFiles(directory=CLIENT_DIR, html=True), name="client")
else:
    @app.get("/")
    def _root():
        return {"ok": True}

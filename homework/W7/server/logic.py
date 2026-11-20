"""純邏輯函式：給單元測試用，不碰網路與 DB。"""
import secrets
import string

ALPHABET = string.ascii_lowercase + string.digits


def gen_slug(n: int = 8) -> str:
    return "".join(secrets.choice(ALPHABET) for _ in range(n))


def split_equal(amount_cents: int, member_ids: list[int]) -> dict[int, int]:
    """均分：餘數 1~n-1 元全部給第一個人，保證總和守恆。"""
    if amount_cents <= 0:
        raise ValueError("amount must be positive")
    if not member_ids:
        raise ValueError("need at least one participant")
    if len(set(member_ids)) != len(member_ids):
        raise ValueError("duplicate member")
    n = len(member_ids)
    base = amount_cents // n
    remainder = amount_cents - base * n
    out: dict[int, int] = {}
    for i, mid in enumerate(member_ids):
        out[mid] = base + (remainder if i == 0 else 0)
    return out


def validate_custom_splits(amount_cents: int, splits: list[dict]) -> None:
    if amount_cents <= 0:
        raise ValueError("amount must be positive")
    if not splits:
        raise ValueError("need at least one split")
    total = 0
    seen = set()
    for s in splits:
        mid = s["member_id"]
        owed = s["owed_cents"]
        if mid in seen:
            raise ValueError("duplicate member in splits")
        seen.add(mid)
        if owed < 0:
            raise ValueError("owed must be >= 0")
        total += owed
    if total != amount_cents:
        raise ValueError(f"splits sum {total} != amount {amount_cents}")


def calc_balances(paid: dict[int, int], owed: dict[int, int]) -> dict[int, int]:
    """net = 總墊付 - 總應付。正數=應收，負數=應付。單位 cents。"""
    members = set(paid) | set(owed)
    return {m: paid.get(m, 0) - owed.get(m, 0) for m in members}


def settle_debts(balances: dict[int, int]) -> list[dict]:
    """債務簡化：貪心配對「欠最多」與「收最多」，產出最少轉帳清單。"""
    creditors = sorted(
        ((m, b) for m, b in balances.items() if b > 0),
        key=lambda x: -x[1],
    )
    debtors = sorted(
        ((m, b) for m, b in balances.items() if b < 0),
        key=lambda x: x[1],
    )
    ci, di = 0, 0
    creditors = [list(x) for x in creditors]
    debtors = [list(x) for x in debtors]
    transfers: list[dict] = []
    while ci < len(creditors) and di < len(debtors):
        cm, cb = creditors[ci]
        dm, db = debtors[di]  # db 為負數
        amt = min(cb, -db)
        if amt <= 0:
            break
        transfers.append({"from": dm, "to": cm, "amount_cents": amt})
        creditors[ci][1] -= amt
        debtors[di][1] += amt
        if creditors[ci][1] == 0:
            ci += 1
        if debtors[di][1] == 0:
            di += 1
    return transfers


def poll_option_score(yes: int, maybe: int) -> int:
    return yes * 2 + maybe


def best_poll_option(options: list[dict], votes: list[dict]) -> str | None:
    """options: [{id}], votes: [{option_id, status}]. 回傳最高分 option id，同分取第一個。"""
    if not options:
        return None
    tally: dict[str, dict] = {o["id"]: {"YES": 0, "MAYBE": 0, "NO": 0} for o in options}
    for v in votes:
        if v["option_id"] in tally and v["status"] in ("YES", "MAYBE", "NO"):
            tally[v["option_id"]][v["status"]] += 1
    best_id = None
    best_score = -1
    for o in options:
        t = tally[o["id"]]
        s = poll_option_score(t["YES"], t["MAYBE"])
        if s > best_score:
            best_score = s
            best_id = o["id"]
    return best_id


def validate_room_title(title: str) -> str:
    t = (title or "").strip()
    if not t:
        raise ValueError("title required")
    if len(t) > 100:
        raise ValueError("title too long")
    return t


def validate_member_name(name: str) -> str:
    n = (name or "").strip()
    if not n:
        raise ValueError("name required")
    if len(n) > 50:
        raise ValueError("name too long")
    return n

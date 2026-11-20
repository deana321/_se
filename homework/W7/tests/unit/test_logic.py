"""UT: 只測 server/logic.py 純函式，不啟 server、不碰 DB。共 10 個。"""
import pytest
from logic import (
    split_equal, validate_custom_splits, calc_balances, settle_debts,
    poll_option_score, best_poll_option, validate_room_title, validate_member_name,
)


def test_ut01_split_equal_basic():
    assert split_equal(900, [1, 2, 3]) == {1: 300, 2: 300, 3: 300}


def test_ut02_split_equal_remainder_to_first():
    # 100 元 3 人分：34/33/33，總和守恆
    r = split_equal(10000, [1, 2, 3])
    assert r == {1: 3334, 2: 3333, 3: 3333}
    assert sum(r.values()) == 10000


def test_ut03_split_equal_invalid():
    with pytest.raises(ValueError):
        split_equal(0, [1, 2])
    with pytest.raises(ValueError):
        split_equal(100, [])
    with pytest.raises(ValueError):
        split_equal(100, [1, 1])


def test_ut04_custom_splits_sum_must_match():
    validate_custom_splits(100, [{"member_id": 1, "owed_cents": 60}, {"member_id": 2, "owed_cents": 40}])
    with pytest.raises(ValueError):
        validate_custom_splits(100, [{"member_id": 1, "owed_cents": 60}])


def test_ut05_classic_debt_chain_collapses():
    # A 墊 100，B、C 各欠：balances A=+100? 這裡直接測鏈：A欠B100、B欠C100 => A->C 100
    balances = {1: -10000, 2: 0, 3: 10000}
    t = settle_debts(balances)
    assert t == [{"from": 1, "to": 3, "amount_cents": 10000}]


def test_ut06_settle_minimizes_transfers():
    # A墊300三人均分 => B->A 100, C->A 100
    paid = {1: 30000, 2: 0, 3: 0}
    owed = {1: 10000, 2: 10000, 3: 10000}
    b = calc_balances(paid, owed)
    assert b == {1: 20000, 2: -10000, 3: -10000}
    t = settle_debts(b)
    assert len(t) == 2
    assert sum(x["amount_cents"] for x in t) == 20000


def test_ut07_settle_empty_or_balanced():
    assert settle_debts({}) == []
    assert settle_debts({1: 0, 2: 0}) == []


def test_ut08_poll_scoring_and_best():
    assert poll_option_score(2, 1) == 5
    options = [{"id": "a"}, {"id": "b"}]
    votes = [
        {"option_id": "a", "status": "YES"},
        {"option_id": "a", "status": "MAYBE"},
        {"option_id": "b", "status": "YES"},
        {"option_id": "b", "status": "YES"},
    ]
    assert best_poll_option(options, votes) == "b"


def test_ut09_poll_best_empty_or_tie_first_wins():
    assert best_poll_option([], []) is None
    options = [{"id": "a"}, {"id": "b"}]
    assert best_poll_option(options, []) == "a"


def test_ut10_title_name_validation():
    assert validate_room_title("  台南行  ") == "台南行"
    with pytest.raises(ValueError):
        validate_room_title("   ")
    assert validate_member_name(" 阿哲 ") == "阿哲"
    with pytest.raises(ValueError):
        validate_member_name("")

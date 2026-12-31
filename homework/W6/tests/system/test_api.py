"""Integration checks through the public Nginx port on a demo installation."""
import os
from datetime import date, timedelta
from uuid import uuid4

import httpx
import pytest


@pytest.fixture
def api():
    with httpx.Client(base_url=os.getenv('BASE_URL', 'http://localhost'), timeout=10) as client:
        yield client


def test_slots_are_unique_and_atomic(api):
    data = api.get('/api/wardrobe').raise_for_status().json()
    a, b = [g for g in data['items'] if g['category'] == 'top'][:2]
    name = uuid4().hex
    for ids in ([a['id'], b['id']], [a['id'], -1], [a['id'], a['id']], []):
        assert api.post('/api/looks', json={'name': name, 'items': ids}).status_code == 400
    assert all(look['name'] != name for look in api.get('/api/wardrobe').json()['looks'])


def test_only_confirmed_wears_count(api):
    data = api.get('/api/wardrobe').raise_for_status().json()
    used = {p['day'] for p in data['calendar']}
    day = next(str(date(2001, 1, 1) + timedelta(days=n)) for n in range(365) if str(date(2001, 1, 1) + timedelta(days=n)) not in used)
    url = f'/api/calendar/{day}'
    item = data['items'][0]['id']
    before = api.get('/py/stats').raise_for_status().json()
    look = api.post('/api/looks', json={'name': uuid4().hex, 'items': [item]}).raise_for_status().json()['id']
    plan = {'look_id': look, 'worn': False}
    try:
        api.put(url, json=plan).raise_for_status()
        assert api.get('/py/stats').json() == before
        assert api.delete(f'/api/looks/{look}').status_code == 409
        plan['worn'] = True
        assert api.put('/api/calendar/9999-12-31', json=plan).status_code == 400
        for _ in range(2):
            api.put(url, json=plan).raise_for_status()
        after = api.get('/py/stats').json()
        assert after['days'] == before['days'] + 1
        assert item not in after['unworn']
        assert sum(n for _, n in after['colors']) == sum(n for _, n in before['colors']) + 1
        api.put(url, json={**plan, 'worn': False}).raise_for_status()
        assert api.get('/py/stats').json() == before
    finally:
        for p in api.get('/api/wardrobe').json()['calendar']:
            if p['look_id'] == look:
                api.delete('/api/calendar/' + p['day']).raise_for_status()
        api.delete(f'/api/looks/{look}').raise_for_status()

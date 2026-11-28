"""Game rule modules. Each one exposes:

    GAME                                  its id (the folder name under web/games/)
    new_round(ctx, player, size, body)    the round: {round_id, …}; body is the request
    vote(ctx, player, round_id, body)     an answer on a site: outcome and points (games/common.py)
    finish(ctx, player, round_id, body)   the round summary (idempotent)
    undo(ctx, player, round_id, body)     optional, developer access only: take an answer back
    ACTIONS = {name: fn}                  optional: more things a player does in a round (same signature)
    state(ctx, player, query)             optional: what the start screen shows before a round

and the API routes /api/games/<id>/rounds, /rounds/<round>/<action> and /state to it. Players,
points, streaks, badges, leaderboards and imagery are shared (server/progress.py, server/app.py), and
so is answering a site (games/common.py), so a new game only writes its own rules. Register it here
and add it to web/games/registry.json.
"""
from . import mission, sort, swipe

GAMES = {swipe.GAME: swipe, mission.GAME: mission, sort.GAME: sort}

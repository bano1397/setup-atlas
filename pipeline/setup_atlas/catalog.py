"""Placeable and sentinel utility. Agent for every ability was confirmed from the data
(supplement casts joined to meta/rosters.csv); only the category is assigned by hand."""
from dataclasses import dataclass


@dataclass(frozen=True)
class Ability:
    id: str
    agent: str
    name: str
    kind: str  # trap | wall | camera | deployable


_ROWS = [
    ("trapwire", "Cypher", "Trapwire", "trap"),
    ("cyber-cage", "Cypher", "Cyber Cage", "deployable"),
    ("spycam", "Cypher", "Spycam", "camera"),
    ("alarmbot", "Killjoy", "Alarmbot", "trap"),
    ("nanoswarm", "Killjoy", "Nanoswarm", "trap"),
    ("turret", "Killjoy", "Turret", "camera"),
    ("razorvine", "Vyse", "Razorvine", "trap"),
    ("shear", "Vyse", "Shear", "wall"),
    ("arc-rose", "Vyse", "Arc Rose", "deployable"),
    ("trademark", "Chamber", "Trademark", "trap"),
    ("rendezvous", "Chamber", "Rendezvous", "deployable"),
    ("sonic-sensor", "Deadlock", "Sonic Sensor", "trap"),
    ("barrier-mesh", "Deadlock", "Barrier Mesh", "wall"),
    ("chokehold", "Veto", "Chokehold", "trap"),
    ("interceptor", "Veto", "Interceptor", "deployable"),
    ("barrier-orb", "Sage", "Barrier Orb", "wall"),
]

PLACEABLE: dict[str, Ability] = {r[0]: Ability(*r) for r in _ROWS}

"""Gemeinsame Einstellungen für alle Browser-Tests.

Kein fest eingetragener Pfad: Alles wird relativ zu diesem Ordner berechnet.
Die Adresse des lokalen Servers kommt aus der Umgebungsvariablen BASE_URL
(setzt `npm test` automatisch), sonst http://localhost:8765/.
Bildschirmfotos landen in tests/_out/ (wird nicht ins Repository übernommen).
"""
import os
from pathlib import Path

TESTS = Path(__file__).resolve().parent
ROOT = TESTS.parent
PUBLIC = ROOT / 'public'
BASE = os.environ.get('BASE_URL', 'http://localhost:8765/')
if not BASE.endswith('/'):
    BASE += '/'
OUT = TESTS / '_out'
OUT.mkdir(exist_ok=True)


def out(name):
    """Pfad für ein Bildschirmfoto in tests/_out/."""
    return str(OUT / name)

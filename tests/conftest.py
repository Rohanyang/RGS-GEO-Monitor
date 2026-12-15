from pathlib import Path
import sys

# Ensure imports work consistently under pytest's import modes in CI.
ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

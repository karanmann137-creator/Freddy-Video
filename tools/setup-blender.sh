#!/usr/bin/env bash
# Installs Blender as a Python module (about 430 MB from PyPI). No desktop app, GPU or account needed. Once per workspace.
set -euo pipefail
python3 -c "import bpy" 2>/dev/null || pip install --break-system-packages -q "bpy>=5.0" 2>&1 | grep -v WARNING || true
python3 -c "import bpy; print('Blender', bpy.app.version_string, 'ready')"

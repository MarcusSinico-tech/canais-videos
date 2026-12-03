"""Checa a agenda mestra antes de agendar: números em sequência, sem tema/ID repetido, um vídeo por dia em cada rede."""
import json, sys
from collections import Counter
a = json.load(open(sys.argv[1]))
erros = []
ns = [x["n"] for x in a]
falta = sorted(set(range(min(ns), max(ns) + 1)) - set(ns))
if falta: erros.append(f"números faltando: {falta}")
for campo in ("n", "tema", "yt"):
    rep = [k for k, c in Counter(x[campo] for x in a).items() if c > 1]
    if rep: erros.append(f"{campo} repetido: {rep}")
for rede in ("tiktok",):
    rep = [k for k, c in Counter(x[rede] for x in a).items() if c > 1]
    if rep: erros.append(f"dois vídeos no mesmo dia no {rede}: {rep}")
print("\n".join(erros) or "agenda ok"); sys.exit(1 if erros else 0)

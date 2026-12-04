# Exemple volontairement énergivore (Python)
import requests, re
def rapport(lignes, df, conn):
    texte = ""
    vus = []
    for l in lignes:
        texte += f"{l}\n"                                     # ATTENDU GEN-STR-CONCAT-BOUCLE
        requests.get("https://api.exemple/" + l)              # ATTENDU GEN-HTTP-BOUCLE
        conn.execute("INSERT INTO t VALUES (?)", (l,))        # ATTENDU GEN-BDD-BOUCLE
        if l in vus:                                          # ATTENDU PY-LISTE-APPARTENANCE
            continue
        vus.append(l)                                         # ATTENDU PY-APPEND-BOUCLE
    for i in range(len(lignes)):                              # ATTENDU PY-RANGE-LEN
        pass
    for _, row in df.iterrows():                              # ATTENDU PY-PANDAS-ITER
        pass
    return texte

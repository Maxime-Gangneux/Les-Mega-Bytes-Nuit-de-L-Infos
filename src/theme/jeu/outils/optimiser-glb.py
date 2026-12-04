"""
Allège les GLB exportés de Blender, sans dépendance npm (Python 3 + Pillow).

Utilisation (depuis la racine du dépôt) :
    python3 src/theme/jeu/outils/optimiser-glb.py public/theme/jeu/assets/models/casino/props.glb [...]

Ce que fait le script (le fichier est réécrit sur place, uniquement s'il devient plus léger) :
  - normales float32 → int8 normalisé (KHR_mesh_quantization, lu nativement par three.js) ;
  - UV float32 → uint16 normalisé quand elles restent dans [0, 1] ;
  - supprime les attributs que three.js n'utilise pas (COLOR_1…, TEXCOORD_2+) ;
  - textures PNG/JPEG → WebP (EXT_texture_webp), sans perte pour les petites images ;
  - textures plus grandes que TAILLE_MAX (ou que TAILLES_PAR_NOM) redimensionnées.

Les positions restent en float32 : on ne touche ni aux nœuds, ni à leurs noms, ni aux transformations.
Les fichiers déjà compressés meshopt (EXT_meshopt_compression) sont ignorés.
"""

import io
import json
import math
import struct
import sys
from array import array

from PIL import Image

TAILLE_MAX = 1024
# Textures à réduire davantage (nom de l'image glTF → côté max en pixels)
TAILLES_PAR_NOM = {"Carpet_Normal": 512}
QUALITE_WEBP = 88
# En dessous de ce nombre de pixels, WebP sans perte (palettes, petites textures)
PIXELS_SANS_PERTE = 256 * 256

COMPOSANTS = {5120: ("b", 1), 5121: ("B", 1), 5122: ("h", 2), 5123: ("H", 2), 5125: ("I", 4), 5126: ("f", 4)}
NB = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4, "MAT2": 4, "MAT3": 9, "MAT4": 16}
ATTRIBUTS_INUTILES = ("COLOR_1", "COLOR_2", "TEXCOORD_2", "TEXCOORD_3")


def lire_glb(chemin):
    b = open(chemin, "rb").read()
    magie, _version, _total = struct.unpack("<III", b[:12])
    assert magie == 0x46546C67, "pas un GLB"
    pos, gltf, binaire = 12, None, b""
    while pos < len(b):
        longueur, type_ = struct.unpack("<II", b[pos : pos + 8])
        donnees = b[pos + 8 : pos + 8 + longueur]
        if type_ == 0x4E4F534A:
            gltf = json.loads(donnees)
        elif type_ == 0x004E4942:
            binaire = donnees
        pos += 8 + longueur
    return gltf, binaire, len(b)


def ecrire_glb(chemin, gltf, binaire):
    js = json.dumps(gltf, separators=(",", ":")).encode()
    js += b" " * (-len(js) % 4)
    binaire += b"\0" * (-len(binaire) % 4)
    total = 12 + 8 + len(js) + 8 + len(binaire)
    with open(chemin, "wb") as f:
        f.write(struct.pack("<III", 0x46546C67, 2, total))
        f.write(struct.pack("<II", len(js), 0x4E4F534A) + js)
        f.write(struct.pack("<II", len(binaire), 0x004E4942) + binaire)
    return total


def lire_accesseur(gltf, binaire, a):
    """Valeurs d'un accesseur, à plat (liste), en tenant compte du byteStride."""
    vue = gltf["bufferViews"][a["bufferView"]]
    fmt, taille = COMPOSANTS[a["componentType"]]
    n = NB[a["type"]]
    debut = vue.get("byteOffset", 0) + a.get("byteOffset", 0)
    pas = vue.get("byteStride", taille * n)
    valeurs = []
    for i in range(a["count"]):
        o = debut + i * pas
        valeurs.extend(struct.unpack_from("<" + fmt * n, binaire, o))
    return valeurs


def bloc_brut(gltf, binaire, a):
    vue = gltf["bufferViews"][a["bufferView"]]
    fmt, taille = COMPOSANTS[a["componentType"]]
    n = NB[a["type"]]
    if "byteStride" in vue and vue["byteStride"] != taille * n:
        return None  # entrelacé : on repasse par lire_accesseur
    debut = vue.get("byteOffset", 0) + a.get("byteOffset", 0)
    return binaire[debut : debut + a["count"] * taille * n], vue.get("byteStride")


def convertir_image(donnees, nom, mime):
    image = Image.open(io.BytesIO(donnees))
    cote = TAILLES_PAR_NOM.get(nom, TAILLE_MAX)
    redim = max(image.size) > cote
    if redim:
        ratio = cote / max(image.size)
        image = image.resize((max(1, round(image.size[0] * ratio)), max(1, round(image.size[1] * ratio))), Image.LANCZOS)
    if mime == "image/webp" and not redim:
        return None
    if image.mode not in ("RGB", "RGBA"):
        image = image.convert("RGBA" if "A" in image.mode or "transparency" in image.info else "RGB")
    sortie = io.BytesIO()
    sans_perte = image.size[0] * image.size[1] <= PIXELS_SANS_PERTE
    if sans_perte:
        image.save(sortie, "WEBP", lossless=True, method=6)
    else:
        image.save(sortie, "WEBP", quality=QUALITE_WEBP, method=6)
    resultat = sortie.getvalue()
    if not redim and len(resultat) >= len(donnees):
        return None
    return resultat


def optimiser(chemin):
    gltf, binaire, taille_avant = lire_glb(chemin)
    if "EXT_meshopt_compression" in gltf.get("extensionsUsed", []):
        print(f"{chemin} : déjà meshopt, ignoré")
        return
    assert len(gltf.get("buffers", [])) == 1, "un seul buffer attendu"
    assert not any("sparse" in a for a in gltf.get("accessors", [])), "accesseurs sparse non gérés"

    accesseurs = gltf["accessors"]
    nouveaux_blocs = []  # (index de vue, octets, byteStride, target)
    vues = []
    quantifie = False

    def nouvelle_vue(octets, stride=None, target=None):
        vue = {"buffer": 0, "byteLength": len(octets)}
        if stride:
            vue["byteStride"] = stride
        if target:
            vue["target"] = target
        vues.append(vue)
        nouveaux_blocs.append(octets)
        return len(vues) - 1

    # Rôle de chaque accesseur dans les primitives
    roles = {}
    for mesh in gltf.get("meshes", []):
        for prim in mesh["primitives"]:
            for nom in ATTRIBUTS_INUTILES:
                prim["attributes"].pop(nom, None)
            for nom, idx in prim["attributes"].items():
                roles.setdefault(idx, set()).add(nom)
            if "indices" in prim:
                roles.setdefault(prim["indices"], set()).add("INDICES")
            if "targets" in prim:
                for cible in prim["targets"]:
                    for idx in cible.values():
                        roles.setdefault(idx, set()).add("MORPH")

    utilises = set(roles)
    for skin in gltf.get("skins", []):
        if "inverseBindMatrices" in skin:
            utilises.add(skin["inverseBindMatrices"])
    for anim in gltf.get("animations", []):
        for s in anim["samplers"]:
            utilises.update((s["input"], s["output"]))

    remap = {}
    nouveaux_accesseurs = []
    for i, a in enumerate(accesseurs):
        if i not in utilises or "bufferView" not in a:
            if i in utilises:
                remap[i] = len(nouveaux_accesseurs)
                nouveaux_accesseurs.append(a)
            continue
        r = roles.get(i, set())
        a = dict(a)
        cible = 34963 if r == {"INDICES"} else (34962 if r else None)
        if r == {"NORMAL"} and a["componentType"] == 5126 and a["type"] == "VEC3":
            v = lire_accesseur(gltf, binaire, a)
            octets = bytearray(a["count"] * 4)
            for k in range(a["count"]):
                x, y, z = v[3 * k : 3 * k + 3]
                l = math.sqrt(x * x + y * y + z * z) or 1.0
                struct.pack_into("<bbb", octets, 4 * k, *(max(-127, min(127, round(c / l * 127))) for c in (x, y, z)))
            a.update(componentType=5120, normalized=True, byteOffset=0)
            a.pop("min", None), a.pop("max", None)
            a["bufferView"] = nouvelle_vue(bytes(octets), 4, cible)
            quantifie = True
        elif r and all(n.startswith("TEXCOORD_") for n in r) and a["componentType"] == 5126:
            v = lire_accesseur(gltf, binaire, a)
            if v and min(v) >= 0.0 and max(v) <= 1.0:
                q = array("H", (round(c * 65535) for c in v))
                if sys.byteorder != "little":
                    q.byteswap()
                a.update(componentType=5123, normalized=True, byteOffset=0)
                a.pop("min", None), a.pop("max", None)
                a["bufferView"] = nouvelle_vue(q.tobytes(), None, cible)
                quantifie = True
            else:
                brut, _ = bloc_brut(gltf, binaire, a) or (struct.pack("<%df" % len(v), *v), None)
                a["byteOffset"] = 0
                a["bufferView"] = nouvelle_vue(brut, None, cible)
        else:
            brut = bloc_brut(gltf, binaire, a)
            if brut is None:
                v = lire_accesseur(gltf, binaire, a)
                fmt, _ = COMPOSANTS[a["componentType"]]
                brut = (struct.pack("<%d%s" % (len(v), fmt), *v), None)
            octets, stride = brut
            a["byteOffset"] = 0
            fmt, taille = COMPOSANTS[a["componentType"]]
            n = NB[a["type"]]
            # Les attributs de sommets doivent avoir un pas multiple de 4
            pas = stride if (stride and r and r != {"INDICES"}) else None
            if r and r != {"INDICES"} and (taille * n) % 4:
                pas = taille * n + (-(taille * n) % 4)
                bloc = bytearray(a["count"] * pas)
                for k in range(a["count"]):
                    bloc[k * pas : k * pas + taille * n] = octets[k * taille * n : (k + 1) * taille * n]
                octets = bytes(bloc)
            a["bufferView"] = nouvelle_vue(octets, pas if pas and pas != taille * n else (pas if pas else None), cible)
        remap[i] = len(nouveaux_accesseurs)
        nouveaux_accesseurs.append(a)

    # Remplace les indices d'accesseurs partout
    for mesh in gltf.get("meshes", []):
        for prim in mesh["primitives"]:
            prim["attributes"] = {k: remap[v] for k, v in prim["attributes"].items()}
            if "indices" in prim:
                prim["indices"] = remap[prim["indices"]]
            if "targets" in prim:
                prim["targets"] = [{k: remap[v] for k, v in t.items()} for t in prim["targets"]]
    for skin in gltf.get("skins", []):
        if "inverseBindMatrices" in skin:
            skin["inverseBindMatrices"] = remap[skin["inverseBindMatrices"]]
    for anim in gltf.get("animations", []):
        for s in anim["samplers"]:
            s["input"], s["output"] = remap[s["input"]], remap[s["output"]]
    gltf["accessors"] = nouveaux_accesseurs

    # Images
    webp = False
    for image in gltf.get("images", []):
        if "bufferView" not in image:
            continue
        vue = gltf["bufferViews"][image["bufferView"]]
        d = binaire[vue.get("byteOffset", 0) : vue.get("byteOffset", 0) + vue["byteLength"]]
        mime = image.get("mimeType", "image/png")
        nouvelle = convertir_image(d, image.get("name", ""), mime)
        if nouvelle is not None:
            d, mime = nouvelle, "image/webp"
        image["mimeType"] = mime
        image["bufferView"] = nouvelle_vue(d)
        webp = webp or mime == "image/webp"
    if webp:
        for tex in gltf.get("textures", []):
            ext = tex.setdefault("extensions", {})
            if "EXT_texture_webp" in ext:
                continue
            src = tex.pop("source", None)
            if src is not None and gltf["images"][src]["mimeType"] == "image/webp":
                ext["EXT_texture_webp"] = {"source": src}
            elif src is not None:
                tex["source"] = src
            if not ext:
                tex.pop("extensions")

    # Reconstruit le buffer (vues alignées sur 4 octets)
    binaire_neuf = bytearray()
    for vue, octets in zip(vues, nouveaux_blocs):
        binaire_neuf += b"\0" * (-len(binaire_neuf) % 4)
        vue["byteOffset"] = len(binaire_neuf)
        binaire_neuf += octets
    gltf["bufferViews"] = vues
    gltf["buffers"] = [{"byteLength": len(binaire_neuf)}]

    utilisees = set(gltf.get("extensionsUsed", []))
    requises = set(gltf.get("extensionsRequired", []))
    if quantifie:
        utilisees.add("KHR_mesh_quantization")
        requises.add("KHR_mesh_quantization")
    if webp:
        utilisees.add("EXT_texture_webp")
        requises.add("EXT_texture_webp")
    if utilisees:
        gltf["extensionsUsed"] = sorted(utilisees)
    if requises:
        gltf["extensionsRequired"] = sorted(requises)

    temporaire = chemin + ".tmp"
    taille_apres = ecrire_glb(temporaire, gltf, bytes(binaire_neuf))
    import os

    if taille_apres < taille_avant:
        os.replace(temporaire, chemin)
        print(f"{chemin} : {taille_avant / 1024:.0f} Ko → {taille_apres / 1024:.0f} Ko")
    else:
        os.remove(temporaire)
        print(f"{chemin} : aucun gain, original conservé")


if __name__ == "__main__":
    for c in sys.argv[1:]:
        optimiser(c)

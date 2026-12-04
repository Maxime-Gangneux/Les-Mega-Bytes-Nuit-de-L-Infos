"""
Export du pack « MuseumAsset » (Vira Voloshyn, https://viravoloshyn.itch.io) vers un GLB pour le jeu.

Utilisation (depuis la racine du dépôt) :
    blender -b --python src/theme/jeu/outils/export-musee.py -- "/chemin/vers/MuseumAsset"

Produit public/theme/jeu/assets/models/musee/decor.glb : les 95 objets du pack (murs, arches,
colonnes, sols, escaliers, rambardes, bancs, socles, vitrines, cadres…), chacun à l'origine,
transformations appliquées. La photo des cadres est réduite (1024 px) et compressée en WebP.

Ensuite, alléger le résultat :
    python3 src/theme/jeu/outils/optimiser-glb.py <fichiers .glb produits>
"""

import os
import re
import sys

import bpy

RACINE = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "..", ".."))
SORTIE = os.path.join(RACINE, "public", "theme", "jeu", "assets", "models", "musee")
TAILLE_MAX_PHOTO = 1024


def main():
    pack = sys.argv[sys.argv.index("--") + 1]
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.fbx(filepath=os.path.join(pack, "MuseumAsset.fbx"))

    for image in bpy.data.images:
        chemin = os.path.join(pack, os.path.basename(image.filepath))
        if os.path.exists(chemin):
            image.filepath = chemin
            image.reload()
        if max(image.size) > TAILLE_MAX_PHOTO:
            ratio = TAILLE_MAX_PHOTO / max(image.size)
            image.scale(int(image.size[0] * ratio), int(image.size[1] * ratio))

    # Matériaux opaques (l'import FBX les met parfois en transparence)
    for materiau in bpy.data.materials:
        if hasattr(materiau, "blend_method"):
            materiau.blend_method = "OPAQUE"
        if materiau.node_tree:
            for noeud in materiau.node_tree.nodes:
                if noeud.type == "BSDF_PRINCIPLED":
                    for lien in list(noeud.inputs["Alpha"].links):
                        materiau.node_tree.links.remove(lien)
                    noeud.inputs["Alpha"].default_value = 1.0
    if "Material" in bpy.data.materials:
        bpy.data.materials["Material"].name = "Palette"
    if "Material.004" in bpy.data.materials:
        bpy.data.materials["Material.004"].name = "Toile"

    objets = [o for o in bpy.data.objects if o.type == "MESH"]
    for o in objets:
        o.name = re.sub(r"[^A-Za-z0-9_]", "_", o.name)
        o.location = (0, 0, 0)
    bpy.ops.object.select_all(action="DESELECT")
    for o in objets:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objets[0]
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)

    os.makedirs(SORTIE, exist_ok=True)
    chemin = os.path.join(SORTIE, "decor.glb")
    bpy.ops.export_scene.gltf(
        filepath=chemin,
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_image_format="WEBP",
        export_image_quality=85,
        export_yup=True,
        export_extras=False,
        export_cameras=False,
        export_lights=False,
        export_animations=False,
        export_skins=False,
        export_morph=False,
    )
    print(f"[export] {os.path.relpath(chemin, RACINE)} ({os.path.getsize(chemin) // 1024} Ko)")


main()

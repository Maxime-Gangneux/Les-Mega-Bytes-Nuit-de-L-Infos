"""
Export du pack « VNB Low Poly Office Set 2 » (VNB / Leo, https://vnbp.itch.io/) vers un GLB pour le jeu.

Utilisation (depuis la racine du dépôt) :
    blender -b --python src/theme/jeu/outils/export-surveillance.py -- "/chemin/vers/VNB Low Poly Office Set 2 (1.1.2)"

Produit public/theme/jeu/assets/models/surveillance/bureau.glb : les 81 objets du pack,
chacun à l'origine, transformations appliquées, nommés sans espaces (ex. « PC_Monitor »).

Corrections recommandées par l'auteur du pack (Troubleshooting-Blender.png) :
  - textures relinkées vers le dossier Textures/ du pack ;
  - interpolation « Closest » : les palettes font 12×12 px, un pixel par couleur ;
  - matériaux opaques (l'import FBX les passe parfois en transparence).
Les textures restent en PNG : une compression avec perte abîmerait les palettes.

Ensuite, alléger le résultat :
    python3 src/theme/jeu/outils/optimiser-glb.py <fichiers .glb produits>
"""

import os
import re
import sys

import bpy

RACINE = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "..", ".."))
SORTIE = os.path.join(RACINE, "public", "theme", "jeu", "assets", "models", "surveillance")


def main():
    pack = sys.argv[sys.argv.index("--") + 1]
    textures = os.path.join(pack, "Textures")

    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.fbx(filepath=os.path.join(pack, "FBX", "Office Set 2.fbx"))

    for image in bpy.data.images:
        fichier = os.path.basename(image.filepath)
        chemin = os.path.join(textures, fichier)
        if os.path.exists(chemin):
            image.filepath = chemin
            image.reload()

    for materiau in bpy.data.materials:
        if hasattr(materiau, "blend_method"):
            materiau.blend_method = "OPAQUE"
        if not materiau.node_tree:
            continue
        arbre = materiau.node_tree
        for noeud in arbre.nodes:
            if noeud.type == "TEX_IMAGE":
                noeud.interpolation = "Closest"
            if noeud.type == "BSDF_PRINCIPLED":
                for lien in list(noeud.inputs["Alpha"].links):
                    arbre.links.remove(lien)
                noeud.inputs["Alpha"].default_value = 1.0

    objets = [o for o in bpy.data.objects if o.type == "MESH"]
    for o in objets:
        o.name = re.sub(r"[^A-Za-z0-9_]", "", o.name.replace(" ", "_"))
        o.location = (0, 0, 0)
    bpy.ops.object.select_all(action="DESELECT")
    for o in objets:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objets[0]
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)

    os.makedirs(SORTIE, exist_ok=True)
    chemin = os.path.join(SORTIE, "bureau.glb")
    bpy.ops.export_scene.gltf(
        filepath=chemin,
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_image_format="AUTO",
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

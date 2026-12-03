"""
Export des assets du pack « Casino_Free.blend » vers des GLB légers pour le jeu.

Utilisation (depuis la racine du dépôt) :
    blender -b /chemin/vers/Casino_Free.blend --python src/theme/jeu/outils/export-casino.py

Produit dans public/theme/jeu/assets/models/casino/ :
  - props.glb             : tous les objets de la collection « Assets », recentrés à l'origine
  - perso-<nom>.glb       : un fichier par personnage, avec seulement les animations utiles

Le fichier .blend n'est jamais enregistré : toutes les modifications restent en mémoire.
"""

import os

import bpy

RACINE = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "..", ".."))
SORTIE = os.path.join(RACINE, "public", "theme", "jeu", "assets", "models", "casino")
TAILLE_MAX_TEXTURE = 1024

# Personnage → (armature dans la collection « Characters », animations conservées)
PERSONNAGES = {
    "caissiere": ("Rig_1_Cashier", ["Adult_ComputerWork", "Adult_TalkGestureActive"]),
    "vigile": ("Rig_18_Security", ["Adult_Security_Idle_1", "Adult_Security_Call"]),
    "showgirl": ("Rig_20_Showgirl", ["Adult_Clap", "Adult_Happy"]),
    "joueur": ("Rig_36", ["Adult_Slot_Sitting", "Adult_Slot_Win", "Adult_Slot_Lose"]),
    "joueuse": ("Rig_1_Cashier.003", ["Adult_Slot_Sitting", "Adult_Slot_Win", "Adult_Slot_Lose"]),
    "joueur-fort": ("Rig_75", ["Plus-size_Slot_Sitting", "Plus-size_Slot_Win", "Plus-size_Slot_Lose"]),
}


def reduire_textures():
    for image in bpy.data.images:
        if image.size[0] > TAILLE_MAX_TEXTURE or image.size[1] > TAILLE_MAX_TEXTURE:
            ratio = TAILLE_MAX_TEXTURE / max(image.size)
            image.scale(int(image.size[0] * ratio), int(image.size[1] * ratio))


def selectionner(objets):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objets:
        o.hide_set(False)
        o.select_set(True)
    bpy.context.view_layer.objects.active = objets[0]


def exporter(chemin, objets, animations=False):
    selectionner(objets)
    bpy.ops.export_scene.gltf(
        filepath=chemin,
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_image_format="WEBP",
        export_image_quality=82,
        export_yup=True,
        export_extras=False,
        export_cameras=False,
        export_lights=False,
        export_animations=animations,
        export_animation_mode="ACTIONS",
        export_skins=animations,
        export_morph=False,
        export_force_sampling=True,
        export_optimize_animation_size=True,
        export_frame_range=False,
    )
    print(f"[export] {os.path.relpath(chemin, RACINE)} ({os.path.getsize(chemin) // 1024} Ko)")


def descendants(objet):
    return [objet, *objet.children_recursive]


def main():
    os.makedirs(SORTIE, exist_ok=True)
    reduire_textures()

    # ---------- Props ----------
    assets = bpy.data.collections["Assets"]
    racines = [o for o in assets.objects if o.parent is None]
    for o in racines:
        o.location = (0, 0, 0)
    exporter(os.path.join(SORTIE, "props.glb"), [x for o in racines for x in descendants(o)])

    # ---------- Personnages ----------
    # Pour chaque personnage : on recharge le fichier d'origine, on supprime (en mémoire) toutes les
    # actions non voulues, puis on exporte. Le mode « ACTIONS » n'exporte alors que les animations gardées.
    for nom, (rig_nom, gardees) in PERSONNAGES.items():
        bpy.ops.wm.revert_mainfile()
        reduire_textures()
        rig = bpy.data.collections["Characters"].objects[rig_nom]
        rig.location = (0, 0, 0)
        rig.animation_data.action = None
        for piste in list(rig.animation_data.nla_tracks):
            rig.animation_data.nla_tracks.remove(piste)
        for action in list(bpy.data.actions):
            if action.name not in gardees:
                bpy.data.actions.remove(action)
        exporter(os.path.join(SORTIE, f"perso-{nom}.glb"), descendants(rig), animations=True)


main()

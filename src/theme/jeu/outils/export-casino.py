"""
Export des assets du pack « Casino_Free.blend » vers des GLB légers pour le jeu.

Utilisation (depuis la racine du dépôt) :
    blender -b /chemin/vers/Casino_Free.blend --python src/theme/jeu/outils/export-casino.py

Produit dans public/theme/jeu/assets/models/casino/ :
  - props.glb          : tous les objets de la collection « Assets », recentrés à l'origine
  - personnages.glb    : les personnages figés dans une pose, cuite en mesh statique
                         (un nœud racine par pose, nommé comme la clé de POSES)

Le temps est arrêté dans le casino : les personnages n'ont pas besoin d'animation.
On évalue donc une image de leur animation dans Blender (IK et contraintes comprises),
puis on exporte le mesh déformé, sans squelette. Plus léger et sans risque de T-pose.

Le fichier .blend n'est jamais enregistré : toutes les modifications restent en mémoire.

Ensuite, alléger le résultat :
    python3 src/theme/jeu/outils/optimiser-glb.py <fichiers .glb produits>
"""

import os

import bpy
from mathutils import Matrix

RACINE = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "..", ".."))
SORTIE = os.path.join(RACINE, "public", "theme", "jeu", "assets", "models", "casino")
TAILLE_MAX_TEXTURE = 1024

# Pose → (armature de la collection « Characters », animation, instant dans l'animation de 0 à 1)
POSES = {
    "jackpot": ("Rig_36", "Adult_Slot_Win", 0.5),
    "joueuse-assise": ("Rig_1_Cashier.003", "Adult_Slot_Sitting", 0.5),
    "joueuse-perdu": ("Rig_1_Cashier.003", "Adult_Slot_Lose", 0.3),
    "fort-assis": ("Rig_75", "Plus-size_Slot_Sitting", 0.5),
    "fort-perdu": ("Rig_75", "Plus-size_Slot_Lose", 0.3),
    "caissiere": ("Rig_1_Cashier", "Adult_ComputerWork", 0.5),
    "vigile": ("Rig_18_Security", "Adult_Security_Idle_1", 0.5),
    "showgirl": ("Rig_20_Showgirl", "Adult_Clap", 0.5),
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


def exporter(chemin, objets):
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
        export_animations=False,
        export_skins=False,
        export_morph=False,
    )
    print(f"[export] {os.path.relpath(chemin, RACINE)} ({os.path.getsize(chemin) // 1024} Ko)")


def descendants(objet):
    return [objet, *objet.children_recursive]


def cuire_pose(nom, rig, action, instant, collection):
    """Crée une copie statique du personnage dans la pose voulue, centrée sur l'origine du rig."""
    scene = bpy.context.scene
    # Dans le fichier, les rigs de « Characters » sont réglés sur « Rest Position » (T-pose) :
    # on repasse en mode pose et on joue directement l'action voulue, sans la pile NLA.
    rig.data.pose_position = "POSE"
    donnees = rig.animation_data
    donnees.use_nla = False
    donnees.action = action
    if hasattr(donnees, "action_slot") and len(action.slots):
        donnees.action_slot = action.slots[0]
    debut, fin = action.frame_range
    scene.frame_set(round(debut + instant * (fin - debut)))
    depsgraph = bpy.context.evaluated_depsgraph_get()

    origine = rig.matrix_world.translation.copy()
    racine = bpy.data.objects.new(nom, None)
    collection.objects.link(racine)
    for enfant in rig.children_recursive:
        if enfant.type != "MESH":
            continue
        evalue = enfant.evaluated_get(depsgraph)
        mesh = bpy.data.meshes.new_from_object(evalue, depsgraph=depsgraph)
        mesh.transform(Matrix.Translation(-origine) @ enfant.matrix_world)
        copie = bpy.data.objects.new(f"{nom}_{enfant.name}", mesh)
        copie.parent = racine
        collection.objects.link(copie)
    return racine


def main():
    os.makedirs(SORTIE, exist_ok=True)
    reduire_textures()

    # ---------- Props ----------
    assets = bpy.data.collections["Assets"]
    racines = [o for o in assets.objects if o.parent is None]
    for o in racines:
        o.location = (0, 0, 0)
    exporter(os.path.join(SORTIE, "props.glb"), [x for o in racines for x in descendants(o)])

    # ---------- Personnages figés ----------
    export = bpy.data.collections.new("Export_Personnages")
    bpy.context.scene.collection.children.link(export)
    personnages = bpy.data.collections["Characters"]
    for nom, (rig_nom, action_nom, instant) in POSES.items():
        cuire_pose(nom, personnages.objects[rig_nom], bpy.data.actions[action_nom], instant, export)
    exporter(os.path.join(SORTIE, "personnages.glb"), list(export.objects))


main()

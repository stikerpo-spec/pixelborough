# Blender-Modelle

Die Generatoren wurden mit Blender 5.2 erstellt. Die exportierten GLB-Dateien liegen unter `public/models/` und sind bereits spielbereit.

~~~sh
blender --background --python blender/generate.py
blender --background --python blender/generate_characters.py
blender --background --python blender/generate_environment.py
blender --background --python blender/generate_facades.py
blender --background --python blender/generate_rally_assets.py
~~~

`generate_characters.py` erzeugt Stikerpo, Elipopeli 256, Mossbyte, Novabloom und Citrusglide. Die Figuren sind 1,8 Einheiten hoch, stehen bei Y=0 und schauen in glTF-Koordinaten nach -Z. Die Knoten `head`, `arm_l`, `arm_r`, `leg_l`, `leg_r` und gegebenenfalls `cape` dienen als Drehpunkte für die Animation.

`generate_environment.py` erzeugt den Inselhorizont und die Boden- und Wanddetails. Beide Dateien werden ohne zusätzliche Verschiebung am Weltursprung geladen.

`generate_facades.py` erstellt die eingelassenen Wand- und Plattformpaneele anhand der Arenamaße aus der Spielsimulation.

`generate.py` erzeugt die übrigen Arenamodelle wie Prismen, Sockel, Bögen und das zentrale Kristallobjekt. Blender verwendet intern Z als Hochachse und exportiert glTF mit Y als Hochachse.

`generate_rally_assets.py` erzeugt die facettierten Turbo- und Sprungschub-Sockel sowie die großen, gläsernen Tore der Himmels-Rallye. Diese Modelle sind direkt im Spiel platziert und animiert.

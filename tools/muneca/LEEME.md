# Máscaras de la muñeca drag

De las fotos de `public/images/armario` salen las de `public/images/muneca` (lo que usa `src/ui/muneca.ts`). Hay que repetirlo al añadir looks o pelucas:

1. `caras-detectar.mjs`: busca la cara de cada maniquí de peluca (MediaPipe) y guarda los puntos en `lm.json`.
2. `pel.py`: quita el maniquí de cada peluca. Los tocados sin cara van a mano en `MANO`.
3. `look.py`: encuentra el cuello y la piel del maniquí de cada look.
4. `cara.py`: las seis caras maquilladas, de frente.
5. `exporta.py`: lo deja todo en `public/images/muneca`.

Las rutas (`/tmp/...`) son las de la sesión en la que se hizo: cámbialas por las tuyas. Una prenda nueva sin máscara no se puede elegir bien hasta pasar por aquí.

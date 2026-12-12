# Ativos 3D modulares

O editor aceita uma base GLB estática e peças GLB independentes por categoria.

## Configuração

Edite `manifest.json`:
- `baseModel`: caminho relativo para o GLB do corpo/base.
- `slots.hair`, `slots.top`, `slots.bottom`, `slots.shoes`, `slots.glasses`, `slots.hat` e `slots.accessories`: associe cada opção da interface a um caminho GLB.

Exemplo:
```json
{
  "baseModel": "./assets/modular/body.glb",
  "slots": {
    "top": {
      "hoodie": "./assets/modular/clothing/hoodie.glb",
      "shirt": "./assets/modular/clothing/shirt.glb"
    }
  }
}
```

## Requisitos de modelagem
- GLB / glTF 2.0, sem animações ou rigging animado.
- Base e peças no mesmo sistema de coordenadas, escala, origem e orientação.
- Peças independentes, ajustadas ao corpo e sem imagens planas usadas como roupa.
- Nomeie materiais com os papéis `skin`, `hair`, `outfit` ou `eye` quando quiser permitir recoloração.
- Otimize malhas e texturas para celulares; evite texturas 4K e geometrias excessivas.

Enquanto `baseModel` estiver como `null`, o app preserva a prévia atual. Isso permite preparar o pipeline sem substituir o personagem por um modelo incompatível.

# Family Character Studio

Aplicativo web instalável (PWA), independente do FAMILY ENGLISH.

## Primeira versão
- Interface mobile-first.
- Personagem 3D procedural original, sem imagens geradas por IA.
- Personalização manual de pele, cabelo e roupa.
- Rotação por toque/arraste e zoom por pinça.
- Animação simples de aceno.
- Salvamento local e restauração automática neste dispositivo.
- PWA com ícones PNG 192/512, ícone Apple Touch e cache do app shell e do motor 3D.

## Limitações desta etapa
- A conversão de fotografia em personagem ainda não está conectada.
- O salvamento é local neste dispositivo; sincronização entre dispositivos exige API e autenticação.
- O personagem atual ainda é uma base procedural provisória; modelos Stylized 3D CGI modulares e peças 3D compatíveis serão a próxima etapa.
- O motor Three.js é carregado de CDN; a primeira instalação/carga exige internet.

## Publicação
Projeto configurado para publicar automaticamente pela integração GitHub + Cloudflare Pages na branch `main`.

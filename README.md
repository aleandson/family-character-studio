# Family Character Studio

Aplicativo web instalável (PWA), independente do FAMILY ENGLISH.

## Reconstrução visual — prévia
- Editor mobile-first com cena 3D interativa.
- Modelos humanoides Stylized 3D CGI do pacote Universal Base Characters, de Quaternius.
- Seleção de modelo masculino/feminino.
- Personalização de cor do cabelo e dos olhos.
- Ajuste de altura, rotação por toque, zoom por pinça e gesto de aceno.
- Salvamento local e restauração automática neste dispositivo.
- PWA com cache atualizado para os arquivos do aplicativo, motor 3D e recursos carregados.

## Recursos e licença
Os modelos 3D são disponibilizados pelo projeto CanvasPro, que identifica os modelos Universal Base Characters como recursos Quaternius sob CC0 1.0. Os arquivos são carregados diretamente do repositório público de origem para evitar duplicação de arquivos pesados nesta etapa. Consulte [ASSETS.md](ASSETS.md).

## Limitações desta prévia
- Tom de pele independente, edição detalhada do rosto, roupas/acessórios e criação por fotografia ainda não foram implementados.
- O salvamento permanece local neste dispositivo; sincronização entre dispositivos exige API e autenticação.
- A primeira carga dos modelos e do Three.js exige conexão com a internet. Após o carregamento, o service worker tenta armazenar os recursos para uso posterior.
- Esta é uma prévia isolada em branch própria; não altera a branch de produção `main`.

## Publicação
Projeto configurado para Cloudflare Pages. A branch `stylized-rebuild-preview` deve gerar uma URL de prévia separada da produção.

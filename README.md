# 3 anos do CIAP · Dia 2

Cobertura da programação pública do III Encontro Nacional do CIAP/UFG em 2 de dezembro de 2026, no Colabora+, em Goiânia. O site inclui os 12 vídeos, a galeria fotográfica e os downloads da mesma cobertura.

O player usa os arquivos leves para reprodução progressiva no mesmo domínio. Cada peça tem oito combinações de enquadramento, versão de legenda e qualidade de download, cada uma com URL e prévia Open Graph próprias. As versões em Full HD e as fotos em alta resolução ficam no GitHub Release. As fotos têm páginas independentes para compartilhamento, além do visualizador na galeria.

## Construção

Com Node.js 22 ou superior, rode `node build.mjs`. O build verifica o SHA-256 dos 48 MP4s leves. Para usar cópias locais, defina `MEDIA_SOURCE_DIR` com a pasta de MP4s.

O catálogo público e as imagens são preparados por `node scripts/prepare.mjs`. Use Python com Pillow, FFmpeg e FFprobe. Na pasta de pós-produção, o comando busca as entregas em `../01_FOTOS/selecao` e `../02_VIDEO`. Em outra cópia, informe a pasta das fotos em `PHOTO_SOURCE_DIR`, a dos MP4s em `MEDIA_SOURCE_DIR`, a das legendas em `CAPTION_SOURCE_DIR` e o JSON editorial em `VIDEO_EDITORIAL`. O catálogo das fotos pode ser selecionado por `PHOTO_CATALOG`. Os caminhos locais ficam no inventário privado de envio.

## Como atualizar

1. Atualize a ficha do vídeo ou da foto no catálogo editorial de origem. Mantenha os IDs das peças existentes para preservar os endereços compartilhados.
2. Gere os arquivos públicos com `node scripts/prepare.mjs`. Rode `node build.mjs` com `MEDIA_SOURCE_DIR` apontando para os MP4s locais e confira o site completo. `BUILD_OUTPUT_DIR` permite escolher outra pasta de saída local.
3. Revise o diff do código, de `catalogo.json` e de `assets/`. Confirme no navegador o player, a galeria e as opções alteradas antes de enviar o commit.
4. Para substituir MP4s e legendas, prepare uma edição de vídeo separada como descrito abaixo. Use `releaseTag` para a edição que contém as fotos e os ZIPs.

Para atualizar somente os pôsteres dos vídeos e os cartões Open Graph, passe o diretório com os 48 WebP aprovados a `python scripts/refresh-posters.py <diretório>`. Use o padrão `v01-16x9-com-legendas.webp`, com 1280 × 720 na horizontal e 720 × 1280 na vertical. O catálogo registra uma revisão dos pôsteres para atualizar os endereços de imagem em cache. A release de MP4s e fotos continua válida para esse tipo de mudança.

## Revisar somente vídeos e legendas

`releaseTag` identifica a edição de fotografia. `videoReleaseTag` aponta para a edição dos MP4s e legendas, mantendo estáveis os endereços do acervo fotográfico e das páginas de vídeo.

Defina `MEDIA_SOURCE_DIR` para o diretório com os 96 MP4s e os 24 marcadores de orientação em JSON. Defina `CAPTION_SOURCE_DIR` para os 24 arquivos VTT e SRT, `VIDEO_EDITORIAL` para o catálogo editorial e, se precisar, `SITE_MEDIA_STAGING` para a pasta local dos inventários.

```powershell
node scripts/prepare.mjs --videos-only
node build.mjs
python scripts/edition.py videos --tag dia2-2026-v2 --video-dir $env:MEDIA_SOURCE_DIR --caption-dir $env:CAPTION_SOURCE_DIR
python scripts/edition.py verify --tag dia2-2026-v2 --inventory <caminho-do-inventario>
```

A preparação calcula a duração de cada peça pelo MP4 e confere as oito versões entre si. Para validar um corte a 23,976 quadros por segundo contra a montagem, defina `VIDEO_TIMELINE_DIR` para a pasta dos JSON por peça com `id` e `n` (número de quadros). Peças sem JSON nessa pasta usam a duração do catálogo editorial. Confira as legendas depois de cortes de fala. O script exige que os tempos dos VTT e SRT caibam no novo vídeo e que o tamanho e o SHA-256 de cada MP4 confiram com o marcador da orientação. Os registros de fotos, a capa e os ZIPs são preservados. A verificação compara os 120 arquivos da edição audiovisual. Use os marcadores finalizados dentro da pasta de mídia revisada para os envios incrementais ao rascunho.

## Distribuição

`python scripts/edition.py photos` e `python scripts/edition.py videos` enviam os lotes revisados para o rascunho com a sessão local de `gh`. `python scripts/edition.py verify` compara toda a edição com o inventário do projeto, por nome, tamanho e SHA-256. A preparação local com clipes de prévia usa `--preview` nos dois comandos Node. O build de produção recusa um catálogo de prévia.

Com a release pública revisada e o commit enviado, use a sessão local do Vercel CLI no projeto `ciap-3-anos-dia2-2026` do time `yannakamurabrs-projects`.

```powershell
vercel link --project ciap-3-anos-dia2-2026 --scope yannakamurabrs-projects
vercel project inspect ciap-3-anos-dia2-2026 --scope yannakamurabrs-projects
vercel deploy --prod --skip-domain --scope yannakamurabrs-projects
```

Confira a URL de implantação com `vercel curl / --deployment <URL da implantação>`. Confira também uma página de vídeo em cada orientação, a prévia Open Graph, o arquivo WebVTT e um download da release. Promova a mesma implantação com `vercel promote <URL da implantação> --scope yannakamurabrs-projects` e repita a verificação no domínio público.

Captação, edição e desenvolvimento por [Yan Diamantino](https://github.com/yandiamantinoBr). [CIAP/UFG](https://ciap.org.br/) · [Vozes da Gestão Pública](https://vgp-site.vercel.app/).

Trilhas de Liborio Conti. [Licença de uso](https://www.no-copyright-music.com/license/).

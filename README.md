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
4. Para substituir arquivos de mídia públicos, prepare uma nova release em rascunho e atualize `releaseTag` em `site.json`. Envie os arquivos da edição completa e compare o inventário antes de publicar a nova release.

Para atualizar somente os pôsteres dos vídeos e os cartões Open Graph, passe o diretório com os 48 WebP aprovados a `python scripts/refresh-posters.py <diretório>`. Use o padrão `v01-16x9-com-legendas.webp`, com 1280 × 720 na horizontal e 720 × 1280 na vertical. O catálogo registra uma revisão dos pôsteres para atualizar os endereços de imagem em cache. A release de MP4s e fotos continua válida para esse tipo de mudança.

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

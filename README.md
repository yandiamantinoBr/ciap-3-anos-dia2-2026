# 3 anos do CIAP · Dia 2

Cobertura da programação pública do III Encontro Nacional do CIAP/UFG em 2 de dezembro de 2026, no Colabora+, em Goiânia. O site inclui os 12 vídeos, a galeria fotográfica e os downloads da mesma cobertura.

O player usa os arquivos leves para reprodução progressiva no mesmo domínio. Cada peça tem oito combinações de enquadramento, versão de legenda e qualidade de download, cada uma com URL e prévia Open Graph próprias. As versões em Full HD e as fotos em alta resolução ficam no GitHub Release. As fotos têm páginas independentes para compartilhamento, além do visualizador na galeria.

## Construção

Com Node.js 22 ou superior, rode `node build.mjs`. O build verifica o SHA-256 dos 48 MP4s leves. Para usar cópias locais, defina `MEDIA_SOURCE_DIR` com a pasta de MP4s.

O catálogo público e as imagens são preparados a partir das entregas de foto e vídeo por `node scripts/prepare.mjs`. Esse comando usa Python, Pillow, FFmpeg e FFprobe. `PHOTO_SOURCE_DIR`, `PHOTO_CATALOG`, `VIDEO_EDITORIAL`, `MEDIA_SOURCE_DIR`, `CAPTION_SOURCE_DIR`, `FFMPEG_EXE`, `FFPROBE_EXE`, `OG_FONT_BOLD` e `OG_FONT_REGULAR` permitem usar outras cópias ou fontes de entrada. Os caminhos locais ficam no inventário privado de envio.

## Distribuição

`python scripts/edition.py photos` e `python scripts/edition.py videos` enviam os lotes revisados para o rascunho com `gh`. `python scripts/edition.py verify` compara toda a edição com o inventário do projeto, por nome, tamanho e SHA-256. A preparação local com clipes de prévia usa `--preview` nos dois comandos Node. O build de produção recusa um catálogo de prévia.

Captação, edição e desenvolvimento por [Yan Diamantino](https://github.com/yandiamantinoBr). [CIAP/UFG](https://ciap.org.br/) · [Vozes da Gestão Pública](https://vgp-site.vercel.app/).

Trilhas de Liborio Conti. [Licença de uso](https://www.no-copyright-music.com/license/).

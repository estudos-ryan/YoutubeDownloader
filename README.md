# Downloader Video YouTube

Uma aplicação web para download de vídeos (MP4) e músicas (MP3) do YouTube. O projeto foi projetado com foco em usabilidade direta (sem configurações complexas para o usuário final) e compatibilidade com players de mídia e pen drives.

---

## Tecnologias Utilizadas

- **Node.js & Express:** Servidor backend e APIs REST.
- **yt-dlp:** Motor de extração e análise de streams.
- **FFmpeg (`ffmpeg-static`):** Processamento e conversão de áudio/vídeo.
- **Docker:** Containerização.
- **HTML5, CSS3 & JavaScript Puro:** Interface com indicador de progresso.

---

## Demonstração

![Demostração](image.png)

---

## Desafios Técnicos & Decisões de Arquitetura

### 1. Separação de Streams e Processamento Local

Nas resoluções modernas, o YouTube disponibiliza os fluxos de vídeo (`video only`) e áudio (`audio only`) de forma separada para otimização de banda.

- **Por que não usei Serverless?** Plataformas como a Vercel possuem limites de tempo de execução. O download e a junção de mídias longas excedem essa tempo de execução.

- **Solução:** A aplicação roda em servidor container local, utilizando `spawn` do Node.js para gerenciar subprocessos de forma que não bloqueie e transmitir o progresso durante o donwload do video.

### 2. Compatibilidade de Codecs

Para garantir que os arquivos gerados funcionem em TVs antigas, aparelhos de som e pen drives:

- **Vídeo:** Força a multiplexação com codec de vídeo `H.264 (avc1)` e áudio `AAC (mp4a)` em MP4.
- **Áudio:** Extração e conversão direta para MP3 (192 kbps).

---

## Como Executar com Docker (Recomendado)

O projeto está totalmente containerizado. Você não precisa instalar Node.js, Python ou FFmpeg manualmente no sistema operacional.

### Pré-requisitos

- [Docker Desktop](https://www.docker.com/products/docker-desktop/) instalado e em execução.

### Passo a Passo

1. **Clone o repositório:**

   ```bash
   git clone https://github.com/ryancunhha/YoutubeDownloader.git
   ```

2. **Construa a imagem Docker:**

   ```bash
   docker build -t download-youtube .
   ```

3. **Inicie o container:**

   ```bash
   docker run -p 3000:3000 download-youtube
   ```

4. Acesse no navegador:

   ```text
   http://localhost:3000
   ```

---

## Execução Local (Sem Docker)

Caso prefira rodar diretamente no seu ambiente de desenvolvimento:

1. **Instale as dependências do Node:**

   ```bash
   npm install
   ```

2. **Dependência externa:**
   - Certifique-se de ter o executável do `yt-dlp`.

3. **Inicie a aplicação:**

   ```bash
   node server.js
   ```

---

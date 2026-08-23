import { fileURLToPath } from "url";
import path from "path";
import fs from "fs";
import express from "express";
import cors from "cors";
import ffmpegPath from "ffmpeg-static";
import { exec, spawn } from "child_process";
import { promisify } from "util";

const execPromise = promisify(exec);

const projetoDir = process.cwd();
const ffmpegDir = path.dirname(ffmpegPath);
process.env.PATH = `${projetoDir}${path.delimiter}${ffmpegDir}${path.delimiter}${process.env.PATH}`;

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.dirname(fileURLToPath(import.meta.url))));

const outputDir = path.resolve("./downloads");
if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
}

const progressoDownloads = {};

app.get("/api/status", (req, res) => {
    const { id } = req.query;
    res.json({ progresso: progressoDownloads[id] || "Preparando..." });
});

app.get("/api/info", async (req, res) => {
    const { url } = req.query;
    if (!url) return res.status(400).json({ error: "URL não informada." });

    try {
        const { stdout } = await execPromise(`yt-dlp --print "%(title)s|||%(thumbnail)s" "${url}"`);
        const [title, thumbnail] = stdout.trim().split("|||");
        res.json({ title, thumbnail });
    } catch (error) {
        console.error("Erro ao buscar info:", error);
        res.status(500).json({ error: "Falha ao buscar vídeo." });
    }
});

app.get("/api/baixar", async (req, res) => {
    const { url, tipo = "mp4", qualidade = "best", formatoAudio = "mp3", bitrateAudio = "192k", idDownload } = req.query;
    if (!url) return res.status(400).json({ error: "URL não informada." });

    try {
        if (idDownload) progressoDownloads[idDownload] = "Iniciando download...";

        const { stdout: infoRaw } = await execPromise(`yt-dlp --print "%(id)s|||%(title)s" "${url}"`);
        const [idVideo, tituloBruto] = infoRaw.trim().split("|||");

        const idLimpo = idVideo.trim();
        const tituloLimpo = (tituloBruto || "video").trim().replace(/[\\/:*?"<>|]/g, "");
        const outputTemplate = path.join(outputDir, `${idLimpo}.%(ext)s`);

        let comando = "";

        if (tipo === "audio") {
            comando = `yt-dlp --ffmpeg-location "${ffmpegPath}" ` +
                `-f "ba/b" ` +
                `-x --audio-format ${formatoAudio} ` +
                `--audio-quality ${bitrateAudio} ` +
                `--add-metadata ` +
                `-o "${outputTemplate}" ` +
                `"${url}"`;
        } else {
            const filtroAltura = qualidade === "best" ? "" : `[height<=${qualidade}]`;

            const formatoFallback = [
                `bv*${filtroAltura}[vcodec^=avc1]+ba[acodec^=mp4a]`,
                `bv*${filtroAltura}[ext=mp4]+ba[ext=m4a]`,
                `bv*${filtroAltura}+ba`,
                `b${filtroAltura}`,
                `best`
            ].join("/");

            comando = `yt-dlp --ffmpeg-location "${ffmpegPath}" ` +
                `-f "${formatoFallback}" ` +
                `--merge-output-format mp4 ` +
                `--add-metadata ` +
                `--postprocessor-args "Merger:-c:v copy -c:a aac -ar 44100 -ac 2 -b:a 192k" ` +
                `-o "${outputTemplate}" ` +
                `"${url}"`;
        }

        await new Promise((resolve, reject) => {
            const processo = spawn(comando, { shell: true });

            processo.stdout.on("data", (data) => {
                const texto = data.toString();
                const match = texto.match(/(\d+\.\d+)%/);

                if (match && idDownload) {
                    progressoDownloads[idDownload] = `Baixando: ${match[1]}%`;
                } else if (texto.includes("Merger") && idDownload) {
                    progressoDownloads[idDownload] = "Preparando...";
                } else if (texto.includes("ExtractAudio") && idDownload) {
                    progressoDownloads[idDownload] = "Convertendo...";
                }
            });

            processo.on("close", (code) => {
                if (code === 0) resolve();
                else reject(new Error("Falha no download"));
            });
        })

        if (idDownload) progressoDownloads[idDownload] = "Pronto! Verifique seus Downloads!";

        setTimeout(() => {
            if (idDownload) delete progressoDownloads[idDownload];
        }, 10000);

        const arquivos = fs.readdirSync(outputDir).filter((f) => f.startsWith(idLimpo)).map((f) => path.join(outputDir, f));

        if (arquivos.length === 0) {
            throw new Error("Arquivo não encontrado após o download.");
        }

        const caminhoReal = arquivos[0];
        const extensaoReal = path.extname(caminhoReal);
        const tituloSemAcento = tituloLimpo.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^\w\s-]/g, "");
        const nomeAmigavel = `${tituloSemAcento}${extensaoReal}`;

        res.download(caminhoReal, nomeAmigavel, (err) => {
            if (err) console.error("Erro no envio:", err);

            fs.readdir(outputDir, (erroLeitura, arquivosNaPasta) => {
                if (!erroLeitura) {
                    arquivosNaPasta.forEach((arquivo) => {
                        try {
                            fs.unlinkSync(path.join(outputDir, arquivo));
                        } catch (e) { }
                    });

                    console.log("Arquivo temporário removido do servidor.")
                }
            });
        });
    } catch (error) {
        console.error("Erro interno:", error);
        if (idDownload) progressoDownloads[idDownload] = "Erro ao baixar. ❌";
        res.status(500).json({ error: "Erro ao processar o download." });
    }
});

const server = app.listen(3000, () => {
    console.log("Servidor rodando em http://localhost:3000");
});

server.timeout = 0;
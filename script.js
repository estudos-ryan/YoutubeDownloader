let timeoutBusca;

function mudarAba(aba) {
    document.querySelectorAll(".tab-btn").forEach(btn => btn.classList.remove("active"));
    document.querySelectorAll(".tab-content").forEach(tab => tab.classList.remove("active"));

    if (aba === "video") {
        document.querySelectorAll(".tab-btn")[0].classList.add("active");
        document.getElementById("aba-video").classList.add("active");
    } else {
        document.querySelectorAll(".tab-btn")[1].classList.add("active");
        document.getElementById("aba-audio").classList.add("active");
    }
}

function verificarLink() {
    const url = document.getElementById("url").value.trim();
    const preview = document.getElementById("preview");
    const infoStatus = document.getElementById("info-status");
    const tabs = document.getElementById("tabs-container");

    if (url.includes("youtube.com") || url.includes("youtu.be")) {
        infoStatus.innerText = "Buscando o vídeo...";
        infoStatus.style.color = "#333";
        tabs.style.display = "flex";

        clearTimeout(timeoutBusca);
        timeoutBusca = setTimeout(() => {
            buscarInfo(url);
        }, 500);

    } else {
        preview.style.display = "none";
        tabs.style.display = "none";
        infoStatus.innerText = "";
    }
}

async function buscarInfo(url) {
    const infoStatus = document.getElementById("info-status");
    const preview = document.getElementById("preview");

    try {
        const response = await fetch(`/api/info?url=${encodeURIComponent(url)}`);
        if (!response.ok) throw new Error("Falha ao buscar vídeo");

        const data = await response.json();

        document.getElementById("titulo-video").innerText = data.title;
        document.getElementById("capa-video").src = data.thumbnail;

        preview.style.display = "block";
        infoStatus.innerText = "Vídeo encontrado!";
        infoStatus.style.color = "#28a745";
    } catch (error) {
        infoStatus.innerText = "Erro ao encontrar o vídeo. Verifique o link.";
        infoStatus.style.color = "#dc3545";
        preview.style.display = "none";
    }
}

function baixar(tipo) {
    const urlInput = document.getElementById("url").value.trim();

    if (!urlInput) return alert("Cole o link!");

    const overlay = document.getElementById("overlay-download");
    const statusTexto = document.getElementById("status-texto");
    const btnFechar = document.getElementById("btn-fechar-overlay");

    overlay.style.display = "flex";
    btnFechar.style.display = "none";
    statusTexto.innerText = "Preparando o download... O arquivo vai começar a baixar automaticamente!";
    statusTexto.style.color = "#333";

    const qualidadeElement = document.getElementById("qualidade");
    const formatoAudioElement = document.getElementById("formatoAudio");
    const bitrateAudioElement = document.getElementById("bitrateAudio");

    const qualidade = qualidadeElement ? qualidadeElement.value : "best";
    const formatoAudio = formatoAudioElement ? formatoAudioElement.value : "mp3";
    const bitrateAudio = bitrateAudioElement ? bitrateAudioElement.value : "192k";

    const idDownload = Date.now().toString();

    const params = new URLSearchParams({
        url: urlInput,
        tipo: tipo,
        qualidade: qualidade,
        formatoAudio: formatoAudio,
        bitrateAudio: bitrateAudio,
        idDownload: idDownload,
    });

    window.location.href = "/api/baixar?" + params.toString();

    const checarProgresso = setInterval(async () => {
        try {
            const res = await fetch(`/api/status?id=${idDownload}`);
            const data = await res.json();

            if (data.progresso) {
                statusTexto.innerText = data.progresso;

                if (data.progresso.includes("Pronto") || data.progresso.includes("Erro")) {
                    clearInterval(checarProgresso);
                    btnFechar.style.display = "inline-block";

                    if (data.progresso.includes("Pronto")) statusTexto.style.color = "#28a745";
                    if (data.progresso.includes("Erro")) statusTexto.style.color = "#dc3545";
                }
            }
        } catch (e) {
            clearInterval(checarProgresso);
            statusTexto.innerText = "Erro de conexão ao checar o status.";
            statusTexto.style.color = "#dc3545";
            btnFechar.style.display = "inline-block";
        }
    }, 1000);
}

function fecharOverlay() {
    document.getElementById("overlay-download").style.display = "none";
}
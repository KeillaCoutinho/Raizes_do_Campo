document.addEventListener("DOMContentLoaded", () => {

    // ==========================================
    // 1. MENU MOBILE
    // ==========================================

    const menuToggle = document.getElementById("menuToggle");
    const navLinks = document.getElementById("navLinks");

    if (menuToggle && navLinks) {
        menuToggle.addEventListener("click", () => {
            navLinks.classList.toggle("active");
        });
    }

    const apiUrl = window.location.port === "5500"
        ? "http://127.0.0.1:3000"
        : window.location.origin;

    async function fazerLogout(e) {
        e.preventDefault();

        try {
            const resposta = await fetch(`${apiUrl}/logout`, {
                method: "POST",
                credentials: "include"
            });

            const resultado = await resposta.json();

            if (!resposta.ok) {
                throw new Error(resultado.erro || "Erro ao sair.");
            }

            window.location.href = "login.html";
        } catch (erro) {
            console.error("Erro ao fazer logout:", erro);
            alert("Não foi possível encerrar a sessão.");
        }
    }

    document.querySelectorAll(".nav-logout").forEach((botao) => {
        botao.addEventListener("click", fazerLogout);
    });

    const linkLogin = document.querySelector(".nav-login");

    if (linkLogin) {
        fetch(`${apiUrl}/sessao`, {
            method: "GET",
            credentials: "include"
        }).then((resposta) => {
            if (resposta.ok) {
                linkLogin.textContent = "Sair";
                linkLogin.href = "#";
                linkLogin.classList.remove("nav-login");
                linkLogin.classList.add("nav-logout");
                linkLogin.addEventListener("click", fazerLogout);
            }
        }).catch(() => {
            // O restante da página continua disponível sem o backend.
        });
    }


    // ==========================================
    // 2. CADASTRO DE PRODUTO
    // ==========================================

    const formCrud = document.getElementById("form-crud");
    const voiceStatus = document.getElementById("voice-status");
    const SpeechRecognition = window.SpeechRecognition ||
        window.webkitSpeechRecognition;
    let botaoAudioAtivo = null;
    const nomesCategorias = {
        2: "Frutas",
        3: "Verduras",
        4: "Legumes",
        5: "Raízes",
        6: "Grãos",
        7: "Temperos",
        8: "Hortaliças",
        9: "Derivados",
        10: "Orgânicos",
        11: "Artesanais"
    };

    function atualizarVoiceStatus(mensagem) {
        if (voiceStatus) {
            voiceStatus.textContent = mensagem;
        }
    }

    function normalizarPreco(transcricao) {
        const texto = transcricao
            .toLowerCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .replace(/[,.](?=\d)/g, ".")
            .replace(/\s+/g, " ")
            .trim();
        const textoSemPrefixo = texto.replace(
            /^(?:o )?(?:preco|valor)(?:\s+(?:e|de))?\s+/,
            ""
        );
        const valorDireto = textoSemPrefixo.match(
            /^(\d+)(?:[,.](\d{1,2}))?$/
        );

        if (valorDireto) {
            return `${valorDireto[1]}${valorDireto[2] ? `.${valorDireto[2]}` : ""}`;
        }

        function converterPalavrasParaNumero(textoNumerico) {
            const numeros = {
                zero: 0,
                um: 1,
                uma: 1,
                dois: 2,
                duas: 2,
                três: 3,
                tres: 3,
                quatro: 4,
                cinco: 5,
                seis: 6,
                sete: 7,
                oito: 8,
                nove: 9,
                dez: 10,
                onze: 11,
                doze: 12,
                treze: 13,
                quatorze: 14,
                catorze: 14,
                quinze: 15,
                dezesseis: 16,
                dezessete: 17,
                dezoito: 18,
                dezenove: 19,
                vinte: 20,
                trinta: 30,
                quarenta: 40,
                cinquenta: 50,
                sessenta: 60,
                setenta: 70,
                oitenta: 80,
                noventa: 90,
                cem: 100,
                cento: 100,
                duzentos: 200,
                trezentos: 300,
                quatrocentos: 400,
                quinhentos: 500,
                seiscentos: 600,
                setecentos: 700,
                oitocentos: 800,
                novecentos: 900
            };

            const partes = textoNumerico
                .replace(/\be\b/g, "")
                .split(/\s+/)
                .filter(Boolean);
            let total = 0;

            partes.forEach((parte) => {
                if (/^\d+$/.test(parte)) {
                    total += Number(parte);
                } else {
                    total += numeros[parte] ?? 0;
                }
            });

            return total;
        }

        const partesComUnidade = textoSemPrefixo.match(
            /^(.+?)\s+reais?(?:\s+e\s+(.+?)(?:\s+centavos?)?)?$/
        );

        if (partesComUnidade) {
            const reais = converterPalavrasParaNumero(partesComUnidade[1]);
            const centavos = converterPalavrasParaNumero(
                partesComUnidade[2] || "zero"
            );

            if (reais > 0) {
                return `${reais}.${String(centavos).padStart(2, "0")}`;
            }
        }

        const valor = converterPalavrasParaNumero(textoSemPrefixo);

        return valor > 0 ? String(valor) : "";
    }

    function iniciarDitado(botao) {
        const campo = document.getElementById(
            botao.dataset.dictationTarget
        );

        if (!campo) {
            return;
        }

        if (!SpeechRecognition) {
            atualizarVoiceStatus(
                "Seu navegador não oferece reconhecimento de voz. Use Chrome ou Edge."
            );
            return;
        }

        const reconhecimento = new SpeechRecognition();
        reconhecimento.lang = "pt-BR";
        reconhecimento.interimResults = false;
        reconhecimento.continuous = false;

        botao.setAttribute("aria-pressed", "true");
        atualizarVoiceStatus("Ouvindo... fale o conteúdo do campo.");

        reconhecimento.onresult = (evento) => {
            const transcricao = evento.results[0][0].transcript.trim();

            campo.value = campo.id === "preco"
                ? normalizarPreco(transcricao)
                : transcricao;

            campo.dispatchEvent(new Event("input", { bubbles: true }));
            atualizarVoiceStatus(
                `Transcrição adicionada ao campo ${campo.id}.`
            );
        };

        reconhecimento.onerror = (evento) => {
            const mensagens = {
                "not-allowed": "Permissão para usar o microfone foi negada.",
                "no-speech": "Nenhuma fala foi detectada. Tente novamente.",
                "audio-capture": "Não foi possível acessar o microfone."
            };

            atualizarVoiceStatus(
                mensagens[evento.error] ||
                "Não foi possível reconhecer a fala."
            );
        };

        reconhecimento.onend = () => {
            botao.setAttribute("aria-pressed", "false");
        };

        reconhecimento.start();
    }

    function obterTextoConteudo(botao) {
        const campo = document.getElementById(
            botao.dataset.speechTarget
        );

        if (!campo) {
            return "";
        }

        let texto = "";

        if (campo.tagName === "SELECT") {
            texto = campo.options[campo.selectedIndex]?.text || "";
        } else {
            texto = campo.value;
        }

        const rotulo = botao.dataset.speechLabel || campo.id;
        const mensagem = texto
            ? `${rotulo}: ${texto}`
            : `${rotulo}: conteúdo vazio`;

        return mensagem;
    }

    async function falarTexto(texto, aguardar = false) {
        if (!("speechSynthesis" in window)) {
            atualizarVoiceStatus(
                "Seu navegador não oferece leitura por áudio."
            );
            return Promise.resolve();
        }

        window.speechSynthesis.cancel();
        const fala = new SpeechSynthesisUtterance(texto);
        fala.lang = "pt-BR";
        atualizarVoiceStatus(`Lendo: ${texto}`);

        if (!aguardar) {
            window.speechSynthesis.speak(fala);
            return;
        }

        return new Promise((resolve) => {
            const tempoLimite = setTimeout(resolve, 10000);

            fala.onend = () => {
                clearTimeout(tempoLimite);
                resolve();
            };

            fala.onerror = () => {
                clearTimeout(tempoLimite);
                resolve();
            };

            window.speechSynthesis.speak(fala);
        });
    }

    function restaurarBotaoAudio(botao) {
        if (!botao) return;

        botao.setAttribute("aria-pressed", "false");
        botao.setAttribute(
            "aria-label",
            botao.dataset.speechOriginalLabel || "Ouvir"
        );
        botao.innerHTML =
            botao.dataset.speechOriginalText || "🔊 Ouvir";
    }

    function alternarAudio(botao, texto) {
        if (!botao) return;

        if (!("speechSynthesis" in window)) {
            atualizarVoiceStatus(
                "Seu navegador não oferece leitura por áudio."
            );
            return;
        }

        if (botaoAudioAtivo === botao) {
            window.speechSynthesis.cancel();
            restaurarBotaoAudio(botao);
            botaoAudioAtivo = null;
            atualizarVoiceStatus("Áudio interrompido.");
            return;
        }

        if (botaoAudioAtivo) {
            window.speechSynthesis.cancel();
            restaurarBotaoAudio(botaoAudioAtivo);
        }

        botaoAudioAtivo = botao;
        botao.dataset.speechOriginalLabel ??=
            botao.getAttribute("aria-label") || "Ouvir";
        botao.dataset.speechOriginalText ??= botao.innerHTML;
        botao.setAttribute("aria-pressed", "true");
        botao.setAttribute("aria-label", "Parar áudio");
        botao.innerHTML = "⏹ Parar áudio";

        const fala = new SpeechSynthesisUtterance(texto);
        fala.lang = "pt-BR";
        fala.onend = () => {
            restaurarBotaoAudio(botao);
            if (botaoAudioAtivo === botao) {
                botaoAudioAtivo = null;
            }
        };
        fala.onerror = () => {
            restaurarBotaoAudio(botao);
            if (botaoAudioAtivo === botao) {
                botaoAudioAtivo = null;
            }
        };

        window.speechSynthesis.speak(fala);
        atualizarVoiceStatus(`Lendo: ${texto}`);
    }

    window.falarTexto = falarTexto;

    function falarRelatorio(evento) {
        const lerValor = (id) =>
            document.getElementById(id)?.textContent.trim() || "não informado";
        const categorias = document
            .getElementById("relatorio-categorias-lista")
            ?.textContent
            .replace(/\s+/g, " ")
            .trim();

        const partes = [
            "Meu relatório.",
            `Produtos cadastrados: ${lerValor("relatorio-produtos")}.`,
            `Categorias utilizadas: ${lerValor("relatorio-categorias")}.`,
            `Produção registrada: ${lerValor("relatorio-producao")}.`,
            `Valor médio dos produtos: ${lerValor("relatorio-preco-medio")}.`,
            `Última colheita: ${lerValor("relatorio-ultima-colheita")}.`,
            `Registros: ${lerValor("relatorio-registros")}.`,
            `Quantidade total: ${lerValor("relatorio-quantidade-total")}.`
        ];

        if (categorias) {
            partes.push(`Produtos por categoria: ${categorias}.`);
        }

        alternarAudio(
            evento.currentTarget,
            partes.join(" ")
        );
    }

    document.querySelectorAll("[data-dictation-target]").forEach((botao) => {
        botao.addEventListener("click", () => iniciarDitado(botao));
    });

    document.querySelectorAll("[data-speech-target]").forEach((botao) => {
        botao.addEventListener("click", () => {
            alternarAudio(botao, obterTextoConteudo(botao));
        });
    });

    document.querySelectorAll("[data-speech-report]").forEach((botao) => {
        botao.addEventListener("click", falarRelatorio);
    });

    function lerImagemComoDataUrl(arquivo) {
        return new Promise((resolve, reject) => {
            const leitor = new FileReader();

            leitor.onload = () => resolve(leitor.result);
            leitor.onerror = () => reject(new Error("Não foi possível ler a imagem."));
            leitor.readAsDataURL(arquivo);
        });
    }

    if (formCrud) {
        formCrud.addEventListener("submit", async (e) => {
            e.preventDefault();

            const titulo = document
                .getElementById("titulo")
                .value
                .trim();

            const categoria = document
                .getElementById("categoria")
                .value;

            const preco = document
                .getElementById("preco")
                .value;

            const descricao = document
                .getElementById("descricao")
                .value
                .trim();

            const imagemArquivo = document
                .getElementById("imagem")
                .files[0];

            try {
                const itemId = document
                    .getElementById("item-id")
                    .value;

                const imagem = imagemArquivo
                    ? await lerImagemComoDataUrl(imagemArquivo)
                    : null;

                const resposta = await fetch(
                    itemId
                        ? `${apiUrl}/produtos/${itemId}`
                        : `${apiUrl}/produtos`,
                    {
                        method: itemId ? "PUT" : "POST",
                        credentials: "include",
                        headers: {
                            "Content-Type": "application/json"
                        },

                        // Envia o cookie da sessão
                        credentials: "include",

                        body: JSON.stringify({
                            id_categoria: Number(categoria),
                            nome: titulo,
                            descricao: descricao,
                            preco: Number(preco),
                            unidade_medida: "unidade",
                            imagem
                        })
                    }
                );

                const resultado = await resposta.json();

                if (!resposta.ok) {
                    alert(
                        resultado.erro ||
                        "Erro ao cadastrar produto."
                    );
                    return;
                }

                alert(
                    itemId
                        ? "Produto atualizado com sucesso!"
                        : "Produto cadastrado com sucesso!"
                );

                // Limpa o formulário
                formCrud.reset();
                document.getElementById("item-id").value = "";
                document.getElementById("form-title").textContent =
                    "Cadastrar Novo Produto / Serviço";
                document.querySelector("#form-crud button[type='submit']")
                    .textContent = "Salvar Item";

                // Atualiza a lista de produtos
                carregarProdutos();

            } catch (erro) {
                console.error(
                    "Erro ao cadastrar produto:",
                    erro
                );

                alert(
                    "Não foi possível conectar com o servidor."
                );
            }
        });
    }


    // ==========================================
    // 3. CARREGAR MEUS PRODUTOS
    // ==========================================

    async function carregarProdutos() {
        try {
            const resposta = await fetch(
                `${apiUrl}/meus-produtos`,
                {
                    method: "GET",
                    credentials: "include"
                }
            );

            if (!resposta.ok) {
                const resultado = await resposta.json();

                throw new Error(
                    resultado.erro ||
                    "Erro ao buscar seus produtos."
                );
            }

            const produtos = await resposta.json();

            const seletorProducao = document.getElementById("producao-produto");
            if (seletorProducao) {
                seletorProducao.innerHTML = '<option value="">Selecione um produto</option>';
                produtos.forEach((produto) => {
                    const opcao = document.createElement("option");
                    opcao.value = produto.id_produto;
                    opcao.textContent = `${produto.nome}${produto.unidade_medida ? ` (${produto.unidade_medida})` : ""}`;
                    seletorProducao.appendChild(opcao);
                });
            }

            console.log(
                "Meus produtos recebidos da API:",
                produtos
            );

            atualizarRelatorio(produtos);
            carregarResumoProducaoPorCategoria();
            carregarResumoProducao();
            carregarProducoes();

            const listaItens =
                document.getElementById("lista-itens");

            if (!listaItens) {
                return;
            }

            listaItens.innerHTML = "";

            produtos.forEach((produto) => {
                const linha =
                    document.createElement("tr");
                const nomeCategoria =
                    nomesCategorias[String(produto.id_categoria)] ||
                    `Categoria ${produto.id_categoria}`;
                const textoProduto = [
                    `Produto: ${produto.nome || "sem nome"}`,
                    `Categoria: ${nomeCategoria}`,
                    `Preço: R$ ${Number(produto.preco || 0).toFixed(2).replace(".", ",")}`,
                    `Descrição: ${produto.descricao || "não informada"}`,
                    "Ações disponíveis: editar, excluir e ouvir."
                ].join(". ");

                const imagemHtml = produto.imagem
                    ? `<a href="${produto.imagem}" target="_blank" rel="noopener noreferrer" title="Abrir imagem em nova aba">
                            <img src="${produto.imagem}" alt="Imagem de ${produto.nome}" class="imagem-anuncio">
                       </a>`
                    : "<span class=\"sem-imagem\">Sem imagem</span>";

                linha.innerHTML = `
                    <td>
                        ${imagemHtml}
                    </td>

                    <td>
                        ${produto.nome}
                    </td>

                    <td>
                        ${escaparHtml(nomeCategoria)}
                    </td>

                    <td>
                        R$ ${Number(produto.preco || 0).toFixed(2).replace(".", ",")}
                    </td>

                    <td>
                        <button
                            type="button"
                            class="btn-editar"
                            data-id="${produto.id_produto}"
                            aria-label="Editar produto ${escaparHtml(produto.nome)}">
                            Editar
                        </button>

                        <button
                            type="button"
                            class="btn-excluir"
                            data-id="${produto.id_produto}"
                            aria-label="Excluir produto ${escaparHtml(produto.nome)}">
                            Excluir
                        </button>

                        <button
                            type="button"
                            class="voice-button btn-ouvir-produto"
                            data-speech-text="${escaparHtml(textoProduto)}"
                            data-speech-aria-label="Ouvir informações do produto ${escaparHtml(produto.nome)}"
                            aria-label="Ouvir informações do produto ${escaparHtml(produto.nome)}"
                            aria-pressed="false"
                        >
                            🔊 Ouvir
                        </button>
                    </td>
                `;

                listaItens.appendChild(linha);
            });

            document.querySelectorAll(".btn-excluir").forEach((botao) => {
                botao.addEventListener("click", () => {
                    const id_produto = botao.dataset.id;
                    excluirProduto(id_produto);
                });
            });

            document.querySelectorAll(".btn-editar").forEach((botao) => {
                botao.addEventListener("click", () => {
                    const produto = produtos.find((item) =>
                        String(item.id_produto) === botao.dataset.id
                    );

                    if (produto) {
                        editarProduto(produto);
                    }
                });
            });

            document.querySelectorAll(".btn-ouvir-produto").forEach((botao) => {
                botao.addEventListener("click", () => {
                    alternarAudio(botao, botao.dataset.speechText);
                });
            });

        } catch (erro) {
            console.error(
                "Erro ao carregar meus produtos:",
                erro
            );

            const listaItens =
                document.getElementById("lista-itens");

            if (listaItens) {
                listaItens.innerHTML = `
                    <tr>
                        <td colspan="5">
                            Não foi possível carregar seus produtos.
                        </td>
                    </tr>
                `;
            }
        }
    }

    function editarProduto(produto) {
        const formulario = document.getElementById("form-crud");

        if (!formulario) {
            return;
        }

        document.getElementById("item-id").value = produto.id_produto;
        document.getElementById("titulo").value = produto.nome || "";
        document.getElementById("categoria").value = produto.id_categoria || "";
        document.getElementById("preco").value = produto.preco || "";
        document.getElementById("descricao").value = produto.descricao || "";
        document.getElementById("form-title").textContent =
            "Editar Produto / Serviço";
        document.querySelector("#form-crud button[type='submit']")
            .textContent = "Atualizar Item";

        formulario.scrollIntoView({ behavior: "smooth", block: "start" });
    }

    function atualizarRelatorio(produtos) {
        const totalProdutos = produtos.length;
        const categorias = new Map();
        const unidades = new Map();
        produtos.forEach((produto) => {
            const categoria = String(produto.id_categoria);
            const unidade = produto.unidade_medida || "Não informada";

            categorias.set(categoria, (categorias.get(categoria) || 0) + 1);
            unidades.set(unidade, (unidades.get(unidade) || 0) + 1);
        });

        const precoMedio = totalProdutos > 0
            ? produtos.reduce((total, produto) =>
                total + Number(produto.preco || 0), 0
            ) / totalProdutos
            : 0;

        const elementoProdutos = document.getElementById("relatorio-produtos");
        const elementoCategorias = document.getElementById("relatorio-categorias");
        const elementoPrecoMedio = document.getElementById("relatorio-preco-medio");
        const listaCategorias = document.getElementById("relatorio-categorias-lista");
        const elementoStatus = document.getElementById("relatorio-status");

        if (elementoProdutos) {
            elementoProdutos.textContent = totalProdutos;
        }

        if (elementoCategorias) {
            elementoCategorias.textContent = categorias.size;
        }

        if (elementoPrecoMedio) {
            elementoPrecoMedio.textContent = totalProdutos > 0
                ? `R$ ${precoMedio.toFixed(2).replace(".", ",")}`
                : "R$ 0,00";
        }

        if (elementoStatus) {
            elementoStatus.textContent = "Dados atualizados";
        }

        if (listaCategorias) {
            if (categorias.size === 0) {
                listaCategorias.innerHTML = `
                    <div class="relatorio-vazio">
                        <span>📊</span>
                        <p>Nenhum produto cadastrado.</p>
                    </div>
                `;
            } else {
                listaCategorias.innerHTML = Array.from(categorias.entries())
                    .map(([categoria, quantidade]) => {
                        const percentual = (quantidade / totalProdutos) * 100;
                        const nome = nomesCategorias[categoria] || `Categoria ${categoria}`;

                        return `
                            <div class="categoria-relatorio">
                                <div>
                                    <span>${nome}</span>
                                    <strong>${quantidade}</strong>
                                </div>
                                <div class="categoria-barra">
                                    <span style="width: ${percentual}%"></span>
                                </div>
                            </div>
                        `;
                    })
                    .join("");
            }
        }

        const unidadeMaisUtilizada = Array.from(unidades.entries())
            .sort((a, b) => b[1] - a[1])[0]?.[0];

        const elementoUnidade = document.getElementById("relatorio-unidade");

        if (elementoUnidade && unidadeMaisUtilizada) {
            elementoUnidade.textContent = unidadeMaisUtilizada;
        }
    }

    function exibirResumoProducao(resumo) {
        const ultimaColheita = document.getElementById("relatorio-ultima-colheita");
        const registros = document.getElementById("relatorio-registros");
        const producao = document.getElementById("relatorio-producao");
        const quantidadeTotal = document.getElementById("relatorio-quantidade-total");

        if (ultimaColheita) {
            ultimaColheita.textContent = resumo.ultima_colheita
                ? resumo.ultima_colheita.split("T")[0].split("-").reverse().join("/")
                : "Não informada";
        }

        if (registros) {
            registros.textContent = resumo.total_registros ?? 0;
        }

        if (producao) {
            producao.textContent = resumo.total_registros ?? 0;
        }

        if (quantidadeTotal) {
            quantidadeTotal.textContent = `${Number(resumo.quantidade_total || 0).toFixed(2)} ${resumo.unidade_mais_utilizada || "unidades"}`;
        }
    }

    async function carregarResumoProducaoPorCategoria() {
        const listaCategorias = document.getElementById("relatorio-categorias-lista");
        const elementoCategorias = document.getElementById("relatorio-categorias");

        if (!listaCategorias) return;

        try {
            const resposta = await fetch(`${apiUrl}/producoes/resumo-categorias`, {
                method: "GET",
                credentials: "include"
            });
            const resumo = await resposta.json();

            if (!resposta.ok) {
                throw new Error(resumo.erro || "Erro ao buscar categorias.");
            }

            const totalProdutos = resumo.reduce((total, categoria) =>
                total + Number(categoria.quantidade_produtos), 0
            );

            if (elementoCategorias) {
                elementoCategorias.textContent = resumo.filter((item) =>
                    Number(item.quantidade_produtos) > 0
                ).length;
            }

            listaCategorias.innerHTML = resumo.every((item) =>
                Number(item.quantidade_produtos) === 0
            )
                ? `<div class="relatorio-vazio"><span>📊</span><p>Nenhum produto cadastrado.</p></div>`
                : resumo.map((item) => {
                    const quantidade = Number(item.quantidade_produtos);
                    const percentual = totalProdutos > 0
                        ? (quantidade / totalProdutos) * 100
                        : 0;

                    return `
                        <div class="categoria-relatorio">
                            <div>
                                <span>${escaparHtml(item.categoria)}</span>
                                <strong>${quantidade}</strong>
                            </div>
                            <div class="categoria-barra">
                                <span style="width: ${percentual}%"></span>
                            </div>
                        </div>
                    `;
                }).join("");
        } catch (erro) {
            console.error("Erro ao carregar resumo por categoria:", erro);
        }
    }

    async function carregarResumoProducao() {
        if (!document.getElementById("form-resumo-producao")) {
            return;
        }

        try {
            const resposta = await fetch(`${apiUrl}/producoes/resumo`, {
                method: "GET",
                credentials: "include"
            });

            if (!resposta.ok) {
                return;
            }

            exibirResumoProducao(await resposta.json());
        } catch (erro) {
            console.error("Erro ao carregar resumo da produção:", erro);
        }
    }

    async function carregarProducoes() {
        const lista = document.getElementById("lista-producoes");
        if (!lista) return;

        try {
            const resposta = await fetch(`${apiUrl}/producoes`, {
                method: "GET",
                credentials: "include"
            });

            if (!resposta.ok) return;

            const producoes = await resposta.json();
            lista.innerHTML = producoes.length === 0
                ? "<p>Nenhum registro de produção cadastrado.</p>"
                : `
                    <h4>Registros recentes</h4>
                    ${producoes.slice(0, 5).map((producao) => `
                        <div class="producao-registro">
                            <strong>${producao.produto}</strong>
                            <span>${Number(producao.quantidade).toFixed(2)} ${producao.unidade_medida || "unidades"}</span>
                            <small>${formatarDataColheita(producao.data_colheita)}</small>
                        </div>
                    `).join("")}
                `;
        } catch (erro) {
            console.error("Erro ao carregar registros de produção:", erro);
        }
    }

    function formatarDataColheita(data) {
        return data
            ? data.split("T")[0].split("-").reverse().join("/")
            : "Data não informada";
    }

    function escaparHtml(valor) {
        return String(valor ?? "")
            .replaceAll("&", "&amp;")
            .replaceAll("<", "&lt;")
            .replaceAll(">", "&gt;")
            .replaceAll('"', "&quot;")
            .replaceAll("'", "&#039;");
    }

    async function abrirHistoricoColheitas() {
        const modal = document.getElementById("modal-historico-colheitas");
        const lista = document.getElementById("historico-colheitas-lista");
        const status = document.getElementById("historico-colheitas-status");

        if (!modal || !lista || !status) return;

        modal.hidden = false;
        document.body.classList.add("modal-aberto");
        window.scrollBy({
            top: -180,
            behavior: "smooth"
        });
        lista.innerHTML = "";
        status.textContent = "Carregando histórico...";

        try {
            const resposta = await fetch(`${apiUrl}/producoes`, {
                method: "GET",
                credentials: "include"
            });
            const producoes = await resposta.json();

            if (!resposta.ok) {
                throw new Error(producoes.erro || "Erro ao carregar histórico.");
            }

            status.textContent = `${producoes.length} registro(s) encontrado(s)`;
            lista.innerHTML = producoes.length === 0
                ? "<tr><td colspan=\"4\">Nenhuma colheita cadastrada.</td></tr>"
                : producoes.map((producao) => `
                    <tr>
                        <td>${escaparHtml(formatarDataColheita(producao.data_colheita))}</td>
                        <td>${escaparHtml(producao.produto)}</td>
                        <td>${escaparHtml(`${Number(producao.quantidade).toFixed(2)} ${producao.unidade_medida || "unidades"}`)}</td>
                        <td>${escaparHtml(producao.observacoes || "Sem observações")}</td>
                    </tr>
                `).join("");
        } catch (erro) {
            console.error("Erro ao carregar histórico de colheitas:", erro);
            status.textContent = erro.message || "Não foi possível carregar o histórico.";
        }
    }

    function fecharHistoricoColheitas() {
        const modal = document.getElementById("modal-historico-colheitas");

        if (!modal) return;

        modal.hidden = true;
        document.body.classList.remove("modal-aberto");
    }

    const botaoHistorico = document.getElementById("abrir-historico-colheitas");
    const botaoFecharHistorico = document.getElementById("fechar-historico-colheitas");
    const modalHistorico = document.getElementById("modal-historico-colheitas");

    botaoHistorico?.addEventListener("click", abrirHistoricoColheitas);
    botaoFecharHistorico?.addEventListener("click", fecharHistoricoColheitas);
    modalHistorico?.addEventListener("click", (evento) => {
        if (evento.target === modalHistorico) {
            fecharHistoricoColheitas();
        }
    });
    document.addEventListener("keydown", (evento) => {
        if (evento.key === "Escape") {
            fecharHistoricoColheitas();
        }
    });

    const formResumoProducao = document.getElementById("form-resumo-producao");

    if (formResumoProducao) {
        formResumoProducao.addEventListener("submit", async (e) => {
            e.preventDefault();

            try {
                const resposta = await fetch(`${apiUrl}/producoes`, {
                    method: "POST",
                    credentials: "include",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        id_produto: document.getElementById("producao-produto").value,
                        quantidade: document.getElementById("producao-quantidade").value,
                        data_colheita: document.getElementById("producao-data").value,
                        observacoes: document.getElementById("producao-observacoes").value.trim()
                    })
                });

                const resultado = await resposta.json();

                if (!resposta.ok) {
                    alert(resultado.erro || "Erro ao salvar resumo da produção.");
                    return;
                }

                exibirResumoProducao(resultado);
                formResumoProducao.reset();
                await carregarResumoProducao();
                await carregarProducoes();
                alert("Produção registrada com sucesso!");
            } catch (erro) {
                console.error("Erro ao salvar resumo da produção:", erro);
                alert("Não foi possível conectar com o servidor.");
            }
        });
    }

// Carrega os produtos somente se
// existir a tabela no HTML
if (document.getElementById("lista-itens")) {
    carregarProdutos();
}

// BOTÃO DE EXCLUIR PRODUTO

async function excluirProduto(id_produto) {
    const mensagemConfirmacao =
        "Tem certeza que deseja excluir este produto?";

    await window.falarTexto(mensagemConfirmacao, true);

    const confirmar = confirm(mensagemConfirmacao);

    if (!confirmar) {
        return;
    }

    try {
        const resposta = await fetch(
            `${apiUrl}/produtos/${id_produto}`,
            {
                method: "DELETE",
                credentials: "include"
            }
        );

        const resultado = await resposta.json();

        if (!resposta.ok) {
            alert(
                resultado.erro ||
                "Erro ao excluir produto."
            );
            return;
        }

        alert("Produto excluído com sucesso!");

        // Atualiza a tabela depois da exclusão
        carregarProdutos();

    } catch (erro) {
        console.error(
            "Erro ao excluir produto:",
            erro
        );

        alert(
            "Não foi possível conectar com o servidor."
        );
    }
}

    // ==========================================
    // 4. VALIDAÇÃO DO FORMULÁRIO DE CONTATO
    // ==========================================

    const formContato =
        document.getElementById("contatoForm");

    if (formContato) {

        const campoNome =
            document.getElementById("name");

        const campoEmail =
            document.getElementById("email");

        const campoMensagem =
            document.getElementById("message");


        // Cria mensagem de erro abaixo do campo
        function mostrarErro(campo, mensagem) {

            campo.classList.add("campo-invalido");

            let mensagemErro =
                campo.parentElement.querySelector(
                    `.mensagem-erro[data-campo="${campo.id}"]`
                );

            if (!mensagemErro) {

                mensagemErro =
                    document.createElement("small");

                mensagemErro.classList.add(
                    "mensagem-erro"
                );

                mensagemErro.dataset.campo =
                    campo.id;

                campo.insertAdjacentElement(
                    "afterend",
                    mensagemErro
                );
            }

            mensagemErro.textContent =
                mensagem;
        }


        // Remove mensagem de erro
        function removerErro(campo) {

            campo.classList.remove(
                "campo-invalido"
            );

            const mensagemErro =
                campo.parentElement.querySelector(
                    `.mensagem-erro[data-campo="${campo.id}"]`
                );

            if (mensagemErro) {
                mensagemErro.remove();
            }
        }


        // Envio do formulário
        formContato.addEventListener(
            "submit",
            async (e) => {

                e.preventDefault();

                let formularioValido = true;

                const nome =
                    campoNome.value.trim();

                const email =
                    campoEmail.value.trim();

                const mensagem =
                    campoMensagem.value.trim();


                // Limpa erros anteriores
                removerErro(campoNome);
                removerErro(campoEmail);
                removerErro(campoMensagem);


                // Validação do nome
                if (nome === "") {

                    mostrarErro(
                        campoNome,
                        "Por favor, informe seu nome."
                    );

                    formularioValido = false;

                } else if (nome.length < 3) {

                    mostrarErro(
                        campoNome,
                        "O nome deve ter pelo menos 3 caracteres."
                    );

                    formularioValido = false;
                }


                // Validação do e-mail
                const formatoEmail =
                    /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

                if (email === "") {

                    mostrarErro(
                        campoEmail,
                        "Por favor, informe seu e-mail."
                    );

                    formularioValido = false;

                } else if (!formatoEmail.test(email)) {

                    mostrarErro(
                        campoEmail,
                        "Digite um e-mail válido. Exemplo: nome@email.com"
                    );

                    formularioValido = false;
                }


                // Validação da mensagem
                if (mensagem === "") {

                    mostrarErro(
                        campoMensagem,
                        "Por favor, escreva uma mensagem."
                    );

                    formularioValido = false;

                } else if (mensagem.length < 10) {

                    mostrarErro(
                        campoMensagem,
                        "A mensagem deve ter pelo menos 10 caracteres."
                    );

                    formularioValido = false;
                }


                // Se houver erro, para aqui
                if (!formularioValido) {
                    return;
                }


                // Envia para o backend
                try {

                    const resposta = await fetch(
                        `${apiUrl}/contato`,
                        {
                            method: "POST",

                            headers: {
                                "Content-Type":
                                    "application/json"
                            },

                            body: JSON.stringify({
                                nome: nome,
                                email: email,
                                mensagem: mensagem
                            })
                        }
                    );

                    const resultado =
                        await resposta.json();


                    if (!resposta.ok) {

                        alert(
                            resultado.erros
                                ? resultado.erros.join("\n")
                                : "Erro ao enviar mensagem."
                        );

                        return;
                    }


                    alert(
                        resultado.mensagem
                    );

                    formContato.reset();

                } catch (erro) {

                    console.error(
                        "Erro ao enviar formulário:",
                        erro
                    );

                    alert(
                        "Não foi possível enviar a mensagem. Verifique se o servidor está funcionando."
                    );
                }
            }
        );


        // Remove erro do nome enquanto corrige
        campoNome.addEventListener(
            "input",
            () => {

                if (
                    campoNome.value.trim().length >= 3
                ) {
                    removerErro(campoNome);
                }
            }
        );


        // Remove erro do e-mail enquanto corrige
        campoEmail.addEventListener(
            "input",
            () => {

                const formatoEmail =
                    /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

                if (
                    formatoEmail.test(
                        campoEmail.value.trim()
                    )
                ) {
                    removerErro(campoEmail);
                }
            }
        );


        // Remove erro da mensagem enquanto corrige
        campoMensagem.addEventListener(
            "input",
            () => {

                if (
                    campoMensagem.value.trim().length >= 10
                ) {
                    removerErro(campoMensagem);
                }
            }
        );
    }


    // ==========================================
    // 5. ALTERNÂNCIA ENTRE LOGIN E CADASTRO
    // ==========================================

    const tabLogin =
        document.getElementById("tab-login");

    const tabCadastro =
        document.getElementById("tab-cadastro");

    const formLogin =
        document.getElementById("form-login");

    const formCadastro =
        document.getElementById("form-cadastro");

    const camposEnderecoProdutor =
        document.getElementById("campos-endereco-produtor");

    const cadCidade =
        document.getElementById("cad-cidade");

    const cadEstado =
        document.getElementById("cad-estado");

    const cadEndereco =
        document.getElementById("cad-endereco");


    function atualizarCamposEnderecoProdutor() {
        if (!camposEnderecoProdutor) return;

        const tipoUsuario = document.querySelector(
            'input[name="tipo-usuario"]:checked'
        )?.value;
        const mostrar = tipoUsuario === "produtor";

        camposEnderecoProdutor.hidden = !mostrar;
        [cadCidade, cadEstado, cadEndereco].forEach((campo) => {
            if (campo) campo.required = mostrar;
        });
    }


    document.querySelectorAll(
        'input[name="tipo-usuario"]'
    ).forEach((opcao) => {
        opcao.addEventListener("change", atualizarCamposEnderecoProdutor);
    });


    if (
        tabLogin &&
        tabCadastro &&
        formLogin &&
        formCadastro
    ) {

        tabLogin.addEventListener(
            "click",
            () => {

                tabLogin.classList.add("active");

                tabCadastro.classList.remove(
                    "active"
                );

                formLogin.classList.remove(
                    "hidden"
                );

                formCadastro.classList.add(
                    "hidden"
                );
            }
        );


        tabCadastro.addEventListener(
            "click",
            () => {

                tabCadastro.classList.add(
                    "active"
                );

                tabLogin.classList.remove(
                    "active"
                );

                formCadastro.classList.remove(
                    "hidden"
                );

                formLogin.classList.add(
                    "hidden"
                );
            }
        );
    }


    // ==========================================
    // 6. LOGIN DO USUÁRIO
    // ==========================================

    if (formLogin) {

        formLogin.addEventListener(
            "submit",
            async (e) => {

                e.preventDefault();


                // Pega o e-mail
                const email =
                    document
                        .getElementById("login-email")
                        .value
                        .trim();


                // Pega a senha
                const senha =
                    document
                        .getElementById("login-senha")
                        .value;


                // Pega o tipo de usuário
                const tipoUsuario =
                    document.querySelector(
                        'input[name="tipo-login"]:checked'
                    )?.value;

                // Verifica se escolheu o tipo
                if (!tipoUsuario) {

                    alert(
                        "Selecione se você deseja entrar como consumidor ou produtor."
                    );

                    return;
                }

                try {

                    // Envia os dados para o backend
                    const resposta =
                        await fetch(
                            `${apiUrl}/login`,
                            {
                                method: "POST",

                                headers: {
                                    "Content-Type":
                                        "application/json"
                                },

                                // Permite receber e salvar
                                // o cookie da sessão
                                credentials: "include",

                                body: JSON.stringify({
                                    email: email,
                                    senha: senha,
                                    tipoUsuario: tipoUsuario
                                })
                            }
                        );


                    const resultado =
                        await resposta.json();


                    // Se houver erro
                    if (!resposta.ok) {

                        alert(
                            resultado.erro ||
                            "Erro ao realizar login."
                        );

                        return;
                    }


                    // Login realizado
                    alert(
                        resultado.mensagem
                    );


                    // Mostra no console
                    console.log(
                        "Usuário logado:",
                        resultado.usuario
                    );

                    console.log(
                        "Tipo de usuário:",
                        resultado.tipoUsuario
                    );


                    // Vai para o perfil
                    window.location.href =
                        "perfil.html";


                } catch (erro) {

                    console.error(
                        "Erro ao fazer login:",
                        erro
                    );

                    alert(
                        "Não foi possível conectar com o servidor."
                    );
                }
            }
        );
    }


    // ==========================================
    // 7. CADASTRO DO USUÁRIO
    // ==========================================

    if (formCadastro) {

        formCadastro.addEventListener(
            "submit",
            async (e) => {

                e.preventDefault();


                const nome =
                    document
                        .getElementById("cad-nome")
                        .value
                        .trim();


                const email =
                    document
                        .getElementById("cad-email")
                        .value
                        .trim();


                const senha =
                    document
                        .getElementById("cad-senha")
                        .value;


                const tipoUsuario =
                    document.querySelector(
                        'input[name="tipo-usuario"]:checked'
                    )?.value;


                console.log(
                    "Tipo de usuário escolhido:",
                    tipoUsuario
                );


                // Validação da senha
                if (senha.length < 6) {

                    alert(
                        "A senha deve ter no mínimo 6 caracteres."
                    );

                    return;
                }


                // Verifica o tipo de usuário
                if (!tipoUsuario) {

                    alert(
                        "Selecione se você deseja se cadastrar como consumidor ou produtor."
                    );

                    return;
                }


                try {

                    // Define a rota conforme o tipo
                    const urlCadastro =
                        tipoUsuario === "produtor"
                            ? `${apiUrl}/produtores`
                            : `${apiUrl}/consumidores`;


                    // Envia para o backend
                    const resposta =
                        await fetch(
                            urlCadastro,
                            {
                                method: "POST",

                                headers: {
                                    "Content-Type":
                                        "application/json"
                                },

                                body: JSON.stringify({
                                    nome: nome,
                                    email: email,
                                    senha: senha,
                                    ...(tipoUsuario === "produtor"
                                        ? { cidade, estado, endereco }
                                        : {})
                                })
                            }
                        );


                    const resultado =
                        await resposta.json();


                    // Se houver erro
                    if (!resposta.ok) {

                        alert(
                            resultado.erro ||
                            "Erro ao cadastrar usuário."
                        );

                        return;
                    }


                    // Cadastro realizado
                    alert(
                        resultado.mensagem
                    );


                    // Limpa o formulário
                    formCadastro.reset();


                    // Volta para login
                    tabLogin.click();


                } catch (erro) {

                    console.error(
                        "Erro ao cadastrar:",
                        erro
                    );

                    alert(
                        "Não foi possível conectar com o servidor."
                    );
                }
            }
        );
    }


    // ==========================================
    // 8. CARREGAR INFORMAÇÕES DO PERFIL
    // ==========================================

    const userName =
        document.getElementById("user-name");

    const userEmail =
        document.getElementById("user-email");

    const userPhone =
        document.getElementById("user-phone");

    const userAddress =
        document.getElementById("user-address");

    const perfilEnderecoResumo =
        document.getElementById("perfil-endereco-resumo");

    const perfilEnderecoAviso =
        document.getElementById("perfil-endereco-aviso");

    const perfilVisualizacao =
        document.getElementById("perfil-visualizacao");

    const editarPerfil =
        document.getElementById("editar-perfil");

    const excluirPerfil =
        document.getElementById("excluir-perfil");

    const formPerfil =
        document.getElementById("form-perfil");

    const perfilNome =
        document.getElementById("perfil-nome");

    const perfilEmail =
        document.getElementById("perfil-email");

    const perfilTelefone =
        document.getElementById("perfil-telefone");

    const perfilEnderecoProdutor =
        document.getElementById("perfil-endereco-produtor");

    const perfilCidade =
        document.getElementById("perfil-cidade");

    const perfilEstado =
        document.getElementById("perfil-estado");

    const perfilEndereco =
        document.getElementById("perfil-endereco");

    const perfilStatus =
        document.getElementById("perfil-status");

    const cancelarPerfil =
        document.getElementById("cancelar-perfil");

    const profileType =
        document.getElementById("profile-type");

    let dadosPerfil = null;

    const areaProdutor =
        document.getElementById("area-produtor");

    const areaConsumidor =
        document.getElementById("area-consumidor");

    const tituloPainel =
        document.getElementById("titulo-painel");

    const listaMeusPedidos =
        document.getElementById("lista-meus-pedidos");

    const meusPedidosStatus =
        document.getElementById("meus-pedidos-status");

    const listaPedidosProdutor =
        document.getElementById("lista-pedidos-produtor");

    const pedidosProdutorStatus =
        document.getElementById("pedidos-produtor-status");

    const modalChatPedido =
        document.getElementById("modal-chat-pedido");

    const chatPedidoTitulo =
        document.getElementById("chat-pedido-titulo");

    const chatPedidoMensagens =
        document.getElementById("chat-pedido-mensagens");

    const chatPedidoStatus =
        document.getElementById("chat-pedido-status");

    const formChatPedido =
        document.getElementById("form-chat-pedido");

    const chatPedidoMensagem =
        document.getElementById("chat-pedido-mensagem");

    let pedidoChatAtual = null;
    let tipoChatAtual = null;
    let pedidoChatCardAtual = null;


    function formatarMoedaPedido(valor) {
        return Number(valor || 0).toLocaleString("pt-BR", {
            style: "currency",
            currency: "BRL"
        });
    }


    function fecharChatPedido() {
        if (typeof modalChatPedido?.close === "function") {
            modalChatPedido.close();
        } else {
            modalChatPedido?.removeAttribute("open");
        }
    }


    async function carregarMensagensChat() {
        if (!pedidoChatAtual || !chatPedidoMensagens) return;

        chatPedidoStatus.textContent = "Carregando conversa...";
        chatPedidoMensagens.replaceChildren();

        try {
            const resposta = await fetch(
                `${apiUrl}/pedidos/${pedidoChatAtual}/chat`,
                {
                    credentials: "include"
                }
            );
            const mensagens = await resposta.json();

            if (!resposta.ok) {
                throw new Error(
                    mensagens.erro || "Não foi possível carregar o chat."
                );
            }

            if (mensagens.length === 0) {
                const vazio = document.createElement("p");
                vazio.className = "pedido-vazio";
                vazio.textContent =
                    "Nenhuma mensagem ainda. Inicie a conversa.";
                chatPedidoMensagens.append(vazio);
            } else {
                mensagens.forEach((mensagem) => {
                    const bloco = document.createElement("article");
                    bloco.className =
                        `chat-mensagem ${mensagem.remetente_tipo === tipoChatAtual
                            ? "propria"
                            : ""}`;

                    const autor = document.createElement("strong");
                    autor.textContent =
                        mensagem.remetente_tipo === "consumidor"
                            ? "Consumidor"
                            : "Produtor";

                    const texto = document.createElement("p");
                    texto.textContent = mensagem.mensagem;

                    const data = document.createElement("time");
                    data.dateTime = mensagem.data_contato;
                    data.textContent = mensagem.data_contato
                        ? new Date(mensagem.data_contato).toLocaleString(
                            "pt-BR"
                        )
                        : "";

                    bloco.append(autor, texto, data);
                    chatPedidoMensagens.append(bloco);
                });
            }

            chatPedidoStatus.textContent =
                `${mensagens.length} mensagem(ns).`;

            pedidoChatCardAtual?.querySelector(
                ".btn-chat-pedido"
            )?.classList.remove("tem-nova-mensagem");
            pedidoChatCardAtual?.querySelector(
                ".chat-notificacao"
            )?.remove();
            chatPedidoMensagens.scrollTop =
                chatPedidoMensagens.scrollHeight;
        } catch (erro) {
            console.error("Erro ao carregar chat:", erro);
            chatPedidoStatus.textContent = erro.message;
        }
    }


    function abrirChatPedido(pedido, tipoUsuario, card) {
        pedidoChatAtual = pedido.id_pedido;
        tipoChatAtual = tipoUsuario;
        pedidoChatCardAtual = card;
        chatPedidoTitulo.textContent =
            `Chat do pedido #${pedido.id_pedido}`;

        if (typeof modalChatPedido?.showModal === "function") {
            modalChatPedido.showModal();
        } else {
            modalChatPedido?.setAttribute("open", "");
        }

        carregarMensagensChat();
    }


    function criarTextoPedido(pedido, tipoUsuario) {
        const itens = (pedido.itens || [])
            .map((item) =>
                `${item.quantidade} ${item.unidade} de ${item.nome}`
            )
            .join(", ");
        const status = pedido.status === "pronto"
            ? "pronto para retirada"
            : "sendo separado";
        const local = pedido.metodo_retirada === "ponto-coleta"
            ? `retirada no ponto de coleta ${pedido.endereco_retirada}`
            : `retirada com o produtor ${pedido.endereco_retirada}`;

        if (tipoUsuario === "produtor") {
            return `Pedido ${pedido.id_pedido} de ${pedido.consumidor}. ` +
                `Produtos: ${itens}. ${local}. Status: ${status}.`;
        }

        return `Pedido ${pedido.id_pedido} do produtor ${pedido.produtor}. ` +
            `Produtos: ${itens}. ${local}. Status: ${status}.`;
    }


    function criarCardPedido(pedido, tipoUsuario) {
        const card = document.createElement("article");
        card.className = "pedido-card";
        card.dataset.pedidoId = String(pedido.id_pedido);

        const pronto = pedido.status === "pronto";
        const local = pedido.metodo_retirada === "ponto-coleta"
            ? `Retirada no ponto de coleta ${pedido.endereco_retirada}`
            : `Retirada com o produtor ${pedido.endereco_retirada}`;
        const titulo = tipoUsuario === "produtor"
            ? `Pedido #${pedido.id_pedido} — ${pedido.consumidor}`
            : `Pedido #${pedido.id_pedido} — ${pedido.produtor}`;

        card.innerHTML = `
            <div class="pedido-card-cabecalho">
                <div>
                    <h3>${escaparHtml(titulo)}</h3>
                    <p>${pronto ? "Pedido pronto e embalado" : "Pedido sendo separado"}</p>
                </div>
                <span class="pedido-status ${pronto ? "pronto" : ""}">
                    ${pronto ? "Disponível para coleta" : "Sendo separado"}
                </span>
            </div>
            <div class="pedido-itens"></div>
            <p class="pedido-retirada">${escaparHtml(local)}</p>
            <p><strong>Total:</strong> ${formatarMoedaPedido(pedido.total)}</p>
            <div class="pedido-card-acoes"></div>
        `;

        const listaItens = card.querySelector(".pedido-itens");

        (pedido.itens || []).forEach((item) => {
            const linha = document.createElement("div");
            linha.className = "pedido-item";

            const nome = document.createElement("strong");
            nome.textContent = item.nome;

            const quantidade = document.createElement("span");
            quantidade.textContent =
                `${item.quantidade} ${item.unidade} · ` +
                `${formatarMoedaPedido(item.preco)} / ${item.unidade}`;

            linha.append(nome, quantidade);
            listaItens.append(linha);
        });

        const acoes = card.querySelector(".pedido-card-acoes");
        const botaoOuvir = document.createElement("button");
        botaoOuvir.type = "button";
        botaoOuvir.className = "voice-button";
        botaoOuvir.textContent = "🔊 Ouvir pedido";
        botaoOuvir.setAttribute("aria-label", `Ouvir informações do pedido ${pedido.id_pedido}`);
        botaoOuvir.addEventListener("click", () => {
            window.falarTexto(criarTextoPedido(pedido, tipoUsuario));
        });
        acoes.append(botaoOuvir);

        const botaoChat = document.createElement("button");
        botaoChat.type = "button";
        botaoChat.className = "btn-secondary btn-chat-pedido";
        const mensagensNaoLidas = Number(
            pedido.mensagens_nao_lidas || 0
        );

        botaoChat.textContent =
            tipoUsuario === "produtor"
                ? "Conversar com consumidor"
                : "Conversar com produtor";

        if (mensagensNaoLidas > 0) {
            botaoChat.classList.add("tem-nova-mensagem");

            const notificacao = document.createElement("span");
            notificacao.className = "chat-notificacao";
            notificacao.textContent = `💬 ${mensagensNaoLidas}`;
            notificacao.setAttribute(
                "aria-label",
                `${mensagensNaoLidas} nova(s) mensagem(ns)`
            );
            botaoChat.append(notificacao);
        }

        botaoChat.addEventListener("click", () => {
            abrirChatPedido(pedido, tipoUsuario, card);
        });
        acoes.append(botaoChat);

        if (tipoUsuario === "produtor" && !pronto) {
            const botaoPronto = document.createElement("button");
            botaoPronto.type = "button";
            botaoPronto.className = "btn-primary btn-pedido-pronto";
            botaoPronto.textContent = "Pedido pronto para coleta";
            botaoPronto.addEventListener("click", async () => {
                botaoPronto.disabled = true;
                botaoPronto.textContent = "Confirmando...";

                try {
                    const resposta = await fetch(
                        `${apiUrl}/pedidos/${pedido.id_pedido}/pronto`,
                        {
                            method: "PUT",
                            credentials: "include"
                        }
                    );
                    const resultado = await resposta.json();

                    if (!resposta.ok) {
                        throw new Error(
                            resultado.erro || "Não foi possível confirmar o pedido."
                        );
                    }

                    pedidosProdutorStatus.textContent = resultado.mensagem;
                    await carregarPedidosProdutor();
                } catch (erro) {
                    console.error("Erro ao confirmar pedido:", erro);
                    pedidosProdutorStatus.textContent = erro.message;
                    botaoPronto.disabled = false;
                    botaoPronto.textContent =
                        "Pedido pronto para coleta";
                }
            });
            acoes.append(botaoPronto);
        }

        return card;
    }


    async function carregarMeusPedidos() {
        if (!listaMeusPedidos || !meusPedidosStatus) return;

        meusPedidosStatus.textContent = "Carregando pedidos...";
        listaMeusPedidos.replaceChildren();

        try {
            const resposta = await fetch(`${apiUrl}/meus-pedidos`, {
                credentials: "include"
            });
            const pedidos = await resposta.json();

            if (!resposta.ok) {
                throw new Error(
                    pedidos.erro || "Não foi possível carregar os pedidos."
                );
            }

            if (pedidos.length === 0) {
                const vazio = document.createElement("p");
                vazio.className = "pedido-vazio";
                vazio.textContent =
                    "Você ainda não realizou pedidos.";
                listaMeusPedidos.append(vazio);
            } else {
                pedidos.forEach((pedido) => {
                    listaMeusPedidos.append(
                        criarCardPedido(pedido, "consumidor")
                    );
                });
            }

            meusPedidosStatus.textContent =
                `${pedidos.length} pedido(s) encontrado(s).`;
        } catch (erro) {
            console.error("Erro ao carregar meus pedidos:", erro);
            meusPedidosStatus.textContent = erro.message;
        }
    }


    async function carregarPedidosProdutor() {
        if (!listaPedidosProdutor || !pedidosProdutorStatus) return;

        pedidosProdutorStatus.textContent = "Carregando pedidos...";
        listaPedidosProdutor.replaceChildren();

        try {
            const resposta = await fetch(`${apiUrl}/pedidos-produtor`, {
                credentials: "include"
            });
            const pedidos = await resposta.json();

            if (!resposta.ok) {
                throw new Error(
                    pedidos.erro || "Não foi possível carregar os pedidos."
                );
            }

            if (pedidos.length === 0) {
                const vazio = document.createElement("p");
                vazio.className = "pedido-vazio";
                vazio.textContent =
                    "Nenhum pedido recebido até o momento.";
                listaPedidosProdutor.append(vazio);
            } else {
                pedidos.forEach((pedido) => {
                    listaPedidosProdutor.append(
                        criarCardPedido(pedido, "produtor")
                    );
                });
            }

            pedidosProdutorStatus.textContent =
                `${pedidos.length} pedido(s) encontrado(s).`;
        } catch (erro) {
            console.error("Erro ao carregar pedidos do produtor:", erro);
            pedidosProdutorStatus.textContent = erro.message;
        }
    }


    if (formPerfil && userName && userEmail) {

        fetch(
            `${apiUrl}/perfil`,
            {
                method: "GET",
                credentials: "include"
            }
        )

            .then(async (resposta) => {

                const resultado =
                    await resposta.json();


                if (!resposta.ok) {

                    throw new Error(
                        resultado.erro
                    );
                }


                // Mostra os dados do usuário
                userName.textContent =
                    resultado.nome;

                userEmail.textContent =
                    resultado.email;

                if (userPhone) {
                    userPhone.textContent = resultado.telefone || "Não informado";
                }

                if (resultado.tipoUsuario === "produtor") {
                    if (userAddress) {
                        userAddress.textContent =
                            resultado.endereco
                                ? `${resultado.endereco}, ` +
                                    `${resultado.cidade} - ${resultado.estado}`
                                : "Não informado";
                    }

                    if (perfilEnderecoResumo) {
                        perfilEnderecoResumo.hidden = false;
                    }

                    if (perfilEnderecoProdutor) {
                        perfilEnderecoProdutor.hidden = false;
                    }

                    if (perfilEnderecoAviso) {
                        perfilEnderecoAviso.hidden =
                            Boolean(resultado.endereco);
                    }
                } else {
                    if (perfilEnderecoResumo) {
                        perfilEnderecoResumo.hidden = true;
                    }

                    if (perfilEnderecoProdutor) {
                        perfilEnderecoProdutor.hidden = true;
                    }

                    if (perfilEnderecoAviso) {
                        perfilEnderecoAviso.hidden = true;
                    }
                }

                dadosPerfil = resultado;

                if (perfilNome) perfilNome.value = resultado.nome || "";
                if (perfilEmail) perfilEmail.value = resultado.email || "";
                if (perfilTelefone) perfilTelefone.value = resultado.telefone || "";
                if (perfilCidade) perfilCidade.value = resultado.cidade || "";
                if (perfilEstado) perfilEstado.value = resultado.estado || "";
                if (perfilEndereco) perfilEndereco.value = resultado.endereco || "";
                if (profileType) {
                    profileType.textContent = resultado.tipoUsuario === "produtor"
                        ? "Produtor"
                        : "Consumidor";
                }


                // ==================================
                // IDENTIFICA O TIPO DE USUÁRIO
                // ==================================

                const tipoUsuario =
                    resultado.tipoUsuario;


                // Se for produtor
                if (tipoUsuario === "produtor") {

                    if (areaProdutor) {

                        areaProdutor.style.display =
                            "";
                    }

                    if (areaConsumidor) {
                        areaConsumidor.style.display = "none";
                    }


                    if (tituloPainel) {

                        tituloPainel.textContent =
                            "Painel de Gerenciamento do Produtor";
                    }

                    carregarPedidosProdutor();

                }


                // Se for consumidor
                else {

                    if (areaProdutor) {

                        areaProdutor.style.display =
                            "none";
                    }

                    if (areaConsumidor) {
                        areaConsumidor.style.display = "";
                    }


                    if (tituloPainel) {

                        tituloPainel.textContent =
                            "Meu Perfil";
                    }

                    carregarMeusPedidos();
                }

            })


            .catch((erro) => {

                console.error(
                    "Erro ao carregar perfil:",
                    erro
                );


                userName.textContent =
                    "Não foi possível carregar";

                userEmail.textContent =
                    "Não foi possível carregar";


                // Esconde área de produtor
                if (areaProdutor) {

                    areaProdutor.style.display =
                        "none";
                }

                if (areaConsumidor) {
                    areaConsumidor.style.display = "none";
                }
            });
    }

    const ouvirMeusPedidos =
        document.getElementById("ouvir-meus-pedidos");

    const ouvirPedidosProdutor =
        document.getElementById("ouvir-pedidos-produtor");

    if (ouvirMeusPedidos) {
        ouvirMeusPedidos.addEventListener("click", () => {
            const texto = listaMeusPedidos?.textContent
                .replace(/\s+/g, " ")
                .trim();
            window.falarTexto(
                texto || "Você ainda não possui pedidos."
            );
        });
    }

    if (ouvirPedidosProdutor) {
        ouvirPedidosProdutor.addEventListener("click", () => {
            const texto = listaPedidosProdutor?.textContent
                .replace(/\s+/g, " ")
                .trim();
            window.falarTexto(
                texto || "Nenhum pedido recebido."
            );
        });
    }

    document.getElementById("fechar-chat-pedido")
        ?.addEventListener("click", fecharChatPedido);

    document.getElementById("ouvir-chat-pedido")
        ?.addEventListener("click", () => {
            const texto = chatPedidoMensagens?.textContent
                .replace(/\s+/g, " ")
                .trim();
            window.falarTexto(
                texto || "Nenhuma mensagem nesta conversa."
            );
        });

    if (formChatPedido) {
        formChatPedido.addEventListener("submit", async (evento) => {
            evento.preventDefault();

            const mensagem = chatPedidoMensagem.value.trim();

            if (!mensagem || !pedidoChatAtual) return;

            chatPedidoStatus.textContent = "Enviando mensagem...";

            try {
                const resposta = await fetch(
                    `${apiUrl}/pedidos/${pedidoChatAtual}/chat`,
                    {
                        method: "POST",
                        credentials: "include",
                        headers: {
                            "Content-Type": "application/json"
                        },
                        body: JSON.stringify({ mensagem })
                    }
                );
                const resultado = await resposta.json();

                if (!resposta.ok) {
                    throw new Error(
                        resultado.erro || "Não foi possível enviar a mensagem."
                    );
                }

                chatPedidoMensagem.value = "";
                await carregarMensagensChat();
            } catch (erro) {
                console.error("Erro ao enviar mensagem:", erro);
                chatPedidoStatus.textContent = erro.message;
            }
        });
    }

    if (formPerfil) {
        editarPerfil.addEventListener("click", () => {
            perfilVisualizacao.hidden = true;
            formPerfil.hidden = false;
            editarPerfil.hidden = true;
            excluirPerfil.hidden = true;
            cancelarPerfil.hidden = false;
            perfilNome.focus();
        });

        formPerfil.addEventListener("submit", async (e) => {
            e.preventDefault();
            perfilStatus.textContent = "Salvando...";
            perfilStatus.className = "profile-status";

            try {
                const resposta = await fetch(`${apiUrl}/perfil`, {
                    method: "PUT",
                    credentials: "include",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        nome: perfilNome.value.trim(),
                        email: perfilEmail.value.trim(),
                        telefone: perfilTelefone.value.trim(),
                        ...(dadosPerfil?.tipoUsuario === "produtor"
                            ? {
                                cidade: perfilCidade.value.trim(),
                                estado: perfilEstado.value.trim().toUpperCase(),
                                endereco: perfilEndereco.value.trim()
                            }
                            : {})
                    })
                });

                const resultado = await resposta.json();

                if (!resposta.ok) {
                    throw new Error(resultado.erro || "Não foi possível salvar o perfil.");
                }

                dadosPerfil = resultado;
                userName.textContent = resultado.nome;
                userEmail.textContent = resultado.email;
                if (userPhone) userPhone.textContent = resultado.telefone || "Não informado";
                if (resultado.tipoUsuario === "produtor" && userAddress) {
                    userAddress.textContent =
                        resultado.endereco
                            ? `${resultado.endereco}, ` +
                                `${resultado.cidade} - ${resultado.estado}`
                            : "Não informado";

                    if (perfilEnderecoAviso) {
                        perfilEnderecoAviso.hidden =
                            Boolean(resultado.endereco);
                    }
                }
                perfilStatus.textContent = resultado.mensagem;
                perfilStatus.classList.add("success");
                formPerfil.hidden = true;
                perfilVisualizacao.hidden = false;
                editarPerfil.hidden = false;
                excluirPerfil.hidden = false;
            } catch (erro) {
                console.error("Erro ao atualizar perfil:", erro);
                perfilStatus.textContent = erro.message;
                perfilStatus.classList.add("error");
            }
        });

        cancelarPerfil.addEventListener("click", () => {
            if (!dadosPerfil) return;
            perfilNome.value = dadosPerfil.nome || "";
            perfilEmail.value = dadosPerfil.email || "";
            perfilTelefone.value = dadosPerfil.telefone || "";
            perfilCidade.value = dadosPerfil.cidade || "";
            perfilEstado.value = dadosPerfil.estado || "";
            perfilEndereco.value = dadosPerfil.endereco || "";
            perfilStatus.textContent = "Alterações descartadas.";
            perfilStatus.className = "profile-status";
            formPerfil.hidden = true;
            perfilVisualizacao.hidden = false;
            editarPerfil.hidden = false;
            excluirPerfil.hidden = false;
        });

        [
            perfilNome,
            perfilEmail,
            perfilTelefone,
            perfilCidade,
            perfilEstado,
            perfilEndereco
        ].forEach((campo) => {
            campo.addEventListener("input", () => {
                cancelarPerfil.hidden = false;
            });
        });
    }

    if (excluirPerfil) {
        excluirPerfil.addEventListener("click", async () => {
            const confirmou = window.confirm(
                "Excluir seu perfil apagará sua conta e seus dados. Deseja continuar?"
            );

            if (!confirmou) return;

            excluirPerfil.disabled = true;

            try {
                const resposta = await fetch(`${apiUrl}/perfil`, {
                    method: "DELETE",
                    credentials: "include"
                });
                const resultado = await resposta.json();

                if (!resposta.ok) {
                    throw new Error(resultado.erro || "Não foi possível excluir o perfil.");
                }

                alert(resultado.mensagem);
                window.location.href = "login.html";
            } catch (erro) {
                console.error("Erro ao excluir perfil:", erro);
                alert(erro.message);
                excluirPerfil.disabled = false;
            }
        });
    }


    // ==========================================
    // 9. SCROLL REVEAL E EFEITO TILT
    // ==========================================

    const revealElements =
        document.querySelectorAll(
            ".scroll-reveal"
        );


    if (revealElements.length > 0) {

        const observer =
            new IntersectionObserver(
                (entries) => {

                    entries.forEach(
                        (entry) => {

                            if (
                                entry.isIntersecting
                            ) {

                                entry.target.classList.add(
                                    "visible"
                                );

                                observer.unobserve(
                                    entry.target
                                );
                            }
                        }
                    );
                },
                {
                    threshold: 0.12
                }
            );


        revealElements.forEach(
            (element) => {

                observer.observe(element);
            }
        );
    }


    // Efeito Tilt nos cards
    const cards =
        document.querySelectorAll(
            ".benefit-card, .testimonial-card"
        );


    if (cards.length > 0) {

        const rotateMax = 8;


        cards.forEach(
            (card) => {

                card.style.transformStyle =
                    "preserve-3d";

                card.style.transition =
                    "transform 220ms ease, box-shadow 220ms ease";


                card.addEventListener(
                    "mousemove",
                    (e) => {

                        const rect =
                            card.getBoundingClientRect();


                        const x =
                            e.clientX -
                            rect.left;

                        const y =
                            e.clientY -
                            rect.top;


                        const cx =
                            rect.width / 2;

                        const cy =
                            rect.height / 2;


                        const dx =
                            (x - cx) / cx;

                        const dy =
                            (y - cy) / cy;


                        const rx =
                            (-dy * rotateMax)
                                .toFixed(2);

                        const ry =
                            (dx * rotateMax)
                                .toFixed(2);


                        card.style.transform =
                            `rotateX(${rx}deg) rotateY(${ry}deg) translateZ(6px)`;


                        card.style.boxShadow =
                            "0 18px 40px rgba(0,0,0,0.28)";
                    }
                );


                card.addEventListener(
                    "mouseleave",
                    () => {

                        card.style.transform =
                            "";

                        card.style.boxShadow =
                            "";
                    }
                );
            }
        );
    }


    // ==========================================
    // 10. GALERIA E LIGHTBOX
    // ==========================================

    const galleryItems =
        document.querySelectorAll(
            ".gallery-item"
        );

    const lightbox =
        document.getElementById(
            "lightbox"
        );

    const lightboxImage =
        document.getElementById(
            "lightboxImage"
        );

    const lightboxClose =
        document.querySelector(
            ".lightbox-close"
        );

    const lightboxPrevious =
        document.querySelector(
            ".lightbox-prev"
        );

    const lightboxNext =
        document.querySelector(
            ".lightbox-next"
        );


    if (
        galleryItems.length > 0 &&
        lightbox &&
        lightboxImage &&
        lightboxClose &&
        lightboxPrevious &&
        lightboxNext
    ) {

        let imagemAtual = 0;


        function mostrarImagem(indice) {

            imagemAtual =
                (indice + galleryItems.length) %
                galleryItems.length;


            const imagem =
                galleryItems[
                    imagemAtual
                ].querySelector("img");


            lightboxImage.src =
                imagem.src;

            lightboxImage.alt =
                imagem.alt;
        }


        function abrirLightbox(indice) {

            mostrarImagem(indice);

            lightbox.classList.add(
                "active"
            );

            lightbox.setAttribute(
                "aria-hidden",
                "false"
            );

            document.body.style.overflow =
                "hidden";

            lightboxClose.focus();
        }


        function fecharLightbox() {

            lightbox.classList.remove(
                "active"
            );

            lightbox.setAttribute(
                "aria-hidden",
                "true"
            );

            document.body.style.overflow =
                "";
        }


        galleryItems.forEach(
            (item, indice) => {

                item.addEventListener(
                    "click",
                    () => {

                        abrirLightbox(indice);
                    }
                );
            }
        );


        lightboxClose.addEventListener(
            "click",
            fecharLightbox
        );


        lightboxPrevious.addEventListener(
            "click",
            () => {

                mostrarImagem(
                    imagemAtual - 1
                );
            }
        );


        lightboxNext.addEventListener(
            "click",
            () => {

                mostrarImagem(
                    imagemAtual + 1
                );
            }
        );


        lightbox.addEventListener(
            "click",
            (evento) => {

                if (
                    evento.target === lightbox
                ) {

                    fecharLightbox();
                }
            }
        );


        document.addEventListener(
            "keydown",
            (evento) => {

                if (
                    !lightbox.classList.contains(
                        "active"
                    )
                ) {
                    return;
                }


                if (
                    evento.key === "Escape"
                ) {

                    fecharLightbox();
                }


                if (
                    evento.key === "ArrowLeft"
                ) {

                    mostrarImagem(
                        imagemAtual - 1
                    );
                }


                if (
                    evento.key === "ArrowRight"
                ) {

                    mostrarImagem(
                        imagemAtual + 1
                    );
                }
            }
        );
    }


    // ==========================================
    // 11. SLIDESHOW DA PÁGINA INICIAL
    // ==========================================

    const slides =
        document.querySelectorAll(
            ".slide"
        );

    const dots =
        document.querySelectorAll(
            ".dot"
        );

    const prevBtn =
        document.querySelector(
            ".slide-btn.prev"
        );

    const nextBtn =
        document.querySelector(
            ".slide-btn.next"
        );


    if (slides.length > 0) {

        let currentSlide = 0;
        let slideInterval;


        function showSlide(index) {

            slides.forEach(
                (slide) => {

                    slide.classList.remove(
                        "active"
                    );
                }
            );


            dots.forEach(
                (dot) => {

                    dot.classList.remove(
                        "active"
                    );
                }
            );


            slides[index].classList.add(
                "active"
            );


            if (dots[index]) {

                dots[index].classList.add(
                    "active"
                );
            }


            currentSlide = index;
        }


        function nextSlide() {

            const nextIndex =
                (currentSlide + 1) %
                slides.length;

            showSlide(nextIndex);
        }


        function prevSlide() {

            const prevIndex =
                (currentSlide - 1 + slides.length) %
                slides.length;

            showSlide(prevIndex);
        }


        function startSlideshow() {

            slideInterval =
                setInterval(
                    nextSlide,
                    5000
                );
        }


        function resetSlideshow() {

            clearInterval(
                slideInterval
            );

            startSlideshow();
        }


        if (nextBtn) {

            nextBtn.addEventListener(
                "click",
                () => {

                    nextSlide();
                    resetSlideshow();
                }
            );
        }


        if (prevBtn) {

            prevBtn.addEventListener(
                "click",
                () => {

                    prevSlide();
                    resetSlideshow();
                }
            );
        }


        dots.forEach(
            (dot, index) => {

                dot.addEventListener(
                    "click",
                    () => {

                        showSlide(index);
                        resetSlideshow();
                    }
                );
            }
        );


        showSlide(0);
        startSlideshow();
    }


    // ==========================================
    // 12. BUSCA, FILTRO E ORDENAÇÃO
    // ==========================================

    const productGrid =
        document.querySelector(
            ".produtos-grid"
        );

    const searchInput =
        document.getElementById(
            "buscarProduto"
        );

    const sortSelect =
        document.getElementById(
            "ordenarProdutos"
        );

    const filterButtons =
        document.querySelectorAll(
            ".filtro"
        );


    if (!productGrid) {
        return;
    }


    let categoriaAtual = "todos";

    const modalCarrinho =
        document.getElementById("modalCarrinho");

    const formAdicionarCarrinho =
        document.getElementById("formAdicionarCarrinho");

    const fecharModalCarrinho =
        document.getElementById("fecharModalCarrinho");

    const modalProdutoNome =
        document.getElementById("modalProdutoNome");

    const enderecoProdutorModal =
        document.getElementById("enderecoProdutorModal");

    const quantidadeCarrinho =
        document.getElementById("quantidadeCarrinho");

    let produtoSelecionado = null;


    function criarCardProduto(produto) {
        const categoria = String(produto.id_categoria);
        const nomesCategoriasProduto = {
            2: "Frutas",
            3: "Verduras",
            4: "Legumes",
            8: "Hortaliças"
        };
        const categoriasFiltro = {
            2: "frutas",
            3: "verduras",
            4: "legumes"
        };
        const nomeCategoria =
            nomesCategoriasProduto[categoria] || "Outros";
        const categoriaFiltro =
            categoriasFiltro[categoria] || "outros";
        const preco = Number(produto.preco || 0);
        const nome = produto.nome || "Produto local";
        const produtor = produto.nome_produtor || "Produtor local";
        const endereco = produto.endereco_produtor ||
            "Endereço não informado";
        const unidade = produto.unidade_medida || "un.";
        const imagem = produto.imagem
            ? `<img src="${escaparHtml(produto.imagem)}" alt="Imagem de ${escaparHtml(nome)}" class="produto-foto">`
            : '<span class="produto-emoji">🌱</span>';

        const card = document.createElement("article");
        card.className = "produto-card";
        card.dataset.categoria = categoriaFiltro;
        card.dataset.nome = nome;
        card.dataset.preco = String(preco);
        card.dataset.id = String(produto.id_produto);
        card.dataset.produtorId = String(produto.id_produtor);
        card.dataset.produtor = produtor;
        card.dataset.endereco = endereco;
        card.dataset.unidade = unidade;
        card.innerHTML = `
            <div class="produto-imagem">
                ${imagem}
                <span class="produto-badge">${escaparHtml(nomeCategoria)}</span>
            </div>
            <div class="produto-info">
                <span class="produto-categoria">${escaparHtml(nomeCategoria)}</span>
                <h3>${escaparHtml(nome)}</h3>
                <p>${escaparHtml(produto.descricao || "Produto produzido pela agricultura familiar.")}</p>
                <div class="produto-produtor">
                    <span>👨‍🌾</span>
                    <div>
                        <small>Produtor</small>
                        <strong>${escaparHtml(produtor)}</strong>
                    </div>
                </div>
                <div class="produto-footer">
                    <div>
                        <small>A partir de</small>
                        <strong>R$ ${preco.toFixed(2).replace(".", ",")} <span>/ ${escaparHtml(unidade)}</span></strong>
                    </div>
                    <button type="button" class="btn-produto" data-adicionar>
                        Adicionar ao carrinho
                    </button>
                </div>
            </div>
        `;

        return card;
    }


    async function carregarProdutosDoBanco() {
        try {
            const resposta = await fetch(`${apiUrl}/produtos`);
            const produtos = await resposta.json();

            if (!resposta.ok) {
                throw new Error(produtos.erro || "Erro ao buscar produtos.");
            }

            produtos.forEach((produto) => {
                productGrid.append(criarCardProduto(produto));
            });

            atualizarProdutos();
        } catch (erro) {
            console.error("Erro ao carregar produtos cadastrados:", erro);
            const resultado = document.querySelector(
                ".catalogo-resultados span"
            );

            if (resultado) {
                resultado.textContent =
                    "Não foi possível carregar os produtos cadastrados.";
            }
        }
    }


    function abrirModalCarrinho(card) {
        produtoSelecionado = {
            id: card.dataset.id,
            id_produtor: card.dataset.produtorId || "",
            nome: card.dataset.nome,
            preco: Number(card.dataset.preco),
            unidade: card.dataset.unidade || "un.",
            produtor: card.dataset.produtor || "Produtor local",
            endereco: card.dataset.endereco || "Endereço não informado"
        };

        modalProdutoNome.textContent = produtoSelecionado.nome;
        enderecoProdutorModal.textContent = produtoSelecionado.endereco;
        quantidadeCarrinho.value = "1";
        formAdicionarCarrinho.reset();
        quantidadeCarrinho.value = "1";

        if (typeof modalCarrinho.showModal === "function") {
            modalCarrinho.showModal();
        } else {
            modalCarrinho.setAttribute("open", "");
        }
    }


    function fecharModal() {
        if (typeof modalCarrinho.close === "function") {
            modalCarrinho.close();
        } else {
            modalCarrinho.removeAttribute("open");
        }
    }


    function adicionarAoCarrinho(evento) {
        evento.preventDefault();

        const metodo = formAdicionarCarrinho.elements[
            "metodo-retirada"
        ].value;
        const quantidade = Number(quantidadeCarrinho.value);

        if (!produtoSelecionado || !metodo ||
            !Number.isInteger(quantidade) || quantidade < 1) {
            return;
        }

        const chave = `${produtoSelecionado.id}-${metodo}`;
        let carrinho = [];

        try {
            carrinho = JSON.parse(
                localStorage.getItem("raizes-carrinho") || "[]"
            );
        } catch (erro) {
            console.error("Erro ao ler carrinho:", erro);
            alert("Não foi possível acessar o carrinho.");
            return;
        }

        const itemExistente = carrinho.find(
            (item) => item.chave === chave
        );

        if (itemExistente) {
            itemExistente.quantidade += quantidade;
        } else {
            carrinho.push({
                chave,
                id: produtoSelecionado.id,
                id_produtor: produtoSelecionado.id_produtor,
                nome: produtoSelecionado.nome,
                preco: produtoSelecionado.preco,
                unidade: produtoSelecionado.unidade,
                produtor: produtoSelecionado.produtor,
                endereco: metodo === "ponto-coleta"
                    ? "Rua das Hortas, 125 - Feira Central, Vitória da Conquista - BA"
                    : produtoSelecionado.endereco,
                metodo,
                quantidade
            });
        }

        try {
            localStorage.setItem(
                "raizes-carrinho",
                JSON.stringify(carrinho)
            );
        } catch (erro) {
            console.error("Erro ao salvar carrinho:", erro);
            alert("Não foi possível adicionar o produto ao carrinho.");
            return;
        }

        fecharModal();
        window.location.href = "carrinho.html";
    }


    function atualizarProdutos() {

        const cards =
            Array.from(
                productGrid.querySelectorAll(
                    ".produto-card"
                )
            );


        const termo =
            searchInput
                ? searchInput.value
                    .toLowerCase()
                    .trim()
                : "";


        cards.forEach(
            (card) => {

                const nome =
                    card.dataset.nome
                        ? card.dataset.nome.toLowerCase()
                        : "";


                const categoria =
                    card.dataset.categoria
                        ? card.dataset.categoria.toLowerCase()
                        : "";


                const texto =
                    card.textContent.toLowerCase();


                const correspondeBusca =
                    nome.includes(termo) ||
                    texto.includes(termo);


                const correspondeCategoria =
                    categoriaAtual === "todos" ||
                    categoria === categoriaAtual;


                if (
                    correspondeBusca &&
                    correspondeCategoria
                ) {

                    card.style.display = "";

                } else {

                    card.style.display =
                        "none";
                }
            }
        );


        ordenarProdutos();
        atualizarContador();
    }


    function ordenarProdutos() {

        const cards =
            Array.from(
                productGrid.querySelectorAll(
                    ".produto-card"
                )
            );


        const ordem =
            sortSelect
                ? sortSelect.value
                : "original";


        if (ordem === "nome") {

            cards.sort(
                (a, b) => {

                    const nomeA =
                        a.dataset.nome
                            .toLowerCase();

                    const nomeB =
                        b.dataset.nome
                            .toLowerCase();


                    return nomeA.localeCompare(
                        nomeB
                    );
                }
            );
        }


        if (ordem === "menor-preco") {

            cards.sort(
                (a, b) => {

                    return (
                        parseFloat(
                            a.dataset.preco
                        ) -
                        parseFloat(
                            b.dataset.preco
                        )
                    );
                }
            );
        }


        if (ordem === "maior-preco") {

            cards.sort(
                (a, b) => {

                    return (
                        parseFloat(
                            b.dataset.preco
                        ) -
                        parseFloat(
                            a.dataset.preco
                        )
                    );
                }
            );
        }


        cards.forEach(
            (card) => {

                productGrid.appendChild(
                    card
                );
            }
        );
    }


    function atualizarContador() {

        const cards =
            productGrid.querySelectorAll(
                ".produto-card"
            );


        const visiveis =
            Array.from(cards)
                .filter(
                    (card) =>
                        card.style.display !==
                        "none"
                );


        const contador =
            document.querySelector(
                ".catalogo-resultados strong"
            );


        if (contador) {

            contador.textContent =
                visiveis.length;
        }
    }


    // Busca
    if (searchInput) {

        searchInput.addEventListener(
            "input",
            atualizarProdutos
        );
    }


    productGrid.addEventListener("click", (evento) => {
        const botao = evento.target.closest("[data-adicionar]");

        if (!botao) return;

        const card = botao.closest(".produto-card");

        if (card) {
            abrirModalCarrinho(card);
        }
    });


    if (fecharModalCarrinho) {
        fecharModalCarrinho.addEventListener("click", fecharModal);
    }


    if (formAdicionarCarrinho) {
        formAdicionarCarrinho.addEventListener(
            "submit",
            adicionarAoCarrinho
        );
    }


    // Ordenação
    if (sortSelect) {

        sortSelect.addEventListener(
            "change",
            atualizarProdutos
        );
    }


    // Filtros
    filterButtons.forEach(
        (button) => {

            button.addEventListener(
                "click",
                () => {

                    categoriaAtual =
                        button.dataset.categoria;


                    filterButtons.forEach(
                        (btn) => {

                            btn.classList.remove(
                                "active"
                            );
                        }
                    );


                    button.classList.add(
                        "active"
                    );


                    atualizarProdutos();
                }
            );
        }
    );


    atualizarProdutos();
    carregarProdutosDoBanco();

});
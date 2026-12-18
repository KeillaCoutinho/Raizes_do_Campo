document.addEventListener("DOMContentLoaded", () => {
    const CHAVE_CARRINHO = "raizes-carrinho";
    const PONTO_COLETA = "Rua das Hortas, 125 - Feira Central, Vitória da Conquista - BA";
    const listaCarrinho = document.getElementById("listaCarrinho");
    const subtotalCarrinho = document.getElementById("subtotalCarrinho");
    const totalCarrinho = document.getElementById("totalCarrinho");
    const formPagamento = document.getElementById("formPagamento");
    const botaoPagamento = document.getElementById("botaoPagamento");
    const camposCartao = document.getElementById("camposCartao");
    const infoPix = document.getElementById("infoPix");
    const statusPagamento = document.getElementById("statusPagamento");
    const apiUrl = window.location.port === "5500"
        ? "http://127.0.0.1:3000"
        : window.location.origin;

    if (!listaCarrinho) return;

    fetch(`${apiUrl}/sessao`, {
        method: "GET",
        credentials: "include"
    }).then(async (resposta) => {
        const sessao = await resposta.json();

        if (!resposta.ok || sessao.tipoUsuario !== "consumidor") {
            window.location.href = "login.html";
        }
    }).catch((erro) => {
        console.error("Não foi possível verificar a sessão:", erro);
        window.location.href = "login.html";
    });

    function carregarCarrinho() {
        try {
            const carrinhoSalvo = localStorage.getItem(CHAVE_CARRINHO);
            const carrinhoCarregado = carrinhoSalvo
                ? JSON.parse(carrinhoSalvo)
                : [];

            if (!Array.isArray(carrinhoCarregado)) {
                throw new Error("Formato do carrinho inválido.");
            }

            return carrinhoCarregado;
        } catch (erro) {
            console.error("Não foi possível ler o carrinho:", erro);
            statusPagamento.textContent = "Não foi possível carregar o carrinho salvo.";
            return [];
        }
    }

    let carrinho = carregarCarrinho();

    function salvarCarrinho() {
        try {
            localStorage.setItem(CHAVE_CARRINHO, JSON.stringify(carrinho));
        } catch (erro) {
            console.error("Não foi possível salvar o carrinho:", erro);
            statusPagamento.textContent =
                "Não foi possível salvar as alterações do carrinho.";
        }
    }

    function formatarMoeda(valor) {
        return Number(valor).toLocaleString("pt-BR", {
            style: "currency",
            currency: "BRL"
        });
    }

    function atualizarResumo() {
        const total = carrinho.reduce(
            (soma, item) => soma + Number(item.preco) * Number(item.quantidade),
            0
        );

        subtotalCarrinho.textContent = formatarMoeda(total);
        totalCarrinho.textContent = formatarMoeda(total);
        botaoPagamento.disabled = carrinho.length === 0;
    }

    function criarLinhaCarrinho(item) {
        const artigo = document.createElement("article");
        artigo.className = "item-carrinho";

        const conteudo = document.createElement("div");
        conteudo.className = "item-carrinho-conteudo";

        const nome = document.createElement("h3");
        nome.textContent = item.nome;

        const produtor = document.createElement("p");
        produtor.textContent = `Produtor: ${item.produtor}`;

        const retirada = document.createElement("p");
        retirada.className = "item-retirada";
        retirada.textContent = item.metodo === "ponto-coleta"
            ? `Retirada: Ponto de coleta — ${PONTO_COLETA} (sábados, 8h às 12h)`
            : `Retirada com o produtor — ${item.endereco}`;

        const preco = document.createElement("strong");
        preco.textContent = `${formatarMoeda(item.preco)} / ${item.unidade}`;

        conteudo.append(nome, produtor, retirada, preco);

        const controles = document.createElement("div");
        controles.className = "item-carrinho-controles";

        const quantidade = document.createElement("input");
        quantidade.type = "number";
        quantidade.min = "1";
        quantidade.step = "1";
        quantidade.value = item.quantidade;
        quantidade.setAttribute("aria-label", `Quantidade de ${item.nome}`);
        quantidade.addEventListener("change", () => {
            const novaQuantidade = Number(quantidade.value);
            if (!Number.isInteger(novaQuantidade) || novaQuantidade < 1) {
                quantidade.value = item.quantidade;
                return;
            }
            item.quantidade = novaQuantidade;
            salvarCarrinho();
            atualizarResumo();
        });

        const remover = document.createElement("button");
        remover.type = "button";
        remover.className = "btn-remover";
        remover.textContent = "Remover";
        remover.addEventListener("click", () => {
            carrinho = carrinho.filter((produto) =>
                produto.chave !== item.chave
            );
            salvarCarrinho();
            renderizarCarrinho();
        });

        controles.append(quantidade, remover);
        artigo.append(conteudo, controles);
        return artigo;
    }

    function renderizarCarrinho() {
        listaCarrinho.replaceChildren();

        if (carrinho.length === 0) {
            const vazio = document.createElement("p");
            vazio.className = "carrinho-vazio";
            vazio.textContent = "Seu carrinho está vazio. Escolha produtos no catálogo.";
            listaCarrinho.append(vazio);
        } else {
            carrinho.forEach((item) => {
                listaCarrinho.append(criarLinhaCarrinho(item));
            });
        }

        atualizarResumo();
    }

    function atualizarCamposPagamento() {
        const metodo = formPagamento.elements.pagamento.value;
        const usaCartao = metodo === "cartao";
        camposCartao.hidden = !usaCartao;
        infoPix.hidden = usaCartao;

        camposCartao.querySelectorAll("input").forEach((campo) => {
            campo.required = usaCartao;
        });
    }

    formPagamento.addEventListener("change", atualizarCamposPagamento);

    formPagamento.addEventListener("submit", async (evento) => {
        evento.preventDefault();

        if (carrinho.length === 0) {
            statusPagamento.textContent = "Adicione um produto antes de pagar.";
            return;
        }

        botaoPagamento.disabled = true;
        statusPagamento.textContent = "Processando pagamento simulado...";

        try {
            const respostaSessao = await fetch(`${apiUrl}/sessao`, {
                credentials: "include"
            });
            const sessao = await respostaSessao.json();

            if (!respostaSessao.ok ||
                sessao.tipoUsuario !== "consumidor") {
                window.location.href = "login.html";
                return;
            }

            const respostaPedido = await fetch(`${apiUrl}/pedidos`, {
                method: "POST",
                credentials: "include",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    itens: carrinho,
                    forma_pagamento:
                        formPagamento.elements.pagamento.value
                })
            });
            const resultado = await respostaPedido.json();

            if (!respostaPedido.ok) {
                throw new Error(
                    resultado.erro || "Não foi possível criar o pedido."
                );
            }

            carrinho = [];
            salvarCarrinho();
            renderizarCarrinho();
            formPagamento.reset();
            atualizarCamposPagamento();
            statusPagamento.textContent =
                "Pagamento simulado com sucesso! Seu pedido foi confirmado.";
        } catch (erro) {
            console.error("Erro ao finalizar pagamento:", erro);
            statusPagamento.textContent = erro.message;
            botaoPagamento.disabled = false;
        }
    });

    atualizarCamposPagamento();
    renderizarCarrinho();
});

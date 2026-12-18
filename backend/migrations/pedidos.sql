CREATE TABLE IF NOT EXISTS public.pedido (
    id_pedido serial4 NOT NULL,
    id_consumidor int4 NOT NULL,
    id_produtor int4 NULL,
    status varchar(20) NOT NULL DEFAULT 'separando',
    metodo_retirada varchar(20) NOT NULL,
    endereco_retirada text NOT NULL,
    total numeric(10, 2) NOT NULL,
    criado_em timestamp DEFAULT CURRENT_TIMESTAMP NOT NULL,
    atualizado_em timestamp DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT pedido_pkey PRIMARY KEY (id_pedido),
    CONSTRAINT pedido_status_check CHECK (
        status IN ('separando', 'pronto')
    ),
    CONSTRAINT pedido_consumidor_fkey
        FOREIGN KEY (id_consumidor)
        REFERENCES public.consumidor(id_consumidor)
        ON DELETE CASCADE,
    CONSTRAINT pedido_produtor_fkey
        FOREIGN KEY (id_produtor)
        REFERENCES public.produtor(id_produtor)
        ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS public.item_pedido (
    id_item_pedido serial4 NOT NULL,
    id_pedido int4 NOT NULL,
    id_produto int4 NULL,
    nome_produto varchar(100) NOT NULL,
    quantidade numeric(10, 2) NOT NULL,
    preco_unitario numeric(10, 2) NOT NULL,
    unidade_medida varchar(30) NOT NULL,
    CONSTRAINT item_pedido_pkey PRIMARY KEY (id_item_pedido),
    CONSTRAINT item_pedido_quantidade_check CHECK (quantidade > 0),
    CONSTRAINT item_pedido_pedido_fkey
        FOREIGN KEY (id_pedido)
        REFERENCES public.pedido(id_pedido)
        ON DELETE CASCADE,
    CONSTRAINT item_pedido_produto_fkey
        FOREIGN KEY (id_produto)
        REFERENCES public.produto(id_produto)
        ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_pedido_consumidor
    ON public.pedido(id_consumidor);

CREATE INDEX IF NOT EXISTS idx_pedido_produtor
    ON public.pedido(id_produtor);

CREATE INDEX IF NOT EXISTS idx_item_pedido_pedido
    ON public.item_pedido(id_pedido);

ALTER TABLE public.contato
    ADD COLUMN IF NOT EXISTS id_pedido int4 NULL,
    ADD COLUMN IF NOT EXISTS remetente_tipo varchar(20) NULL;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'contato_pedido_fkey'
          AND conrelid = 'public.contato'::regclass
    ) THEN
        ALTER TABLE public.contato
            ADD CONSTRAINT contato_pedido_fkey
            FOREIGN KEY (id_pedido)
            REFERENCES public.pedido(id_pedido)
            ON DELETE CASCADE;
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'contato_remetente_tipo_check'
          AND conrelid = 'public.contato'::regclass
    ) THEN
        ALTER TABLE public.contato
            ADD CONSTRAINT contato_remetente_tipo_check
            CHECK (
                remetente_tipo IS NULL
                OR remetente_tipo IN ('consumidor', 'produtor')
            );
    END IF;
END
$$;

CREATE INDEX IF NOT EXISTS idx_contato_pedido
    ON public.contato(id_pedido);

# Inventário Weback

**Protótipo de coleta patrimonial de ativos de TI, com interface para leitura manual e por câmera.**

## Objetivo

Apoiar a conferência de patrimônios, a organização das leituras e o acompanhamento do progresso de um inventário local.

## Recursos

- Leitura manual de códigos patrimoniais e integração com leitor por câmera.
- Registro local de leituras conhecidas e não encontradas.
- Indicadores de ativos identificados e pendentes, sem contagem duplicada.
- Exportação local em JSON e confirmação antes de limpar o histórico local.
- Interface adaptada a telas móveis e preparação de PWA para uso manual após carregamento inicial.

## Tecnologias

HTML, CSS, JavaScript, armazenamento local, service worker e html5-qrcode.

## Executar para avaliação

Use somente dados fictícios em ambiente isolado. Na raiz do repositório:

```bash
python -m http.server 8000
```

Abra http://localhost:8000. O leitor por câmera depende de uma origem segura, permissões do navegador e disponibilidade da biblioteca externa. A leitura manual funciona sem câmera.

## Testes

```bash
node --test inventory-core.test.mjs app.test.mjs
```

As regras de busca, contagem, validação e deduplicação têm testes unitários. A interface também tem um teste de integração com DOM simulado; a câmera e o cache PWA requerem teste no navegador real.

## Limitações

Esta versão é **um protótipo local**, não um WMS corporativo completo. Não possui autenticação corporativa, backend de produção ou sincronização multiusuário configurada. Os dados permanecem no navegador e a base demonstrativa é fictícia; não carregue dados corporativos em uma instância pública.

Valide leitura com câmera em dispositivo físico, persistência, exportação, atualização de cache e instalação PWA antes de uma implantação autorizada. A leitura por câmera depende da biblioteca externa e não é garantida offline.

Não publique inventários exportados, dados reais de ativos ou configurações internas.

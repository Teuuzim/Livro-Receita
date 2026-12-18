# Caderno da casa: o que tem, o que comprar, o que cozinhar

## Intenção
A mãe do dono usa o app sozinha, no celular dela. Hoje ela precisaria marcar caixinhas e só vê 12 receitas fixas. Ela quer **falar ou escrever em linguagem normal** o que tem em casa ("tenho arroz pronto, bacon na geladeira, as carnes estão congeladas, uns ovos") e **anotar o que quer comprar na próxima saída** para não esquecer, com a lista já pronta quando for ao mercado. Também quer ideias de "algo diferente" para comer.

O objetivo é autonomia: ela cadastra ingredientes e receitas dela, sem depender de ninguém.

## Objetivos
1. **Em casa (texto livre).** Uma caixa de texto. O app lê a frase e mostra cada item como etiqueta com um estado: *pronto*, *geladeira*, *congelado*, *pouco*. Ela corrige com um toque.
2. **Lista de compras (texto livre).** Ela escreve "leite, pão, 2 kg de frango" e o app separa os itens, entende quantidade e agrupa por seção (hortifruti, açougue, laticínios, mercearia, limpeza, outros). Marca no mercado; ao concluir, os comprados vão para "em casa". Botão para enviar a lista pelo WhatsApp e para copiar.
3. **Falta para uma receita → lista.** Em qualquer receita, um toque envia os ingredientes que faltam para a lista de compras.
4. **Receitas.** Ordenadas pelo que ela tem em casa. Botão "Surpreenda-me" sugere uma receita entre as melhores combinações, evitando as que ela cozinhou há pouco (marcando "cozinhei hoje").
5. **Receitas dela.** Formulário para adicionar, editar e apagar receitas, escolhendo ingredientes com sugestão automática ou digitando livremente.
6. **Mais receitas prontas.** Passar de 12 para cerca de 60, de comida do dia a dia brasileira (café da manhã, almoço, jantar, lanche, sobremesa), com tempo e se usa forno.
7. **Backup e instalação.** Botões exportar e importar (arquivo). App instalável na tela inicial, funcionando sem internet.

## Fora do escopo
Sem IA, sem login, sem sincronização entre aparelhos, sem banco de dados, sem várias pessoas na mesma lista, sem código de voz (ela usa o ditado do teclado do celular), sem notificações.

## O que seria um fracasso
- Ela escrever algo e o app **ignorar sem avisar**. Palavra não reconhecida vira uma etiqueta "não reconheci" que ela aceita como ingrediente novo ou apaga.
- Perder o que ela escreveu (limpeza do navegador, troca de celular).
- Exigir muitas correções manuais depois de cada frase.

## Restrições e decisões de como fazer
- **Entendimento do texto (decisão do dono: opção B).** Um leitor local com dicionário de ingredientes: sinônimos, plural/singular, sem acento, grupos ("carnes" vale para frango, carne moída, bife, etc.) e palavras de estado ("geladeira", "congelado", "pronto", "pouco", "acabou", "não tem"). "Acabou o leite" tira o leite de casa. Sem rede, sem chave, sem custo.
- **Dados só no aparelho.** Guardados no navegador, com formato versionado. Os dados de hoje (ingredientes marcados e receitas na lista) são migrados sem perda.
- **Risco do iPhone.** O Safari pode apagar dados de sites não usados por dias; instalar na tela inicial reduz isso, e o app lembra de fazer backup de vez em quando.
- **Tela feita para celular:** três abas embaixo (Em casa, Compras, Receitas), botões grandes, português do Brasil, acessível por leitor de tela, tema claro e escuro como hoje.
- Stack atual mantida: Vite, React, TypeScript, Tailwind, Vitest. Leitor de texto e lista construídos **primeiro pelos testes**, com muitos exemplos de frases reais.
- Repo público, sem dados pessoais: os dados dela ficam só no aparelho.

## Abordagens consideradas
- **A) IA por uma função na Vercel, com o leitor local de reserva.** Entende frases livres e inventa receitas. Custa dinheiro por uso, precisa de chave e de proteção contra abuso do endereço público.
- **B) Tudo local, sem IA. (Escolhida pelo dono.)** Grátis, funciona sem internet, privado. Entende só o que o dicionário conhece; compensamos com dicionário grande, etiqueta "não reconheci" e mais receitas.
- **C) IA direto do celular.** Descartada: a chave ficaria exposta no código.

## Deixado para quem constrói
Conteúdo do dicionário e das 60 receitas, visual exato das telas, ordem das seções da lista, textos dos botões. Um futuro "modo IA" pode ser plugado depois sem mudar o formato dos dados.

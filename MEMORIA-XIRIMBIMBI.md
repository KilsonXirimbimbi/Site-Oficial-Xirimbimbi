# MEMÓRIA DO PROJECTO XIRIMBIMBI (actualizada 25/12/2026, v49)
Anexa este ficheiro, o HANDOFF-E-GUIA.md e o ZIP mais recente no início de cada conversa nova. Sem chaves nem palavras-passe aqui.

## Quem e o quê
Xirimbimbi: escritor, director criativo, cofundador da Colossal Editora (Angola). Livro: Judas Tem Depressão. Produto: A Jornada do Criador (Hotmart e pagamento em Angola, separados). Futuro: Começo do Cria (lista de espera). Domínio: xirimbimbi.com.

## Técnica
HTML, CSS e JS sem build; Supabase (contas, dados, ficheiros); Cloudflare Pages Functions; Resend; Hotmart; GTM-PRR9SN6R. Painel em /admin, área de membro em /jornada.

## Como quero que trabalhes
- Português de Angola, simples e directo.
- Ler tudo o que envio; não destruir o que funciona.
- Não inventar biografia, títulos, ISBN, preços ou ligações.
- Dizer com clareza o que foi testado e o que falta.
- Entregar ficheiros prontos, com guia de aplicação.

## Decisões de design
Castanho, amarelo e vermelho. Menu claro e com hierarquia. Jornada sem escurecer; no PC, texto e botão grandes à esquerda, botão mais largo que o título, sem tapar o rosto. "Livros em destaque" em cartão castanho com texto branco; cartão do livro justo. Design abre por baixo. Áreas simples, com pouco texto. Mensagens no menu, com número de não lidas. Convite: Ninho, Chocou, Pequeno, Médio, Grande, Voa (0 a 50%).

## Regras
Código de convite de 4 caracteres; 10% por compra paga, até 50%; cupão vale 48 h. E-mail de acesso: "O teu acesso à Jornada está preparado."

## Estado e pendentes
Ver secções 1 e 2 do HANDOFF-E-GUIA.md. Nada de v46 a v49 foi testado em produção.

v50: imagens e mapa abrem em ecrã inteiro (assets/js/ecra.js): deslizar e ampliar, como no iPhone. Manter esse comportamento em páginas novas.

v51: Turnstile (não reCAPTCHA) só na criação da palavra-passe, com fail-open se TURNSTILE_SITE_KEY não estiver definido. Verificação no servidor em functions/api/verificar-humano.js.
